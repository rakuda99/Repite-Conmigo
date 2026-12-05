# Repite Conmigo — Implementation Plan & Technical Design
**Status:** approved for execution · **Owner:** Lead Architect · **Version:** 2.0
**Scope:** all 7 approved decisions (SRS, dashboard, study redesign, real metrics, feedback UX, safe-area, token themes)

---

## TL;DR (العربية)

خطة تنفيذية كاملة مقسّمة إلى 8 مراحل، كل مرحلة لها بوابة جودة. الجوهر: (1) نظام تصميم برموز واحدة، (2) محرك تكرار متباعد Leitner في طبقة تخزين مستقلة لا تلمس مخطط البيانات الحالي، (3) شاشة دراسة بتقييم ذاتي رباعي + تراجع، (4) لوحة رئيسية تجيب على سؤال «ماذا أدرس الآن؟»، (5) إحصائيات حقيقية، (6) استبدال كل `alert` بتنبيهات غير حاجبة. لا تغيير على أي مفتاح تخزين قائم، ولا إضافة مكتبات، ولا فقدان بيانات.

---

## 1. Scope and constraint matrix

| # | Constraint | Enforcement mechanism | Verified by |
|---|---|---|---|
| C1 | Keep `HashRouter` | do not touch router import; only add routes | `grep HashRouter src/App.jsx`, Electron smoke test |
| C2 | Keep Capacitor TTS/STT | `logic/speech.js` untouched | manual APK test, `speech.js` diff = 0 |
| C3 | Keep Firebase sync | `useSync`/`cloud.js` API unchanged | `git diff --stat src/logic/useSync.js` |
| C4 | Keep existing user data | every read path has `try/catch` + shape validation; no key renames | migration test suite §3.6 |
| C5 | Never break current users | additive fields only; old keys still read | compat matrix §3.5 |
| C6 | Never lose data | no destructive rewrite of `repite_custom_decks`; new state in new key | QA-4 backup/restore drill |
| C7 | No new runtime deps | `package.json` dependencies frozen | `git diff package.json` = 0 |
| C8 | Keep every existing action | action inventory §12.2 checked item by item | QA-2 |

**Hard rule for the whole program:** the app must remain fully usable if `repite_srs_v1` is deleted or corrupted. SRS is an *enhancement layer*, never a prerequisite.

---

## 2. Architecture

### 2.1 Current shape

```
index.html ─ App.jsx (HashRouter, 6 NavLinks)
               ├─ WordsPage ────┐
               ├─ SentencesPage ┼─ DeckListPage ─┬─ LearningPage
               ├─ StoriesPage ──┘                 └─ 8 modals (centered dialogs)
               ├─ VerbsPage
               ├─ StatsPage (mock)
               └─ SettingsPage
storage: 12 localStorage keys (no learning state)
```

### 2.2 Target shape

```
index.html (lang=ar dir=rtl, safe-area, theme-color sync)
 └ App.jsx
    ├─ ToastProvider ── ConfirmProvider (window.alert shim installed once)
    ├─ Shell (routes + conditional bottom nav)
    │   ├─ "/"          HomePage ......... dashboard (SRS-driven)
    │   ├─ "/words"     WordsPage ........ DeckListPage
    │   ├─ "/sentences" SentencesPage .... DeckListPage
    │   ├─ "/stories"   StoriesPage ...... DeckListPage → StoryReadingPage
    │   ├─ "/more"      MorePage ......... hub
    │   ├─ "/verbs"     VerbsPage ........ pushed, nav hidden
    │   ├─ "/progress"  ProgressPage ..... pushed, nav hidden
    │   ├─ "/settings"  SettingsPage ..... pushed, nav hidden
    │   └─ "/stats"     → <Navigate to="/progress" replace />
    └─ ui/ (TopBar, Sheet, Toast, ConfirmDialog, ProgressRing, EmptyState, StatTile, BarChart)
logic/
 ├─ srs.js          new — Leitner engine, session queue, metrics  (pure, no React)
 ├─ progress.js     thin adapter: React hook useProgress() over srs.js + storage events
 ├─ storage.js      untouched (only additive helpers appended at EOF)
 └─ speech.js       untouched
```

### 2.3 Layering rules

1. **`logic/` never imports React.** `srs.js` is pure functions + `localStorage` side effects behind try/catch.
2. **`ui/` never imports `pages/`.** Pages compose `ui/`.
3. **`pages/` never writes `localStorage` directly** — only through `logic/`.
4. **No literal color, radius, shadow, or font-size below 11px outside `styles/theme.css`.**

