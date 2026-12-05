# Repite Conmigo — UI/UX Audit & Redesign Plan

**Document type:** engineering brief for external review (Copilot)
**App:** Repite Conmigo — Spanish-learning app for Arabic speakers
**Platforms:** Android (Capacitor APK), Windows (Electron EXE), Web/PWA
**Repo:** https://github.com/rakuda99/Repite-Conmigo
**Audit date:** 2026-12
**Auditor note:** Every claim below was verified by reading the source and by running the app in a headless browser at a 390×844 mobile viewport. Screenshots are in `docs/ui-audit/`.

---

## 0. What I want from you (Copilot)

Please review the audit and the plan, then answer the questions in **Section 12**. I am looking for: (a) disagreements with the diagnosis, (b) missing high-impact improvements, (c) a recommended implementation order for a ~2-week solo effort, and (d) any risk I am under-estimating — especially around preserving user data in `localStorage` and Firebase sync.

---

## 1. Product summary

A flashcard-style Spanish course for Arabic speakers. The learner picks a deck ("مجموعة الكلمات", "الجمل اليوميه", stories, verb tables), studies card by card, hears the Spanish through TTS, and can record their voice for AI pronunciation scoring (Groq/Whisper + a Web Speech fallback). Decks can be created, imported (CSV / Quizlet / paste), exported, and synced to the cloud through Firebase, so decks built on desktop appear on the phone.

**Content scale:** one bundled library file with ~27,300 lines of JSON (`web-app/src/library.json`, 1.58 MB), a 1,102-line verb list, and 1,114 lines of example sentences.

**Stats today:** 6 learner-facing screens, ~40 React files, ~8,000 lines of JSX (excluding data), 2 parallel native implementations.

---

## 2. Technical inventory

| Layer | Technology | Notes |
|---|---|---|
| UI | React 19 + Vite 8, `framer-motion`, `lucide-react` | all screens are function components; styling is ~70% inline JS objects + hardcoded hex |
| Navigation | `react-router-dom` v7, **HashRouter** | required for `file://` inside Electron/WebView |
| Mobile shell | Capacitor 6 (`@capacitor/android`) | `@capacitor-community/text-to-speech`, `@capacitor-community/speech-recognition` |
| Desktop shell | Electron 33 + `electron-builder` (portable) | loads the same `dist/` |
| Backend | Firebase (Auth + Firestore/RTDB) | anonymous login available; deck sync via `useSync` |
| Persistence | `localStorage` only | 12 keys, documented in §4 |
| Content pipeline | `web-factory/` (separate Vite app) + `library.json` | authoring tool, not shipped to learners |
| Store | Play Store + direct APK + portable EXE | version strings hardcoded in UI (v83.1.3 / Build 3532 vs `package.json` 90.0.0 — already inconsistent) |

**Second native codebase:** `app/src/main/java/...` contains a Kotlin/Compose implementation (Home, Learning, MCQ, Matching, Reorder, Fill-blank, Chat, Anki, Stats, Settings…). It duplicates the React app's feature set and is now behind it. This is a maintenance liability and should be explicitly retired or explicitly declared "the store build", not left ambiguous.

---

## 3. Screen inventory (as shipped)

| # | Route | Component | Purpose |
|---|---|---|---|
| 1 | `#/` | `WordsPage → DeckListPage` | word decks + "My Words" deck |
| 2 | `#/sentences` | `SentencesPage → DeckListPage` | "الجمل اليوميه" (186 daily sentences) + sentence decks |
| 3 | `#/stories` | `StoriesPage → DeckListPage` | story decks → `StoryReadingPage` |
| 4 | `#/verbs` | `VerbsPage` | verb conjugation tables + examples |
| 5 | `#/stats` | `StatsPage` | learning statistics (**hardcoded mock data**) |
| 6 | `#/settings` | `SettingsPage` | theme, TTS speed, account/sync, API key, maintenance |
| — | in-page | `LearningPage` | the flashcard study session (not a route; local state) |
| — | modals | `DeckOptionsModal`, `AddCardModal`, `SmartImportModal`, `CommunityDecksModal`, `EditDeckModal`, `WordDuplicatesModal`, `WordTranslationModal`, `EditTranslationModal` | 8 centered dialogs |

