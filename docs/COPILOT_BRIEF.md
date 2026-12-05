PROJECT: "Repite Conmigo" — a Spanish-learning (flashcards) app for Arabic speakers.
Stack: React 19 + Vite 8, Capacitor 6 (Android APK), Electron (Windows EXE), Firebase auth/sync, all user data in localStorage. 6 learner screens + 8 modals + one study session. Content: one bundled library.json of 1.58 MB. Repo also contains a second, now-outdated Kotlin/Compose implementation.

WHAT I FOUND AFTER AUDITING THE RUNNING APP (all verified in source + screenshots):

1. SPLIT THEMING. index.css defines a light palette, but most components hardcode dark colors (deck cards #181830, sticky header #131f24, study screen #13241d). In light mode: dark header + white page + near-black cards with 11px text. ~600 literal hex values live inside inline React styles, so nothing can be themed.

2. NO LEARNING STATE. There is no per-card data at all (no interval, ease, last-seen, correct/wrong). Consequences: (a) StatsPage.jsx prints hardcoded numbers 14 / 850 / 124 / 2.5h; (b) every deck card shows "hard: 0, review: 0" (props hardcoded to 0); (c) study order is always the stored order — nothing resurfaces a missed card; (d) the home screen cannot answer "what should I study now?".

3. NAVIGATION BY DATA TYPE, NOT INTENT. 6 equal bottom tabs on a 390px screen (words, sentences, stories, verbs, stats, settings). Two are not learning surfaces; "verbs" is reference material.

4. DESTRUCTION IN THE TAP PATH. Every deck row permanently shows add + delete (dark red) + favorite as 32-36px round buttons, below the 44px minimum, with no confirm.

5. STUDY SCREEN CHROME. Three stacked toolbars (~130px) before content; 4 icon-only 15px maintenance buttons (move-to-mix, restore hidden, hide, delete). Flow is only: hidden answer -> reveal -> next. No self-rating, so the app never learns whether recall succeeded.

6. BLOCKING BROWSER DIALOGS. 84 alert() and 11 window.confirm() calls. On Android WebView every success message looks like an error dialog ("localhost says...").

7. MOBILE-UNSAFE LAYOUT. No env(safe-area-inset-*); fixed 80px nav overlaps the gesture bar; 100vh error screen; <html lang="en"> with no dir while the product is Arabic RTL; user-scalable=no blocks zoom.

8. ACCESSIBILITY. Icon-only buttons with only `title` (no aria-label), no focus-visible, 11-12px text, #afafaf muted text on white (~2.3:1), clickable <span> word chips.

9. STARTUP COST. 1.58MB JSON parsed at boot and re-filtered on render in 3 pages; single build chunk of 2.78MB (1.02MB gzip), no code splitting.

10. DATA RISK. useDecks rewrites the whole deck array; useSync merges decks by *title* (so renaming on one device duplicates/loses data) and every account also pulls a hardcoded "master" Firebase profile into its payload.

11. MICRO-BUGS. Word chips bind onClick AND onTouchEnd (double fire on WebView); restoring hidden words calls window.location.reload() mid-session; two duplicate global error overlays.

MY PLAN (to critique):
A. One token file, one .dark class, zero literal hex; mobile-first Arabic RTL; 44px targets; safe areas; light+dark verified at 360/390px.
B. IA: 5 tabs (Home, Words, Sentences, Stories, More) where More = verbs/progress/settings/data; old routes kept.
C. Home dashboard: daily-goal ring, streak, due count, single "continue/review" CTA, quick actions, deck progress, word of the day.
D. Study rebuild: compact header, big card, reveal, then 4-way self-rating (again/hard/good/easy) that feeds a Leitner SRS (5 boxes, keyed by normalized Spanish text, additive fields inside existing card objects so sync keeps working) + undo.
E. Real progress screen from SRS data (streak, reviews vs goal, accuracy, 7-day chart, weakest words).
F. Bottom sheets + toasts replace all dialogs; window.alert shimmed to a toast.
G. Perf: precompute word/sentence indexes at build time, lazy routes, split the bundle.
H. Value adds, ranked: SRS, daily goal/streak, real stats, listening-only exercise, typed recall (Levenshtein already exists), cross-deck review queue, word of the day, offline TTS cache, placement test, achievements, grammar layer for verbs.

CONSTRAINTS: localStorage schema and object shapes unchanged (new fields additive only); Firebase title-merge must keep working; Capacitor TTS/STT intact; HashRouter stays; every existing action stays reachable; no new runtime dependency.

QUESTIONS FOR YOU:
1. Is "no per-card learning state" really the highest-leverage fix, or should the visual/theming mess go first because it drives store screenshots and trust?
2. Navigation: 5 tabs + More, or keep 6 and demote "verbs" into the library as a chip? Your rule of thumb?
3. Leitner 5 boxes vs SM-2 for a beginner vocabulary app on localStorage — is SM-2 worth it, and how to migrate later to Firestore?
4. Cheapest correct fix for title-keyed sync (stable ids + merge-by-id + tombstone union)? Can it be done without breaking the current sync contract? Should the hardcoded master-profile merge stay or become an explicit published:true flag?
5. Is a global window.alert -> toast shim an acceptable compromise or a hidden landmine?
6. 1.58MB JSON: chunked dynamic import, build-time precomputed indexes, or memoize only? Payload ships inside the APK.
7. Realistic AA definition of done for a Duolingo-style app — which palette values must change?
8. Of the value-add list, which three would you ship first, ranked by retention not novelty?
9. React is the product and the Kotlin app is frozen — or merge into native? What breaks if Kotlin is frozen while the store listing points at the APK?
10. Anything missing from the constraints list before I start rewriting screens?
