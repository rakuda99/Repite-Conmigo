# Story Reader — Bug Fix & Reader Experience Spec
**Scope:** CRITICAL BUG #1 + Features #1–#9 · **No new dependencies** · **No schema changes to user content**

---

## 1. Root cause analysis — future slides were visible

### What the code did

`StoryReadingPage.jsx` (v1) rendered the whole story as a vertical list:

```jsx
{sentences.map((sentence, sIdx) => {
  const isSentenceActive = sIdx === activeSentenceIndex;   // styling flag only
  ...
  {showWordGloss && wordTrans && <span>{wordTrans}</span>}
```

`activeSentenceIndex` was used **only to change colors, border and scale**. There was no filter, no early return and no windowing — every sentence, and every per-word Arabic gloss of every sentence, was mounted in the DOM from the first render.

### Why that leaked answers

1. **Render leak (primary).** All slides exist simultaneously. Scrolling revealed later sentences *with* their Arabic interlinear gloss, so the learner could read the translation of a sentence they had not reached.
2. **State model mismatch (secondary).** A single `activeIndex` was used for two different jobs — "which sentence is playing" and "what layout is shown". A list layout plus a single active index is inherently inconsistent.
3. **Gloss flag is global, not per-slide (tertiary).** `showWordGloss` hid *all* translations or *none*; there was no concept of "translation for the current slide only".
4. **Theme read inside the map (latent).** `localStorage.getItem('theme') !== 'light'` was evaluated per item per render, treating the `system` value as dark and causing mismatched cards.

### The fix (permanent)

The reader is now a **single-slide renderer**: exactly one sentence object is mounted, keyed by `key={activeIndex}` so React remounts it. Future data is unreachable because it is never rendered — not by CSS, not by opacity, not by `overflow`. This is a structural guarantee, not a visual one.

```jsx
const current = sentences[activeIndex] || {};
const words = useMemo(() => esText.split(/\s+/).filter(Boolean), [esText]);
...
<div key={activeIndex} data-story-slide={activeIndex}>   {/* only slide in the DOM */}
```

`data-story-slide` exists so the invariant is machine-checkable (see §8, test S1).

---

## 2. Technical implementation plan

| Step | Change | Files |
|---|---|---|
| 1 | Add preference layer (translation, speed, pause, mode, voice, beginner, large text) | `logic/prefs.js` *(new)* |
| 2 | Route every TTS call through preferences and expose voice discovery + preview | `logic/speech.js` |
| 3 | Extract the 120-line gloss dictionary out of the page | `data/storyGloss.js` *(new)* |
| 4 | Rebuild the reader: one slide, new toolbar, sheets for settings/voice/menu | `pages/StoryReadingPage.jsx` |
| 5 | Add the reader/audio controls to Settings | `pages/SettingsPage.jsx` |
| 6 | Make the study screen respect "translation hidden" | `pages/LearningPage.jsx` |
| 7 | Verify, screenshot, ship | `scratch/ui-review/story-test.cjs` |

Ordering is deliberate: preferences first, because every later step reads them; the reader last, because it is the only file that can break existing behaviour.

---

## 3. React component changes

### `StoryReadingPage.jsx` (rewritten, ~520 lines)

| Concern | v1 | v2 |
|---|---|---|
| Sentence rendering | `sentences.map(...)` | one slide, `key={activeIndex}` |
| Active state | styling flag | `activeIndex` = the only rendered index |
| Translation | one global boolean | `prefs.translationVisible` + per-slide gloss |
| Playback | 3 modes, ad-hoc timers | `playSentence()` + `pauseMs` + `readMode` |
| Toolbar | 7 cramped inline buttons | play/pause, speed, translation, voice, mode + sheets |
| Theme | hardcoded hex + per-item `localStorage` read | design tokens only |
| Word tap | inline modal state | unchanged contract (`WordTranslationModal`) |
| Delete deck | inline button | inside the options sheet (`useConfirm`) |
| Pronunciation | `alert()` | toast, non-blocking |

Public props are unchanged: `{ story, onBack, onDeleteDeck }` — `DeckListPage` and `StoriesPage` need no changes.

New sub-blocks inside the page: reading-settings sheet (speed / pause / mode / beginner), voice sheet, options sheet.

### `SettingsPage.jsx`

Replaced the 3-speed `0.7/1.0/1.3` control with:

- 6 speeds `0.5 / 0.75 / 1.0 / 1.25 / 1.5 / 2.0`
- pause chips `0 / 1 / 2 / 3 / 5` seconds
- **voice picker sheet** (native + web voices, per-voice selection, stored)
- translation toggle, large-text toggle, **Beginner Mode** one-tap profile

### `LearningPage.jsx`

`mode` is now derived: `prefs.translationVisible ? modeState : 'es-ar'`. With translation hidden the Arabic prompt cannot appear as the question, and the mode switch is replaced by a "الترجمة مخفية" chip.

---

## 4. State management changes

```
local UI state (per screen)        shared preferences (persisted)
────────────────────────────       ──────────────────────────────
activeIndex      — reader          translationVisible   boolean
isPlaying        — reader          speed                 number
wordIndex        — karaoke         pauseMs               number
showSettings     — sheet           readMode              continuous | manual
showVoices       — sheet           voiceIndex            number | null  (Capacitor)
picked           — listening       voiceURI              string | null  (Web Speech)
                                   voiceName             string (display only)
                                   beginnerMode          boolean
                                   largeText             boolean
```

- Preferences are **read synchronously** (`getPrefs()`) so audio never waits for a render.
- Preferences are **observed** through a single window event (`repite_prefs_updated`) — no context provider, no prop drilling, and every screen updates live.
- Playback state stays local to the reader; nothing about "where I am" is persisted, so a crash or reload can never resume into a leaked future slide.

`prefs.js` API:

```js
getPrefs()                 // cached read
getPref(name, fallback)
setPref(name, value)       // validate → persist → dispatch
patchPrefs(patch)          // multi-key, single event
toggleTranslation()
enableBeginnerMode()       // translation + 0.75x + 3000ms + large text
disableBeginnerMode()
SPEEDS, PAUSES, PREFS_EVENT
```

---

## 5. localStorage schema additions

**One new key, one optional value extension.** Nothing existing is renamed or rewritten.

```jsonc
// localStorage["repite_prefs_v1"]  (new)
{
  "v": 1,
  "translationVisible": true,
  "speed": 1,            // 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2
  "pauseMs": 0,          // 0 | 1000 | 2000 | 3000 | 5000
  "readMode": "continuous", // "continuous" | "manual"
  "voiceIndex": null,    // Capacitor TTS voice index
  "voiceURI": null,      // Web Speech voice URI
  "voiceName": "",
  "beginnerMode": false,
  "largeText": false
}
```

Migration rules:

- Missing key → defaults, nothing written until the user changes something.
- Corrupt JSON → bytes copied to `repite_prefs_v1.bak`, defaults used.
- Out-of-range values are clamped on read (`normalize()`), so an old `0.7` speed from `repite_speech_rate` degrades to `1.0` instead of crashing.
- `repite_speech_rate` (existing) is still written for backwards compatibility and is now a *view* of `prefs.speed`.

---

## 6. Capacitor TTS integration

- Uses `TextToSpeech.speak({ text, lang, rate, pitch, voice })` where `voice` is the **index** from `getSupportedVoices()` — the plugin's documented contract.
- Voice discovery: `getSpanishVoices()` merges native voices (`/^es/` filter on `lang`) and Web Speech voices, returning a normalised shape `{ id, name, lang, native, index?, uri? }`.
- Selection persists in `prefs` and is applied automatically by every `playTTS` / `playSentenceWithKaraoke` call — no call-site changes needed.
- Preview: `previewVoice(voice, 'Hola, bienvenido a Repite Conmigo.')` speaks with the *candidate* voice before saving.
- Rate: `rate` argument still wins when passed explicitly (legacy call sites use `0.5`/`0.9`), otherwise `prefs.speed` applies.
- Continuous reading: the reader waits `prefs.pauseMs` between sentences; the wait is clearable (`stopAll`) so pause/stop is immediate.
- Manual mode: after `onComplete` the reader does **not** schedule the next sentence; the user taps التالي.
- Startup restore: `getPrefs()` is synchronous, so the first utterance already uses the saved voice and speed.
- Failure behaviour is unchanged: native error → Web Speech fallback → silent no-op with a toast.

---

## 7. Accessibility review