![Home screen](ui-audit/01-home-light.png)

---

## 4. Data model (must not break)

Stored in `localStorage`:

```
repite_custom_decks                 [{id, title:{'ar-SA','en-US'}, sentences:[{es, ar, text, translation,
                                      contentType:'word'|'sentence'|'passage', category}]}]
repite_saved_custom_words           [{es, ar, ...}]          // mirrors custom_words_main
repite_custom_daily_sentences       [{es, ar}]
repite_removed_daily_sentences      ["es text", ...]         // tombstones
repite_deleted_cards                ["es" | "deckTitle:::es"]
repite_deleted_decks                ["id" | "title"]
repite_temporarily_hidden_sentences ["es"]
repite_favorites                    ["deckId" | "title"]
repite_custom_stories               [{id, title, sentences[]}]
repite_local_translations_cache     {word: translation}
repite_speech_rate                  "0.7" | "1.0" | "1.3"
repite_groq_api_key                 "gsk_..."                // shipped default key, see risk R4
theme                               "light" | "dark"
```

**There is no per-card learning state.** No interval, no ease, no "last seen", no success/fail counter. That single gap is the root cause of three separate problems: the fake stats screen, the meaningless "جديد / صعب / مراجعة" badges, and the absence of any "what should I study now?" answer.

Also note the sync layer merges by deck title and by normalized `es` text, so any new metadata must live *inside* existing objects rather than in new parallel structures, or it will be dropped by `useDecks`/`useSync` merges.

---

## 5. Findings

Severity: **S1** blocks usability or looks broken · **S2** significantly hurts learning outcome · **S3** polish.

### F1 — Split-brain theming: the app is half dark, half light (**S1**)

`src/index.css` defines a *light* token set (`--background:#ffffff`, `--text-main:#3c3c3c`) but most components hardcode a *dark* palette:

- `pages/DeckListPage.jsx:286` sticky header `backgroundColor:'#131f24'`
- `components/DeckCard.jsx:19` card `#181830`, badges `#064e3b` / `#1e1b4b`
- old `deck.css` search bar `#1e293b !important`
- `pages/LearningPage.jsx` is entirely dark (`#13241d`, `#1e293b`, `#334155`)

Result on a phone in light mode: a dark header bar, a white page, then near-black cards with 11 px white text — visible in `01-home-light.png`. In dark mode the same components stay dark but surrounding text tokens flip, producing other mismatches. The UI reads as "unfinished" even where functionality is solid, and it is impossible to theme because ~600 inline styles carry literal hex values.

### F2 — Six equal tabs in a 390 px-wide bottom bar (**S1/S2**)

`App.jsx:21-46` renders 6 `NavLink`s: الكلمات، الجمل، القصص، الأفعال، إحصائيات، إعدادات. At 390 px each tab gets ~65 px; labels are 12 px and there is no active indicator other than color. Two of the six are not learning surfaces at all (stats, settings), and one ("الأفعال") is a reference tool that belongs inside a library, not beside the daily study flow. Mobile convention caps bottom tabs at 5.

### F3 — No learning loop: no SRS, no streak, no goal, fake stats (**S1 for product value**)

- `StatsPage.jsx:12-32` prints 14 days, 850 points, 124 words, 2.5 hours — literal constants. New users see a stranger's progress.
- `DeckListPage.jsx:423-426` hardcodes `hardCount={0} reviewCount={0}`, so every deck card advertises "صعب: 0 · مراجعة: 0".
- Study order is always the stored order; nothing resurfaces a missed card. A learner cannot answer "what should I do today?" from the home screen.

This is the difference between a card viewer and a learning app.

### F4 — Deck cards are noisy and put destruction in the tap path (**S1**)

Each deck row shows three 32-36 px round buttons — add (green), **delete (dark red)**, favorite (grey) — permanently. Problems: 36 px targets (below the 44 px minimum), `#9f1239` red is the second-strongest color on the screen, accidental deletion is one tap from normal browsing, and the "delete" affordance appears even for built-in decks. Real actions belong in an overflow menu / bottom sheet.

