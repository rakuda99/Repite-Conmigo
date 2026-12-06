# Design Review — Expert Panel Synthesis

Three specialist reviews were run in parallel against the shipped code: **UX flow**, **visual system**, **instructional sequencing**. This document records the verdicts, what was shipped immediately, and the prioritised backlog that remains.

---

## 1. Instructional sequencing (CEFR designer)

### The three worst errors
1. **`verbs` (conjugation) sits at unit 11**, yet units 1, 4, 6 and 10 already depend on *soy / quiero / está / son las*. Learners meet ~32 unanalysable phrases before the engine behind them.
2. **`adjectives` (5) precede `articles` (7).** Agreement is taught before gender exists, and after `family` + `food` handed the learner 16 nouns with articles nobody explained.
3. **Survival language and dialogues are buried.** `politeness` is unit 9; 5 of 6 dialogues sit at units 16–25, so units 2–15 contain no conversation practice.

### Proposed order (same 25 units, zero new content)
```
1 greetings   2 politeness  3 articles   4 numbers   5 verbs(ser/estar/tener/ir/querer)
6 family      7 adjectives  8 food       9 cafe     10 home
11 places    12 prepositions 13 directions 14 time   15 weather
16 questions 17 routine     18 past      19 plans    20 clothes
21 health    22 animals     23 work      24 travel   25 hobbies
```
Structural edits proposed: merge `cafe` into `food`, merge `weather` into `time`, split `verbs` into copulas vs regular present, split `questions` (basic interrogatives early). Net unit count unchanged.

### Prerequisite violations found
`articles → adjectives/family/food/home/clothes/health/animals` (violated), `ser/estar/tener → greetings/food/places/time/health` (violated), `home (hay/está) → places` (violated), `gustar → animals/hobbies/work dialogue` (violated), `numbers → every price unit`.

### Content hygiene
400 items but **392 unique SRS keys** — 8 exact duplicates (`el médico`, `la estación`, `el aeropuerto`, `la oficina`, `la mesa`, `el camarero`, `trabajar`, `mañana`). Also: `al / del` contractions are used in items but never taught; `hay` exists only as a grammar note, never as an item; the "count to 100" objective is false (17 is the highest number taught).

### Verdict
> In real terms this is late **A1.2 wearing A2 labels**: 16 "A2" units are topic vocabulary while the A1 spine (gender, `hay`, conjugation as forms) is missing.

**Highest-leverage single change:** replace the CEFR-string sort with an explicit prerequisite order that puts `articles` and `verbs` in the first five. Three-line edit, no new content.

---

## 2. UX flow (mobile UX designer)

### First 10 seconds — concrete findings
- Day one shows **«20 مراجعة متبقية»** before the learner has learned anything: the product opens in a state of failure.
- The `⋯` button silently opens **a second, different home** (`/dashboard`) with its own CTA. Two homes, no explanation.
- The hero states `6 عناصر جديدة` while the lesson intro prints `عدد العناصر 8` — two numbers, one screen apart.

### Navigation verdict: **5 tabs are wrong**
Three of five tabs (`الكلمات`, `الجمل`, `القصص`) are content libraries the path already consumes; `المزيد` is four rows that all lead to one screen. Proposal: **4 tabs** — `الرئيسية` · `تدرّب` · `المكتبة` (segmented: كلمات/جمل/قصص/أفعال/استماع) · `المزيد`.

### Lesson friction: 20 interactions per lesson
Proposed merge: **hero → learn (one scrollable deck) → exercises → result**. Delete the intro for numeric lessons (keep it for tests/checkpoints), delete 3 of 3 redundant "skip" affordances, keep one.

### Edge states — what is wrong
| State | Current | Should be |
|---|---|---|
| Interrupted | resume only visible if the paused lesson is the current step | always-visible "أكمل الدرس" card |
| Failed lesson | retry returns to the **intro**, forcing 8 learn taps again | retry goes straight to the exercises |
| Unit test at 60–69% | says "متابعة إلى الوحدة التالية" but `recordTest` needs 70% → reopens the same test | one honest threshold (fixed — see below) |
| Mic denied | 0.75 rem line under the button, Android denial is permanent | a card with settings link + listening fallback |
| Offline | pronunciation fails with a generic error | "النطق يحتاج إنترنت" chip, hide the mic |
| Course finished | CTA sends the learner to `/words` | "أنهيت المسار 🎉 · راجع أي وحدة" |