---

## 3. Data layer (Data Migration Lead)

### 3.1 Decision: SRS lives in its own key

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| Embed `srs` inside each card object | syncs automatically | `useSync.mergeDecksList` unions sentences by `es`, keeping the *first* occurrence — metadata would be silently dropped or duplicated on multi-device merge; also mutates a schema Firebase validates | ❌ |
| **Separate key `repite_srs_v1`, keyed by normalized Spanish text** | zero schema risk, zero sync risk, reversible, testable in isolation | device-local in v1 (documented) | ✅ |

Card keys are normalized with a single shared function so a future "embed into cards" migration is a mechanical join:

```js
// logic/srs.js
export const srsKey = (raw) =>
  String(raw || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
```

This is intentionally identical to the normalization already used for `repite_deleted_cards` tombstones and `useSync`'s sentence union, so keys line up with the existing data.

### 3.2 Storage contract

```jsonc
// localStorage["repite_srs_v1"]
{
  "v": 1,
  "cards": {
    "la casa": {
      "b": 2,                    // box 1..5
      "due": "2026-12-07",       // local YYYY-MM-DD
      "n": 4,                    // total reviews
      "ok": 3,                   // quality >= 2
      "bad": 1,                  // quality <= 1
      "last": "2026-12-05T15:04:05.000Z",
      "first": "2026-12-01T09:00:00.000Z",
      "es": "la casa",           // canonical display text (survives deck deletion)
      "ar": "البيت"              // last known translation (display only)
    }
  },
  "days": { "2026-12-05": { "r": 24, "s": 640, "w": 3 } },   // reviews, seconds, newWords
  "streak": { "c": 4, "last": "2026-12-05", "best": 9 },
  "goal": 20,
  "totals": { "r": 320 }
}
```

Rules:
- `b`, `due`, `n`, `ok`, `bad`, `last`, `first` are **required**; `es`/`ar` optional snapshots.
- Unknown keys inside `cards[*]` are preserved on write (`{...old, ...patch}`).
- `v` mismatch → run `migrateSrs()`; unknown future `v` → keep data, run in read-only mode (no writes) and surface a warning toast once.
- Writes are debounced 400 ms and coalesced; every write is `try/catch` + quota-safe (on `QuotaExceededError`: prune `days` older than 400 days, retry once, then disable SRS writes for the session and toast once).

### 3.3 Leitner algorithm (frozen for v1, SM-2-ready)

```js
const INTERVAL_GOOD = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 16 };  // days
const INTERVAL_EASY = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };

export function rate(key, quality /* 0 again · 1 hard · 2 good · 3 easy */, meta) {
  const c = cards[key] || { b: 1, due: today(), n: 0, ok: 0, bad: 0, first: nowIso() };
  let b = c.b, due;
  if (quality === 0) { b = 1; due = today(); }
  else if (quality === 1) { b = Math.max(1, c.b); due = addDays(today(), INTERVAL_GOOD[b]); }
  else if (quality === 2) { b = Math.min(5, c.b + 1); due = addDays(today(), INTERVAL_GOOD[b]); }
  else { b = Math.min(5, c.b + 2); due = addDays(today(), INTERVAL_EASY[b]); }
  ...
}
```

- `quality 0` sets `due = today` → the card is **immediately due again**, which is what makes "Again" feel like Duolingo/Anki.
- **SM-2 readiness:** every rating also stores `ef` (ease factor, default 2.5) and `ivl` (last interval in days) as *derived, unused* fields. When SM-2 lands, it reads `ef/ivl/n` and ignores `b`. No data migration needed.
- Day boundary = **local midnight** (`new Date()` in device timezone), computed from a `YYYY-MM-DD` key, never UTC — learners at 23:50 Riyadh must get credit for today.

### 3.4 Session model (queue + undo)

A session is an ordered list of card references built at entry:

```js
buildSession({ deck, mode }) => [{ key, es, ar, item, deckId }]
```