### F5 — The study screen wastes its first screen on chrome (**S2**)

`LearningPage.jsx:485-609` stacks three toolbars above the card: title/counter, mode toggle, and four icon-only buttons (move-to-mix, restore-hidden, hide, delete) with 15 px icons. They occupy ~130 px of an 844 px viewport before any learning content, and three of the four are maintenance actions a learner uses perhaps once per session.

The card itself has exactly two states: hidden answer → revealed answer → next. There is no self-assessment, so the app cannot know whether the learner actually recalled the word; it only knows the card was displayed.

![Deck options sheet](ui-audit/02-deck-options.png)

### F6 — Feedback is a blocking `alert()` (**S1 on Android**)

There are **84** `alert(...)` calls and **11** `window.confirm(...)` calls across `src/`. On Android WebView these are chrome-styled, blocking, unthemed dialogs ("localhost says…"), including for benign confirmations ("تم حفظ الكلمة"). `window.confirm` also cannot be styled, and on some WebViews it pauses the JS thread. Every "success" in the app currently looks like an error dialog.

### F7 — First-run experience is a wall of cards (**S2**)

A new user lands directly on the word-deck list. There is no intro, no placement estimate, no suggested first action, and the daily deck contains 186 sentences. There are no empty states anywhere (empty favorites/deck → `alert('لا يوجد كلمات مختارة...')`).

### F8 — Layout is not mobile-safe (**S1 on modern Android**)

- No `env(safe-area-inset-*)`; the fixed nav overlaps the gesture bar on gesture-navigation phones.
- `body { padding-bottom: 80px }` and `.bottom-nav { height: 80px }` are magic numbers unrelated to the actual nav.
- `height: 100vh` used in `ErrorBoundary`, so the error screen is taller than the viewport when the URL bar is visible.
- `index.html` sets `lang="en"` and no `dir`, while the entire product is Arabic RTL (`dir` is sprinkled per component instead).
- `user-scalable=no` in the viewport meta blocks pinch zoom — an accessibility problem on a text-heavy app.

### F9 — Accessibility (**S2**)

Icon-only buttons (mic, sparkle, delete, hide, sync) have `title` but no `aria-label`; no `:focus-visible` styling anywhere; text at 11-12 px in badges; `--text-muted:#afafaf` on white is ~2.3:1 (fails AA); word chips are `span`s with click handlers (not keyboard reachable).

### F10 — Startup cost (**S2**)

`library.json` (1.58 MB) is imported synchronously by three pages and filtered with `isWord`/`isSentence` over every sentence **on module load and again on each render** (`WordsPage.jsx:15-19`, `SentencesPage.jsx:7-20`, `StoriesPage.jsx:27-33`). On a mid-range Android device this is seconds of parse + filter before first paint, and it happens twice (words and sentences pool).

Also: `LearningPage` runs `getDynamicExamples` on every card change, `useDecks` re-reads and re-writes `localStorage` on several effects, and `main.jsx` registers **two** global `error`/`unhandledrejection` handlers (one in `index.html`, one in `main.jsx`), so a single error paints two red cards.

Measured build output today: **one JS chunk of 2.78 MB (1.02 MB gzip)**, plus a 45 kB stylesheet. There is no code splitting at all — Firebase, framer-motion, the 1.58 MB library and every screen ship in the first download, and the APK pays for it.

### F11 — Micro-interaction bugs (**S3**)

- `LearningPage.jsx:86-94`: word chips bind both `onClick` and `onTouchEnd` with `preventDefault()` — double firing on some Android WebViews (two TTS plays, two modals).
- `LearningPage.jsx:571-575`: after restoring hidden words it calls `window.location.reload()`, a full app restart mid-session.
- `Editable answer`: tapping the Arabic card *opens an edit textarea* if the deck is custom, with no visual affordance; users will edit accidentally.
- `index.html` and `main.jsx` both append red error cards to `document.body`; on a crashing device the screen fills with duplicates.

### F12 — Content/learning design gaps (**S2**)