---

## 3. Visual system (product designer)

### Measured inconsistencies
32 font sizes, 15 gap values, 43 padding declarations, **88 hex literals in CSS + 224 in JSX**, 177 inline `fontSize` props, 10 transition durations, no z-index scale, no motion tokens.

### Critical defects
1. **Negative letter-spacing on Arabic** (`h1–h4: -0.2px`, `.rc-h1: -0.4px`, `.rc-flash__word: -0.5px`) closes cursive joins.
2. **`--ink-3` failed AA**: `#8a9ca2` on white = 2.85:1 (needs 4.5).
3. **`#fff` on `--brand` = 3.37:1** — the primary button is not AA.
4. Disabled buttons use `opacity: .45`, which destroys contrast instead of using a disabled surface token.
5. Mutating wrong answers with `opacity: .55` drops them below AA.
6. `color-mix()` used in the sticky header and bottom nav — **unsupported on older Android WebViews**, producing a transparent header.

### Type scale proposed
`11 / 13 / 15 / 17 / 20 / 25 / 34 (Latin) / 38 (Arabic)` px with Arabic line-heights 1.6–1.75 and reading view at 19 px / 1.95.

### Colour fixes proposed
`--ink-3 → #586e73` (5.39), `--brand-solid #0b7a3d` for fills with `--on-brand`, `--brand-text #0a6a33` for text, `--blue #1b5ec7`, amber `#8a5c00`, red `#c0333a`, dark `--on-brand #06231a`, dark `--ink-3 → #8fa2a9`.

### Motion
120 ms for touch, 260 ms for sheets with a real exit, 160 ms verdict, 420 ms progress, 2×80 ms 3 px shake for wrong. No bounce above 8 % overshoot.

---

## 4. Shipped immediately (this pass)

| Change | Why |
|---|---|
| `--ink-3` light/dark corrected to AA (`#586e73` / `#8fa2a9`) | cheapest legibility win, affects every meta label |
| Sticky header + bottom nav use **solid** backgrounds | `color-mix` unsupported on older WebViews (the overlap seen on device) |
| **Second home removed** — the `⋯` button is gone; "لوحة اليوم" moved into `المزيد` | one home, one CTA |
| **Goal card hidden until activity exists** | no "20 reviews pending" on day one |
| **Always-visible resume banner** ("أكمل الدرس الذي بدأته") | a paused lesson is never lost, even if it is not the current step |
| **Honest pass threshold** (60 % lesson / 70 % test-checkpoint) + retry text | the result screen promised progression the engine refused |
| Roadmap capped at 3 items | less planning anxiety on first run |

## 5. Backlog (ordered by impact per engineering hour)

| # | Item | Effort | Impact |
|---|---|---|---|
| 1 | Explicit prerequisite order for the 25 units (articles + verbs in the first five) | 2 h | ★★★★★ |
| 2 | Merge the learn phase into one scrollable deck (8 taps → 1) | 4 h | ★★★★★ |
| 3 | Navigation: 4 tabs + `المكتبة` hub with segmented filters | 5 h | ★★★★ |
| 4 | Delete the lesson intro for numeric lessons (keep for test/checkpoint) | 2 h | ★★★★ |
| 5 | `--brand-solid`/`--on-brand` tokens + exercise-option state table | 3 h | ★★★★ |
| 6 | Retry goes straight to the exercises (skip intro + learn) | 1 h | ★★★ |
| 7 | Mic-denied / offline states as proper cards | 2 h | ★★★ |
| 8 | Remove 8 duplicate items, teach `hay` and `al/del` as items | 2 h | ★★★ |
| 9 | Type-scale tokens + kill negative tracking on Arabic | 3 h | ★★★ |
| 10 | Motion pass (verdict shake, XP count-up, sheet exit) | 3 h | ★★ |

**Do not do yet:** a vertical Duolingo-style road of nodes (the current card + roadmap pattern is clearer for 25 units), onboarding screens, mascot.