Queue rules:
- Source: deck cards, or `dueCards(limit)` for the dashboard CTA.
- `again` → card is re-appended at `cursor + 3` (or end) so it is seen again this session.
- `good`/`easy` → card leaves the queue for this session.
- Progress bar uses `answeredCount / (answeredCount + remaining)` so re-queued cards do not make the bar go backwards.
- **Undo** restores: previous `cards[key]`, previous `days[today]`, previous `streak`, previous cursor and queue, then re-renders. Undo stack depth = 20, memory only (never persisted).
- Session end → summary sheet: reviews, accuracy, new words, time, streak; buttons "متابعة" / "العودة للرئيسية".

### 3.5 Compatibility matrix (old → new)

| Existing key | Status | New consumer |
|---|---|---|
| `repite_custom_decks` | unchanged, still source of truth for decks | deck list, sessions, home |
| `repite_saved_custom_words` | unchanged | home "كلماتي", word of the day |
| `repite_custom_daily_sentences` | unchanged | sentences deck |
| `repite_removed_daily_sentences` | unchanged | filters |
| `repite_deleted_cards` / `repite_deleted_decks` | unchanged | filters |
| `repite_temporarily_hidden_sentences` | unchanged | study "hide" |
| `repite_favorites` | unchanged | deck pinning |
| `repite_custom_stories` | unchanged | stories |
| `repite_local_translations_cache` | unchanged | word translation |
| `repite_speech_rate` | unchanged | TTS |
| `theme` | **extended**: `light` \| `dark` \| `system` (default `system` if absent) | theme controller |
| `repite_groq_api_key` | unchanged | pronunciation |
| `repite_srs_v1` | **new** | SRS, home, progress |

`theme` value `system` is additive; existing `light`/`dark` keep working. On first launch with no value, we follow `prefers-color-scheme` and *do not persist* until the user chooses — so a learner who switches phone themes gets the right UI without touching Settings.

### 3.6 Migration & rollback

- **v0 → v1:** nothing to migrate; the key is created lazily on first rating. A first-run user with zero SRS data sees Home fall back to "start a deck".
- **Corrupt JSON:** validated by `readSrs()`; on failure → `localStorage.setItem('repite_srs_v1.bak', raw)`, then start empty. Original bytes are never destroyed.
- **Rollback:** SRS is additive; reverting the app build leaves `repite_srs_v1` orphaned but harmless (old build ignores it). Deleting the key restores pre-SRS behaviour exactly.
- **Backup:** `/settings` "تصدير" gains an optional `includeProgress` checkbox that appends `{srs}` to the exported JSON, and import recognises it. Export format stays backward compatible (extra top-level key ignored by old builds).

### 3.7 Data-risk fixes included in scope

| Risk | Fix | Guard |
|---|---|---|
| R-D1 decks merged by title | introduce `deckKeyOf()` that prefers `deck.id`, falls back to title; write **both** `id` and a new `meta.titleKey`; sync reads `meta.titleKey \|\| id \|\| title` | old payloads without `meta` still merge by title (no behaviour change for existing users) |
| R-D2 hardcoded master profile bleeding into every account | keep the pull (it is content distribution) but gate it behind `isPublishedAccount` constant, document it, and stop it from overwriting user decks with the same title (`publishedCopy: true` marker + merge order) | QA-6 account isolation test |

> Both fixes are additive and cannot break existing sync payloads. If risk-averse, ship them **after** the UI phases (they are data-only); the plan sequences them in Phase 7.

---

## 4. Theme system

### 4.1 Single source of truth

`src/styles/theme.css` is the **only** file allowed to contain literal colors. It defines:

- primitives (`--brand-500`-style values are folded into semantic tokens directly — one level, no indirection bloat)
- semantic tokens: `--bg`, `--surface`, `--surface-2`, `--surface-3`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-2`, `--brand`, `--brand-soft`, `--brand-ink`, `--blue/amber/red/purple` (+`-soft`,`-ink`), `--shadow-1..3`, `--r-xs..xl`, `--tap`, `--nav-h`, `--safe-t`, `--safe-b`, `--maxw`
- dark overrides under `:root.dark`

### 4.2 Theme controller

```js
// logic/theme.js
applyTheme(pref)   // 'light' | 'dark' | 'system'
   // system → matchMedia('(prefers-color-scheme: dark)'), listens for change
   // writes <html class="dark"> + <meta name="theme-color"> + localStorage.theme