| Requirement | Implementation |
|---|---|
| Reading text ≥ 16px | Spanish at `1.3rem` (21px), large-text `1.6rem` (26px); Arabic gloss now `1rem` (16px), large `1.15rem` |
| Touch targets ≥ 44px | toolbar chips 44px, play button 56px, word tokens `minHeight: 44`, speed/pause chips 44px |
| Screen-reader labels | every icon-only control has `aria-label` (تشغيل/إيقاف، الترجمة، الصوت، السرعة، خيارات) |
| Reading order | `dir="ltr"` on the Spanish token flow, `dir="rtl"` on the gloss/translation so screen readers do not mix scripts |
| Colour contrast | token palette meets AA on `--surface`; karaoke highlight uses `--amber-soft` + `--amber-ink` rather than raw yellow text |
| Motion | respects `prefers-reduced-motion` (global rule) |
| Focus | `:focus-visible` ring from the design system; sheets trap Escape and Android back |

Remaining known gap: word tokens are 44px tall but ~24px wide for short words (`y`, `o`). Documented as accepted — widening them would break the reading flow.

---

## 8. Testing plan

Automated (`scratch/ui-review/story-test.cjs`, Puppeteer, 390×844):

| ID | Check | Result |
|---|---|---|
| S1 | exactly **one** `[data-story-slide]` in the DOM | ✅ |
| S2 | after التالي, still one slide and the index advanced | ✅ |
| S3 | slide content actually changed | ✅ |
| S4 | hiding translation removes **all** Arabic from the slide | ✅ |
| S5 | preference persisted to `repite_prefs_v1` | ✅ |
| S6 | no page errors during the flow | ✅ |

Regression suite (`flow-test.cjs`): 12/12 — home CTA, SRS persistence, undo, reload, legacy route redirect.

Manual checklist (device):
1. Install APK → open a story → only one sentence visible, scroll does not reveal more.
2. Speed 0.5x / 2.0x — pitch unchanged, speech rate audibly different.
3. Pause 3s — audible gap between sentences in continuous mode.
4. Manual mode — speech stops after each sentence until التالي.
5. Voice picker — lists installed Spanish voices; preview plays the candidate; restart keeps it.
6. Beginner mode — one tap sets translation + 0.75x + 3s + large text.
7. Translation off — no Arabic anywhere in reader, study card front, or word-of-day.
8. Rotate + dark mode + 360px width — no overflow.

---

## 9. Rollback plan

- The fix is contained: revert `pages/StoryReadingPage.jsx` to the previous revision and delete `logic/prefs.js` + `data/storyGloss.js`; `speech.js` keeps a backwards-compatible signature (`playTTS(text, lang, cb, rate)` unchanged), so the old reader still works.
- `repite_prefs_v1` is ignored by the old build (unknown key) and can be deleted safely.
- No user content is touched, so rollback never risks decks, words, stories or SRS.
- Git: the change is a single commit; `git revert <sha>` restores the previous reader without touching the rest of the release.

---

## 10. Risk assessment

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Native voice index invalid after an OS TTS update | Medium | Low | `speak()` failure falls back to Web Speech, then to default voice; preference can be re-picked |
| `getSupportedVoices()` empty on some Androids | Medium | Low | Sheet shows a clear "install Spanish voice pack" message; default engine still speaks |
| Slot mismatch between Web and native voice ids | Low | Low | Two separate fields (`voiceURI` for web, `voiceIndex` for native) |
| Long `pauseMs` feels stuck | Low | Medium | Pause is capped at 5s and always cancelable; play button turns into a stop button |
| Karaoke timing drift on slow devices | Medium | Low | Boundary events preferred; fallback timer only when no boundary fires |
| Regression in deck opening (`onDeleteDeck` prop) | Low | Medium | Prop contract unchanged; manual checklist item 1 |
| Preferences event loop (setPref inside listener) | Low | High | Listener only calls `setState`; writes happen in handlers, never in the listener |
| Bundle growth | Low | Low | `prefs.js` ~5 KB, gloss dictionary moved (not added) |

---

## Appendix — files touched

| File | Type | Lines (approx.) |
|---|---|---|
| `src/logic/prefs.js` | new | 130 |
| `src/data/storyGloss.js` | moved | 124 |
| `src/logic/speech.js` | rewritten | 340 |
| `src/pages/StoryReadingPage.jsx` | rewritten | 560 |
| `src/pages/SettingsPage.jsx` | extended | +120 |
| `src/pages/LearningPage.jsx` | edited | +12 |