No listening-only mode ("hear it, choose the meaning"), no typed recall, no grammar explanation for verb tenses (the tables are excellent data with no teaching layer), no daily word, no review queue, no per-deck progress, no achievement, no level/placement test. The pronunciation scorer is the most differentiating feature in the app and it is buried behind a 38 px circle in the study screen.

### F13 — Cloud sync is keyed by deck **title**, and every account also pulls a hardcoded "master" profile (**S1 data risk**)

`logic/useSync.js:109-110` derives the deck merge key from the deck title (`title.replace(/\s+/g,'_').toLowerCase()`); `mergeDecksList` (line 137) then unions sentences by normalized `es`. Consequences: renaming a deck on one device creates a duplicate deck after the next sync; two decks sharing a name collide; deletions exist only as tombstones in `deletedCards`.

Worse, `useSync.js:168-176` unconditionally reads `users/c5p1uylCUAaIPqWi58bHGurNFl2` (commented "master mobile profile, rakuda99@gmail.com") and merges that account's decks into **every** user's cloud payload. It works as a content-distribution trick, but any new account inherits the owner's personal decks, and the owner has no way to publish/unpublish.

---

## 6. Root causes

1. **No design system.** Colors, spacing, radius, and type are decided per component, in JS objects. Every new screen adds a new palette. (F1, F4, F9)
2. **No learning state.** Without per-card metadata the product cannot schedule, motivate, or report. (F3, F12)
3. **Navigation was organised by data type, not by learner intent.** Decks are grouped by content kind (words/sentences/stories/verbs) instead of by what the learner is trying to do now (study / review / read / progress). (F2, F7)
4. **Browser primitives used as product UI.** `alert`/`confirm`/`reload` are placeholders that shipped. (F6, F11)
5. **Mobile treated as a narrow desktop.** Fixed px layout, no safe areas, no 44 px targets, no RTL document. (F8)

---

## 7. Proposed design system

One token file (`src/styles/theme.css`), one dark class on `<html>` (already how `App.jsx` toggles), zero literal hex outside the token file.

**Color (light / dark):** `--bg #f2f6f7 / #0b1115`, `--surface #fff / #131d23`, `--ink #0f2027 / #e9f1f4`, `--line #e2eaed / #24343c`, brand green `#12a150 / #2bc76e`, plus blue / amber / red / purple semantic pairs with soft backgrounds for chips.

**Type:** Arabic-first stack (`"SF Arabic", "Segoe UI", Tahoma, …`), Spanish text in a separate LTR stack. Scale 11 / 13 / 15 / 17 / 21 / 26 px, weights 500-800, `tabular-nums` for counters, body 15 px.

**Geometry:** radius 8/11/15/20/26, spacing 4-24, elevation 3 steps, minimum tap target 44 px, bottom nav 60 px + `env(safe-area-inset-bottom)`.

**Core components:** `Screen`, `TopBar` (sticky, blurred, back/title/action), `Card`, `ListRow` (icon + title + sub + chevron), `Button` (primary/soft/blue/ghost/danger, 3 sizes), `IconButton`, `Chip`, `Progress` + `ProgressRing`, `SegmentedControl`, `SearchField`, `BottomSheet`, `Toast`, `EmptyState`, `StatTile`, `BarChart`, `Flashcard`, `RatingBar`.

**Two transitions replace all dialogs:** a **bottom sheet** for actions/forms (thumb-reachable, `88dvh`, grip handle) and a **toast** for feedback (non-blocking, 3 s). `window.alert` is globally shimmed to a toast so the 57 legacy call sites improve without editing each one; `window.confirm` is replaced file-by-file with a `useConfirm()` sheet (destructive confirmations only).

---

## 8. Proposed information architecture

Replace 6 tabs with **5**, organised by learner intent:

| Tab | Route | Content |
|---|---|---|
| الرئيسية | `/` | dashboard: goal ring, streak, "continue", due count, quick actions, deck progress, word of the day |
| الكلمات | `/words` | word decks (today's `WordsPage`) |
| الجمل | `/sentences` | daily sentences + sentence decks |
| القصص | `/stories` | story library + reader |
| المزيد | `/more` | verbs, progress, settings, import/export, cloud |

`/verbs`, `/stats`, `/settings` remain real routes (pushed, nav hidden, back button) so deep links and the existing components keep working.

![Current settings screen](ui-audit/08-settings.png)

---

## 9. Screen-by-screen plan

**Home (`/`)** — new. Greeting + date; hero card with daily-goal ring (`12/20`), streak chip, and one primary CTA that resolves to the highest-value action: *review due cards* → *continue last deck* → *start first deck*; 2×2 quick actions (new words, daily sentences, stories, smart review); "continue learning" list of 3 decks with progress bars; word of the day with TTS.

**Deck list** — rewritten on `ListRow`/`rc-deck`: emoji tile, title, `N بطاقة · M جديد`, thin progress bar, favorite star, single `⋯` → action sheet (add cards, study, study hard, random, edit, export, publish, move, delete). Search moves under the header with a sticky compact bar; import/create collapse into one "+" sheet.

**Study (`LearningPage`)** — collapsed header (back, `12/20`, thin progress bar); the card occupies the middle: category chip, big Spanish word (tappable words), TTS button with slow/normal, "show answer" reveal; after reveal a 4-way self-rating bar (أعِد / صعب / جيد / سهل) that records SRS and advances automatically; maintenance actions (hide, move to mix, delete) move into a `⋯` sheet; mic stays visible because pronunciation is the differentiator, but its result renders inline under the card; undo for the last rating.

**Progress** — real data: streak, reviews today vs goal, learned/seen cards, accuracy %, 7-day bar chart, weakest 5 words (highest error rate) with a "review these" button, per-deck completion list.

**Settings** — grouped list: studied account card (email/anonymous + last sync), appearance (System/Light/Dark segmented), audio (speed + voice test), study (daily goal stepper, autoplay TTS, show translation by default), data (export, import, cloud sync, dedupe, reset), about (version from `package.json` — no more hardcoded string). Destructive actions at the bottom, red, behind confirm sheet.

**Verbs / Stories** — keep functionality; retheme only (they already read from tokens once `index.css`/`deck.css` are migrated).

---

## 10. New capabilities that make the app genuinely useful

Ordered by value per engineering hour:

1. **Leitner SRS (5 boxes, localStorage, no schema change).** Key = normalized `es` text. `recordReview(key, 0..3)` sets `box`, `due`, `correct`, `wrong`, `last`. Intervals 0/1/2/4/7/15 days. Powers the home CTA, the review queue, real stats, and the "hard cards" filter that already exists in the UI but does nothing.
2. **Daily goal + streak.** `goal` (default 20 reviews), `streak` (consecutive days with ≥ goal/2). One ring on home, one line of encouragement after each session.
3. **Real progress screen** (replaces mock stats).
4. **Undo** in the study session (last rating → restore card + box).
5. **Listening-only exercise** reusing the same cards: play Spanish, pick the Arabic meaning from 4 options (grading feeds the same SRS).
6. **Typed recall** exercise for words (Levenshtein is already implemented in `logic/levenshtein.js` for pronunciation).
7. **Review queue across decks** ("مراجعة ذكية" already exists as a shuffle; make it due-based).
8. **Word of the day** — from saved words, seeded by date.
9. **Offline audio cache** — pre-synthesize TTS for a deck on Wi-Fi (Capacitor filesystem), so study works on the metro.
10. **Placement test / level estimate** (A1-A2-B1) from 20 adaptive questions → recommends a starting deck.
11. **Achievements** (7-day streak, 100 words, 10 stories) — cheap, high retention.
12. **Grammar layer for verbs**: one-sentence rule + one example + "conjugate this" drill, instead of only tables.

---

## 11. Non-negotiables (regression guards)

- `localStorage` keys and object shapes in §4 unchanged; new fields only additive.
- `useDecks` title-merge and `useSync` merge must keep working — new metadata travels inside `sentences[]` items.
- Capacitor TTS/STT keep working in the APK; web fallback unchanged.
- `HashRouter` stays (Electron `file://`).
- Every existing action remains reachable (add, import CSV/Quizlet/paste, export, publish, community, duplicates cleanup, unhide, move-to-mix, delete).
- `npm run build` stays clean; no new runtime dependency without discussion.
- Light **and** dark must be verified on every screen; 390 px and 360 px widths must not overflow.

---

## 12. Questions for Copilot

1. Is the diagnosis fair — specifically, is **"no per-card learning state"** really the highest-leverage fix, or would you prioritise the visual/theming chaos first because it is what users judge in the store screenshots?
2. On the navigation change (6 tabs → 5 + "المزيد"): would you instead keep 6 and demote الأفعال to a chip inside the library? What is your rule of thumb here?
3. SRS scope: Leitner 5 boxes vs SM-2. Given this is a vocabulary app for beginners and the data model is `localStorage`, is SM-2 worth the complexity? How would you migrate when the schema eventually moves to Firestore?
4. Data safety (finding F13): `useDecks` rewrites the whole `repite_custom_decks` array on every change and `useSync` merges by **title**. If a user renames a deck on two devices, data is lost or duplicated. What is the cheapest correct fix — stable IDs + merge-by-id + tombstone union — and can it be done without breaking the existing sync contract? And should the hardcoded "master profile" merge stay (as content distribution) or become an explicit `published: true` flag?
5. Global `window.alert` shim → toast: acceptable engineering compromise, or hidden landmine (e.g. code that depends on blocking behaviour)?
6. Perf: 1.58 MB `library.json` parsed at boot. Would you (a) move to a chunked `import()` per section, (b) precompute word/sentence indexes in the `web-factory` build step, or (c) keep it and just memoize? Payload matters because this ships inside an APK.
7. Accessibility: what is a realistic definition of done for AA on a Duolingo-style app, and which of the current colors must change in this specific palette?
8. Which three items from §10 would you ship in the first release and which would you cut? Rank by retention impact, not by novelty.
9. The repo also contains a complete Kotlin/Compose implementation. Should the strategy be "React is the product, Kotlin is frozen" or "merge into native"? What breaks if we freeze Kotlin while the store listing points at the APK?
10. Anything in §11 (regression guards) you think is wrong or missing before I start rewriting screens?

---

## 13. Suggested delivery phases

| Phase | Scope | Acceptance |
|---|---|---|
| P1 (1-2 d) | tokens + `deck.css`/`index.css` migration + sheet/toast primitives + nav shell | every screen renders correctly in light and dark at 390 px; `alert` no longer appears |
| P2 (1 d) | Home dashboard + new deck list | a new user can start a session in ≤ 1 tap |
| P3 (2 d) | Study screen rebuild + SRS + ratings + undo | ratings persist; due counts drive home; session survives reload |
| P4 (1 d) | Progress screen (real data) + settings groups | no mock numbers anywhere |
| P5 (1 d) | IA: routes `/words`, `/more`; back navigation; deep links | all old URLs still resolve or redirect |
| P6 (1 d) | perf + a11y pass | first paint < 1.2 s on a mid-range device; axe: no critical issues |
| P7 (1 d) | build, APK sync, store screenshots | `vite build` + `npx cap sync android` clean |

---

## Appendix — evidence map

| Finding | Files / lines |
|---|---|
| Split theming | `index.css` :root; `DeckListPage.jsx:286`; `DeckCard.jsx:19,99-123`; `LearningPage.jsx:483,662` |
| 6 tabs | `App.jsx:21-46` |
| Mock stats | `StatsPage.jsx:12-32` |
| Zeroed badges | `DeckListPage.jsx:423-426` |
| Destructive 36 px buttons | `DeckCard.jsx:58-93` |
| 3 toolbars in study header | `LearningPage.jsx:485-609` |
| alerts / confirms | 84 / 11 call sites across `src/` |
| No safe area | `index.html:33`; `index.css:58` |
| Startup filtering | `WordsPage.jsx:15-19`; `SentencesPage.jsx:7-20`; `StoriesPage.jsx:27-33` |
| Double tap handlers | `LearningPage.jsx:86-94` |
| Reload mid-session | `LearningPage.jsx:571-575` |
| Duplicate error UI | `index.html:11-28`; `main.jsx:40-58` |
| Title-keyed sync + master merge | `useSync.js:109-110,137-166,168-176` |