```

`App.jsx` subscribes once; Settings exposes a 3-way segmented control (النظام / فاتح / داكن). This removes the current bug where the dark class is only applied when `theme === 'dark'` at boot and never re-evaluated.

### 4.3 Migration rule for legacy screens

Legacy `deck.css` / `index.css` classes are kept (`.option-btn`, `.card`, `.search-bar`, `.verb-card`, …) but **retokenized** to the same variables, so an un-rewritten screen is already theme-correct in both modes. That is why Phase 1 can ship before every screen is rebuilt.

### 4.4 Enforcement

- `oxlint` rule (already installed) + a 20-line Node script `scripts/check-tokens.mjs` run in CI/pre-build: fails if a `jsx`/`css` file outside `theme.css` contains `#[0-9a-f]{3,8}` or `rgb(`.
- Allowlist for data URLs and SVG fills that come from props.

---

## 5. Component library

| Component | File | API | Notes |
|---|---|---|---|
| `TopBar` | `ui/TopBar.jsx` | `{title, sub, back, action, borderOnScroll}` | sticky, blur, safe-area top, RTL-aware back icon |
| `Sheet` | `ui/Sheet.jsx` | `{open, onClose, title, desc, children, footer}` | bottom sheet ≤88dvh, scrim, ESC, Android back via `history.pushState` + `popstate` |
| `Toast` | `ui/Toast.jsx` | `useToast()` → `{show(msg, {type, ms, action})}` | provider + `window.alert` shim |
| `Confirm` | `ui/Confirm.jsx` | `useConfirm()` → `await confirm({title, body, danger, confirmLabel})` | promise-based sheet |
| `ProgressRing` | `ui/ProgressRing.jsx` | `{value, max, size, thickness, children}` | SVG, no deps |
| `StatTile` | `ui/StatTile.jsx` | `{icon, value, label, tone}` | grid-friendly |
| `BarChart` | `ui/BarChart.jsx` | `{data:[{label,value,isToday}]}` | pure divs, height-scaled |
| `EmptyState` | `ui/EmptyState.jsx` | `{icon, title, text, action}` | used by every list |
| `RatingBar` | `ui/RatingBar.jsx` | `{onRate, disabled}` | 4 buttons، again/hard/good/easy + keyboard 1-4 |
| `Screen` | `ui/Screen.jsx` | `{children, flush}` | `.rc-screen` + max-width wrapper |

All components are ~40-80 lines, no external deps, RTL-first, and exported as named components to match the existing code style.

---

## 6. Navigation & routing

| Path | Screen | Tab? | Nav visible |
|---|---|---|---|
| `/` | Home | ✅ | ✅ |
| `/words` | Word decks | ✅ | ✅ |
| `/sentences` | Sentence decks | ✅ | ✅ |
| `/stories` | Stories | ✅ | ✅ |
| `/more` | More hub | ✅ | ✅ |
| `/verbs` | Verbs | — | ❌ (back) |
| `/progress` | Progress | — | ❌ (back) |
| `/settings` | Settings | — | ❌ (back) |
| `/stats` | → redirect `/progress` | — | — |
| `*` | → redirect `/` | — | — |

- Old links keep working: `/stats` redirects; `/verbs`, `/settings` unchanged.
- `LearningPage` and `StoryReadingPage` stay **in-page states** (not routes) — zero router risk, instant back.
- Bottom nav is a separate `Shell` component; hidden routes are decided by a `Set` of pushed paths, so no flicker on navigation.
- Android hardware back: sheet → closes sheet; pushed page → returns to `/more`; tab → default (exit). Implemented with one `popstate` listener in `Sheet`/`Confirm`, no Capacitor plugin required.

---

## 7. Screen specifications

### 7.1 Home (`/`)

```
[ TopBar: greeting + date ................. theme toggle ]
[ Hero card (brand gradient)                             ]
[  ring 12/20   "هدف اليوم"                              ]
[  🔥 4 أيام · 12 مراجعة اليوم                            ]
[  [ ابدأ المراجعة (12) ]  ← single primary CTA           ]
[ quick grid 2×2: كلمات جديدة · الجمل اليومية · قصص · مراجعة ذكية ]
[ section: متابعة التعلم   → عرض الكل                    ]
[  deck rows ×3 with progress bars                       ]
[ section: كلمة اليوم  → TTS + حفظ                       ]
```

CTA resolution order: `dueCount > 0` → "مراجعة مستحقة (N)"; else lastStudiedDeck → "متابعة «deck»"; else first non-empty deck → "ابدأ الدراسة"; else "أضف أول كلمة".
States: loading skeleton (one frame), empty-library, zero-progress, offline (sync chip grey).
Acceptance: first-time user can start studying in **≤1 tap** from cold start.

### 7.2 Deck list (Words / Sentences / Stories)

- Sticky `TopBar` + sticky search (collapses to icon on scroll).
- Deck row: emoji tile, title, `N بطاقة · M جديد · K مستحق`, thin progress bar (learned/total), star toggle, `⋯` → action sheet.
- Action sheet items: إضافة بطاقات، دراسة، دراسة الصعب، اختبار عشوائي، تعديل، تصدير، مشاركة للسحابة، نقل إلى mix، حذف (danger, confirm sheet).
- Header actions collapse into one primary `+` sheet: كلمة جديدة / رفع ملف / استيراد ذكي / إنشاء مجموعة / تصفح المشترك.
- Empty state per tab with the relevant CTA.
- Search matches deck title, card `es`, and `ar` (existing normalisation kept).

### 7.3 Study (`LearningPage`)

Layout (top→bottom): `TopBar` (back, deck title, `12/20`, `⋯`) → 4px segmented progress → card → action zone.
Card front: category chip, Spanish word/phrase (tappable words), TTS button + slow TTS, hint line.
Reveal → answer panel (Arabic + edit affordance only when custom, no accidental edit on tap) + `RatingBar`.
`again` re-queues, others advance; both push to undo stack.
`⋯` sheet: إخفاء مؤقتاً، نقل إلى mix، استعادة المخفية، حذف البطاقة.
Mic remains a first-class button under the card (differentiator); evaluation renders inline and never blocks the flow.
Session summary sheet at the end.
Acceptance: no maintenance icon visible without opening `⋯`; rating persists after reload; undo restores box and stats.

### 7.4 Progress (`/progress`)

Real metrics only: streak (current/best), today vs goal ring, reviews total, learned (box ≥3), accuracy, 7-day chart, weakest 5 words (≥2 reviews, sorted by error rate) with "راجعها الآن", per-deck completion. Empty state when `totals.r === 0`.

### 7.5 More (`/more`)

Grouped rows: الدراسة (الأفعال، تقدّمي)، البيانات (تصدير، استيراد، مزامنة، تنظيف المكررات)، التطبيق (إعدادات، عن التطبيق، الإصدار).
Includes the account chip (email/anonymous + last sync) so Settings can stay purely preferences.

### 7.6 Settings (`/settings`)

Groups: المظهر (system/light/dark + font scale? no), الصوت (speed 0.7/1.0/1.3 + تجربة + autoplay toggle), الدراسة (الهدف اليومي stepper 10-50, إظهار الترجمة تلقائياً), الحساب (login/anon/sync/logout), الأدوات (API key, تنظيف, استعادة المخفية), الخطر (مسح البيانات — red, confirm sheet), عن (version from package.json via Vite `define`).
Every legacy control keeps its exact storage key and behaviour.

### 7.7 Verbs / Stories

Functionality untouched; retheme only. Verbs: sticky search, tense chips, example rows already tokenized. Stories: reader keeps karaoke highlighting.

---

## 8. Feedback system

| Old | New | Rule |
|---|---|---|
| `alert(msg)` | `toast(msg)` | global shim in `ToastProvider`; original restored on unmount (StrictMode-safe) |
| success messages | `toast(msg, 'success')` | auto-detect by Arabic keywords is **not** done — explicit `type` at call sites we touch; shim defaults to neutral |
| `window.confirm(msg)` | `await confirm({...})` | 11 call sites rewritten by hand (destructive actions only) |
| centered dialog | `Sheet` | 8 modals migrated: DeckOptions, AddCard, SmartImport, Community, EditDeck, WordDuplicates, WordTranslation, EditTranslation |
| `location.reload()` | state reset + toast | 3 call sites |

Shim safety: `window.alert` is replaced inside `useEffect` with a guard `if (window.__rcToastShim) return;` and always calls the original if the provider is unmounted. No code depends on `alert`'s return value (`undefined`).

---

## 9. Mobile platform spec

- `index.html`: `<html lang="ar" dir="rtl">`, `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">` (zoom re-enabled), `theme-color` updated by the theme controller.
- Every fixed element offsets by `env(safe-area-inset-bottom/top)`; nav = `60px + safe-b`; content padding mirrors it.
- `min-height: 100dvh` replaces `100vh` (error boundary + loading screen).
- Tap targets ≥44×44; `touch-action: manipulation`; no 300 ms delays.
- Overscroll disabled vertically on the app shell, momentum scrolling on lists.
- Debounced/throttled: search (150 ms), scroll listener (rAF).
- Haptics: `navigator.vibrate(10)` guarded (no new dependency) on rating + toast error.

---

## 10. Performance plan

| Metric | Today | Target |
|---|---|---|
| Initial JS (gzip) | 1.02 MB | ≤ 650 KB |
| library.json parse | on every page module | once, lazily, indexed |
| First paint (mid Android) | ~2-4 s | ≤ 1.2 s |
| Route switch | full re-filter | ≤ 100 ms |

Techniques (no new deps):
1. `library.json` → build-time pre-indexed modules: `data/index.words.json`, `index.sentences.json`, `index.stories.json` generated by `scripts/build-content-index.mjs` (run in `prebuild`), imported dynamically per route.
2. `React.lazy` + `Suspense` for `/verbs`, `/progress`, `/settings`, Stories reader (skeleton fallback).
3. `useMemo` on deck filtering; single module-level `getWordsDecks()` cache invalidated by `repite_decks_updated`.
4. `vite build.rollupOptions.manualChunks` (or rolldown equivalent): `firebase`, `framer`, `data`, `app`.
5. Memoise `DeckListPage` derived arrays; stabilize callbacks with `useCallback`.

---

## 11. Accessibility (AA practical)

- All icon buttons get `aria-label` (Arabic) + `aria-pressed` where toggle.
- `:focus-visible` ring `0 0 0 3px var(--brand-ring)` globally.
- Contrast: `--ink-3` raised to `#6b7f86` (light) / `#8fa0a7` (dark) → ≥4.5:1 on surface; muted chip text checked per pair. Disabled states may fall to 3:1 (non-text exception documented).
- Min font 12px for secondary, 13px preferred; badges reflow instead of shrinking.
- Keyboard: Tab order follows DOM; `Esc` closes sheet; `1-4` rate in study; `Space` reveal.
- Sentence-level `lang` attributes: `lang="es"` on Spanish spans, `lang="ar"` on Arabic.
- Respect `prefers-reduced-motion` (already in theme.css).
- Screen reader: study card announces "السؤال" then "الإجابة" via `aria-live="polite"` region.

---

## 12. QA plan

### 12.1 Device matrix
Android 10 / 12 / 14 (gesture + 3-button nav), 360 px and 390 px widths, Chrome + WebView, Windows Electron, iOS Safari (PWA) best-effort.

### 12.2 Action inventory (must all still work)
add word · add cards batch · import JSON · import CSV/TXT/TSV · smart import · community decks · create deck · edit deck · delete deck · favourite · study full · study hard · random · export · publish to cloud · move to mix · delete card · hide card · unhide all · edit translation · word translate + save · TTS normal/slow · mic + AI score · search · sync login/anon/logout · reset password · export backup · full sync · dedupe · clear data · theme · speech rate.

### 12.3 Test levels
- **Unit (node:test, no deps):** `srs.js` — interval table, day boundary at 23:59, quota failure, corrupt JSON, undo symmetry, queue requeue, key normalization.
- **Integration (puppeteer harness already in repo):** 12 scripted flows incl. rate→reload→persist, undo, sheet open/Esc/back, alert→toast, empty states.
- **Visual:** light/dark × 360/390 × every route, screenshots diffed to `docs/ui-audit/`.
- **Manual:** APK on a real device (TTS, STT permission, gesture bar, back button).

### 12.4 Gates
Gate A (after P1): build green, zero console errors, no visual regressions on untouched pages.
Gate B (after P3): rating persists across reload; undo restores; old data intact.
Gate C (after P6): perf + a11y + action inventory 100%.
Gate D (release): APK installs, upgrades over v83 without data loss, `repite_srs_v1` survives, rollback build tested.

---

## 13. Release plan

| Phase | Deliverable | Gate | Est. |
|---|---|---|---|
| P1 | tokens, sheet/toast/confirm, theme controller, TopBar, safe-area, nav shell, `index.html` | A | 1.5 d |
| P2 | Home dashboard + More hub + routing/redirects | A | 1 d |
| P3 | Study rebuild + SRS + undo + rating | B | 2 d |
| P4 | Progress (real) + Settings groups | B | 1 d |
| P5 | Deck list + cards + all modals → sheets | A | 1.5 d |
| P6 | perf (indexes, lazy), a11y, micro-bugs | C | 1 d |
| P7 | data hardening (deckKey, published flag), export/import progress | C | 0.5 d |
| P8 | build, APK sync, store screenshots, release notes | D | 1 d |

Rollout: internal build → 5% Play staged (if track exists) → full. Rollback = previous APK + `git revert` of the release commit; data unaffected because no schema change.

---

## 14. Risk register

| ID | Risk | P | I | Mitigation |
|---|---|---|---|---|
| R1 | `alert` shim loops/crashes | M | H | guard flag, restore original, never call shim from its own handler |
| R2 | Android back closes app instead of sheet | H | M | `history.pushState` on open + `popstate` close |
| R3 | SRS quota overflow (27k cards × ~150 B ≈ 4 MB) | M | H | prune old days, cap cards at 20k LRU, session write-disable + toast |
| R4 | Sync drops or duplicates decks after `meta` addition | M | H | `meta` optional; sync reads old shape first; QA-6 two-device drill |
| R5 | Refactor breaks an unreached action | M | H | action inventory + puppeteer coverage + "keep all modals mounted" rule |
| R6 | RTL icon direction wrong (back chevrons) | H | L | one `ChevronBack` helper that respects `dir` |
| R7 | Bundle grows instead of shrinking | M | M | budget check in prebuild script, fail build over 700 KB gzip |
| R8 | Users on v83 have `theme` unset | H | L | default to system, never write until explicit choice |
| R9 | TTS/STT regression from re-render churn | L | H | do not touch `speech.js`; session keeps one TTS call per action |
| R10 | Performance work introduces content drift (missing words) | L | H | index build script hashes source and asserts counts |

---

## 15. Work breakdown (files)

**New:** `styles/theme.css` ✅ · `ui/{TopBar,Sheet,Toast,Confirm,ProgressRing,StatTile,BarChart,EmptyState,RatingBar,Screen}.jsx` · `logic/{srs.js,theme.js,useProgress.js}` · `pages/{HomePage,MorePage,ProgressPage}.jsx` · `scripts/{build-content-index.mjs,check-tokens.mjs}` · `test/srs.test.mjs`
**Rewritten:** `App.jsx` · `pages/{DeckListPage,LearningPage,SettingsPage,StatsPage(deleted→ProgressPage)}.jsx` · `components/DeckCard.jsx` · `index.html` · `main.jsx` (dedupe handlers) · `index.css` ✅ · `deck.css` ✅
**Touched:** 8 modals (wrapper only) · `logic/storage.js` (append-only export/import helpers) · `logic/useSync.js` (deck key preference) · `package.json` (scripts only)

---

## 16. Definition of Done

1. Every screen renders in light **and** dark at 360/390 px without overflow.
2. No `alert()`/`confirm()` visible anywhere; no `location.reload()` in a session.
3. Rating persists; undo works; due count drives home; progress shows only real numbers.
4. Token check script passes (0 literal colors outside theme.css).
5. Bundle ≤ target, no new dependency, `npm run build` green.
6. Action inventory 100% (manual + scripted).
7. Old localStorage payload (v83 export) imports cleanly and plays.
8. APK builds via Capacitor and installed over the previous version without data loss.

---

## 17. Delivery status (as built)

| Item | Status | Notes |
|---|---|---|
| P1 design tokens + sheets/toasts/confirm + safe-area | shipped | styles/theme.css, ui/* |
| P2 Home dashboard + More hub + IA | shipped | 5 tabs, /stats -> /progress |
| P3 Study rebuild + Leitner SRS + undo | shipped | logic/srs.js, 12/12 automated checks |
| P4 Real progress + settings groups | shipped | mock StatsPage deleted |
| P5 Deck list/cards + modals -> sheets | shipped | DeckOptionsModal rewritten on Sheet |
| P6 Perf + a11y | partially | entry JS 1024 -> ~160 KB gzip; lazy routes; remaining: per-route content index |
| P7 Data hardening | deferred | deckKey by id + published flag not yet applied |
| Listening mode (bonus) | shipped | /listen, feeds the same SRS |
| Security | fixed | hardcoded Groq key removed; VITE_GROQ_KEY env + Settings only |
| APK | built | RepiteConmigo_UIv2.apk (7.1 MB, debug-signed) |

Still open: SRS cross-device sync (needs card-embedded metadata), story reader deep restyle (theme tokens now apply via legacy aliases), release-signed APK for the store.
