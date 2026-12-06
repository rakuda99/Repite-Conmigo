# Repite Conmigo — Program & Curriculum Report
**Purpose:** review the current product and the authored A1→A2 curriculum, then advise on what to change.
**Audience:** external reviewer (Copilot) · **Date:** 2026-12
**How to use:** `@docs/PROGRAM_REPORT_EN.md Review this report and answer the 12 questions at the end.`

---

## 1. What the product is

A Spanish course for **Arabic speakers**, built as one React codebase that ships as:

| Target | How | Status |
|---|---|---|
| Android APK | Capacitor 6 (WebView, native TTS + STT plugins) | shipping (debug builds) |
| Windows EXE | Electron 33, portable | shipping |
| Web | static `dist/` (HashRouter) | works |

No backend is required. Firebase (free tier) is optional and only used for account + deck sync.

**Design constraints that shape everything:**
- offline-first, `localStorage` as the source of truth
- no new runtime dependencies (React + existing packages only)
- every new state key must be additive (existing keys untouched)
- Arabic-first RTL, 360–430 px, tap targets ≥ 44 px, light + dark
- free tier only: AI features fall back to local algorithms when quota/budget is exhausted

---

## 2. Architecture

```
pages/PathPage          → the guided home (one decision: continue the next step)
  └ pages/LessonPage    → intro → learn → exercises → result
       ├ logic/lesson.js      deterministic generator (seeded RNG)
       ├ ui/DialogueRunner    conversation lessons
       ├ ui/PronounceButton   in-lesson pronunciation scoring
       └ logic/srs.js         Leitner SRS (unchanged since v1)
logic/path.js            units, lessons, unlock rules, checkpoints, progress
logic/xp.js              XP, combo, levels, stars
logic/quests.js          3 daily quests per learner band
logic/curriculum + data/ the authored course (this report's focus)
logic/prefs.js           translation/speed/pause/voice/beginner
```

**localStorage keys (all additive):**

| Key | Purpose |
|---|---|
| `repite_srs_v1` | per-card Leitner state (box, due, ok/bad, SM-2-ready fields) |
| `repite_path_v1` | unit/lesson completion, best accuracy, checkpoint, in-progress lesson |
| `repite_xp_v1` | total XP, per-day `{xp, ex, ok}`, best combo |
| `repite_prefs_v1` | translation visible, speed, pause, voice, beginner, large text |
| `repite_gloss_cache_v2` | word → Arabic translations cached forever |
| `repite_custom_decks`, `repite_saved_custom_words`, `repite_custom_stories`, `repite_favorites`, `repite_deleted_*` | pre-existing learner content (untouched) |

---

## 3. The learning loop (what a learner actually does)

```
Home (one card)
  → unit chip · next lesson title · item count · minutes · objective
  → [ ابدأ ]
Intro screen      : what you will learn, N items, 3–5 min, the objective
Learn screen      : one card per item — Spanish, Arabic, TTS (normal/slow), mic
Exercises (10)    : mix of 5 types, each answer updates SRS once
Result screen     : stars, accuracy, XP, best combo, continue / retry
Unit test (12)    : ≥70% to pass
Checkpoint (12)   : cumulative review of every unit so far, ≥70% unlocks the next unit
```

Two extra surfaces exist for practice outside the path: deck study (`/words`) and story reading (`/stories`), plus a listening game (`/listen`). They all feed the same SRS.

---

## 4. Curriculum inventory (as shipped)

**25 units · 50 authored lessons · 400 items · 6 dialogues.** Every lesson is exactly 8 items; each unit is 2 lessons; units 1, 17, 18, 21, 22, 25 additionally carry a dialogue lesson.

### Level A1.1 — البدايات
| # | Unit | Lessons (8 items each) |
|---|---|---|
| 1 | التحيات والتعريف | التحيات الأساسية · التعريف بالنفس — **+ dialogue (3 turns)** |
| 2 | العائلة | الأسرة المباشرة · الأقارب والعلاقات |
| 3 | الأرقام | من 1 إلى 10 · من 9 إلى 100 |

### Level A1.2 — الأساسيات
| # | Unit | Lessons |
|---|---|---|
| 4 | الطعام والشراب | أساسيات المطبخ · في المطعم |
| 5 | الصفات والألوان | الألوان · صفات شائعة |
| 6 | الأماكن والمدينة | أماكن يومية · السفر والتنقل |
| 7 | أدوات التعريف والجنس | أدوات التعريف · أدوات النكرة |
| 8 | الضمائر وحروف الجر | الضمائر · حروف الجر |
| 9 | المجاملات والتعامل | كلمات الأدب · جمل تعامل |

### Level A2.1 — التوسّع
| # | Unit | Lessons |
|---|---|---|
| 10 | الوقت والزمن | وحدات الزمن · ظروف الزمن |
| 11 | أفعال أساسية | أفعال أساسية 1 · أفعال أساسية 2 |
| 12 | الروتين اليومي | أفعال الروتين · جمل يومية (sentences) |
| 13 | الماضي البسيط | أفعال الماضي · جمل عن أمس (sentences) |
| 14 | المستقبل والخطط | التعبير عن الخطط · جمل الخطط (sentences) |
| 15 | السؤال والاستفهام | أدوات السؤال · أسئلة جاهزة (sentences) |
| 16 | الصحة والجسم | أعضاء الجسم · في العيادة — **+ dialogue** |
| 17 | الملابس والتسوق | الملابس · في المتجر — **+ dialogue** |
| 18 | الطقس والفصول | الطقس · الفصول |
| 19 | المنزل والغرف | غرف المنزل · الأثاث |

### Level A2.2 — الاستقلال
| # | Unit | Lessons |
|---|---|---|
| 20 | حوار: في المقهى | طلب ورد · مفردات المقهى |
| 21 | العمل والمهن | المهن · في العمل — **+ dialogue** |
| 22 | السفر والمواصلات | وسائل النقل · في المحطة — **+ dialogue** |
| 23 | الحيوانات | حيوانات شائعة · عبارات عن الحيوانات |
| 24 | الهوايات والرياضة | الرياضة · هوايات |
| 25 | الاتجاهات والطريق | الاتجاهات الأساسية · السؤال عن الطريق — **+ dialogue** |

### Grammar micro-lesson per unit (one per unit, 25 total)
Examples: ser + pronouns · mi/mis · tener for age · el/la/los/las · querer + noun · adjective agreement · estar for place · time expressions · present tense -ar · reflexive verbs · pretérito · ir a + inf · question words · doler · price & size · hace + weather · hay/está · ¿En qué trabajas? · salir/llegar · me gustan · me gusta + inf · directions imperative.

Each micro-lesson = a title, 3 rules, 2 example pairs. It opens from the unit card ("قاعدة الوحدة") as a bottom sheet.

### Dialogues (6)
| Context | Turns | Design |
|---|---|---|
| التعريف بالنفس | 6 | learner produces every B line |
| في العيادة | 6 | symptom → doctor |
| في المتجر | 8 | asking size/price |
| تعريف بالعمل | 6 | job small-talk |
| محطة القطار | 6 | ticket purchase |
| السؤال عن الطريق | 6 | asking the way |

---

## 5. Exercise system

### 5.1 Types (all shipped)

| Type | What the learner does | SRS quality on success | Notes |
|---|---|---|---|
| `mc_es_ar` | sees Spanish, picks Arabic | GOOD (2) | 4 options |
| `mc_ar_es` | sees Arabic, picks Spanish | GOOD (2) | 4 options, LTR |
| `listen_mc` | hears Spanish (TTS), picks Arabic | EASY (3) | auto-plays |
| `order` | rebuilds a sentence from word chips | EASY (3) | phrases ≥3 words |
| `typing` | writes the Spanish for the Arabic prompt | EASY (3) | accent-insensitive similarity ≥85; 70–85 = "almost" → HARD |
| `dialogue` | picks the correct reply line | — (lesson-level) | 3 options, distractors from other dialogues |
| `pronounce` | records a word, Whisper scores it | — (practice only) | available in the learn step |

### 5.2 Generation rules (`logic/lesson.js`)

- Deterministic: `seed = hash(unitId:lessonIndex)` → the same lesson on retry/resume.
- 8 distinct cards → 10 exercises (2 reinforcement slots at positions 7 and 9, different type).
- Pools: new (no SRS record), due (`due <= today`), weak (`box ≤ 2` or error rate ≥ 0.4), strong (`box ≥ 3`).
- Standard lesson: 3 new + 3 due + 2 weak, deficits redistributed (due → weak → strong).
- First two exercises are always seen material (no new word in the first 30 seconds).
- Type choice by box: `box ≤ 1` → MC/listening; `box 2` → listening/MC/10% typing; `box ≥ 3` → 33% typing; phrases → 55% order.
- No card twice within 2 positions; max twice per lesson.

### 5.3 Unit test & checkpoint
- Unit test: 12 exercises across the unit, due/weak first, pass ≥70%.
- Checkpoint: 12 exercises sampled from **all units learned so far**, weighted to due/weak/failed, pass ≥70% — this is the gate to the next unit (spaced review by design).

### 5.4 XP / levels / quests
- 10 XP correct, 2 wrong, combo +2 each after the second (cap +10), +20 lesson, +15 perfect, +10 first time, +30 checkpoint, +60 unit test.
- Level curve `100 + 40(L−1)`; the daily goal remains reviews-based (1 exercise = 1 review) so there is a single counter.
- 3 quests/day selected by learner band (avg SRS box), derived from real counters (lessons today, exercises today, new words, accuracy).

---

## 6. Content format (how a unit is authored)

```js
{
  id: 'directions', title: 'الاتجاهات والطريق', level: 'A2.2', emoji: '🧭',
  objective: 'تسأل عن الطريق وتفهم الاتجاهات وتعطيها.',
  grammar: { title, rules: [3], examples: [{es, ar}, {es, ar}] },
  lessons: [
    { title: 'الاتجاهات الأساسية', items: [ {es:'a la derecha', ar:'على اليمين'}, … ×8 ] },
    { title: 'السؤال عن الطريق', items: [ … ×8 ] }
  ],
  dialogue: { context, turns: [{speaker:'A'|'B', es, ar}, …] }   // optional
}
```

Units are ordered automatically by CEFR level (A1.1 → A1.2 → A2.1 → A2.2), preserving authored order inside a level. The learner's own decks are appended at the end as "محتوى إضافي" units.

---

## 7. Quality evidence (automated, Puppeteer + local assertions)

| Suite | Checks | Result |
|---|---|---|
| Guided home (collapsed path, intro narrative) | 11 | pass |
| Path + XP + lesson completion | 8 | pass |
| Learn step + pronunciation + continue/retry | 7 | pass |
| Conversation lesson | 5 | pass |
| Checkpoint gate | 5 | pass |
| Typing exercise | 4 | pass |
| Classic study SRS loop | 12 | pass |
| Story reader (single slide, translation hide) | 8 | pass |

Build: `vite build` clean, no new dependencies, entry chunk ≈ 160 KB gzip with the 1.6 MB library lazily loaded.

---

## 8. Honest gaps (where I would expect criticism)

1. **No placement test.** A false beginner starts at «التحيات» even if they know A1.
2. **Fixed lesson size.** Every lesson is exactly 8 items / 10 exercises regardless of difficulty.
3. **Dialogue practice is selection-only.** The learner picks the reply; they never *produce* it by voice (the mic exists in the learn step but not in dialogues).
4. **No grammar drills.** Grammar is a read-only sheet; nothing tests the rule (e.g., conjugation tables).
5. **Listening is only "pick the meaning".** No dictation, no "type what you hear".
6. **Content density.** 400 items over 25 units ≈ 2 weeks for an average learner; there is no A2 completion path yet (no B1).
7. **Repetition risk inside a lesson.** With 8 cards → 10 exercises, a card can appear twice with a different type; a learner may notice.
8. **Ordering inside a level is authored by feel**, not by frequency data.
9. **No spaced review of dialogues** — a dialogue is passed once and never revisited unless the checkpoint happens to include its items (it cannot: dialogues have no items).
10. **Unit tests reuse the same generator** as lessons (no unseen format), so a high lesson score nearly guarantees a test pass.

---

## 9. Questions for the reviewer

1. **CEFR accuracy.** Looking at the 25 units and their placement, which units are mis-levelled (too early / too late)? Be specific.
2. **Sequencing.** Is "greetings → family → numbers → food → adjectives → places → articles → pronouns → politeness" defensible, or would you reorder? What is the strongest argument for putting *articles/pronouns* before the noun themes?
3. **Lesson size.** Is 8 items / 10 exercises the right unit of work for a 3–5 minute beginner session, or should it scale with difficulty?
4. **Exercise mix.** Given the 5 types and the box-based ratios, what would you change to maximise retention for an absolute beginner in week 1?
5. **Dialogues.** Beyond "pick the reply", what is the cheapest high-value upgrade: voice reply with Whisper scoring, reorder the conversation, or fill-the-blank in a turn?
6. **Checkpoint design.** Is a cumulative checkpoint after *every* unit too heavy (25 checkpoints)? Would you make it adaptive (only units 3, 6, 10…)?
7. **Assessment.** How would you build a 10-minute placement test from this content that outputs a starting unit, without new content?
8. **Gaps.** Which 3 topics are most conspicuously missing for A1–A2 Arabic speakers? (candidates: numbers >100 & dates, telling the time in detail, comparatives, possession, daily transactions, school/work, emotions, technology.)
9. **Grammar.** Should the app add drills per grammar point? If yes, what is the minimal shape that fits the existing exercise pipeline?
10. **Retention.** With XP + quests + streaks + path, what is the biggest *remaining* retention risk for D7, and what would you add (or remove) in the next 2 days?
11. **Content economy.** 400 items = ~2 weeks. What is the right expansion rate and format for the next 400 (more units, longer units, or richer item types)?
12. **Anything a beginner would find confusing** in the loop: intro → learn → exercises → result → test → checkpoint? Where would you simplify?

---

## Appendix — full lesson list (25 units)

| # | Level | Unit | Lesson 1 | Lesson 2 | Dialogue |
|---|---|---|---|---|---|
| 1 | A1.1 | التحيات والتعريف | التحيات الأساسية | التعريف بالنفس | ✔ 6 turns |
| 2 | A1.1 | العائلة | الأسرة المباشرة | الأقارب والعلاقات | — |
| 3 | A1.1 | الأرقام | من 1 إلى 10 | من 9 إلى 100 | — |
| 4 | A1.2 | الطعام والشراب | أساسيات المطبخ | في المطعم | — |
| 5 | A1.2 | الصفات والألوان | الألوان | صفات شائعة | — |
| 6 | A1.2 | الأماكن والمدينة | أماكن يومية | السفر والتنقل | — |
| 7 | A1.2 | أدوات التعريف والجنس | أدوات التعريف | أدوات النكرة | — |
| 8 | A1.2 | الضمائر وحروف الجر | الضمائر | حروف الجر | — |
| 9 | A1.2 | المجاملات والتعامل | كلمات الأدب | جمل تعامل | — |
| 10 | A2.1 | الوقت والزمن | وحدات الزمن | ظروف الزمن | — |
| 11 | A2.1 | أفعال أساسية | أفعال أساسية 1 | أفعال أساسية 2 | — |
| 12 | A2.1 | الروتين اليومي | أفعال الروتين | جمل يومية | — |
| 13 | A2.1 | الماضي البسيط | أفعال الماضي | جمل عن أمس | — |
| 14 | A2.1 | المستقبل والخطط | التعبير عن الخطط | جمل الخطط | — |
| 15 | A2.1 | السؤال والاستفهام | أدوات السؤال | أسئلة جاهزة | — |
| 16 | A2.1 | الصحة والجسم | أعضاء الجسم | في العيادة | ✔ 6 turns |
| 17 | A2.1 | الملابس والتسوق | الملابس | في المتجر | ✔ 8 turns |
| 18 | A2.1 | الطقس والفصول | الطقس | الفصول | — |
| 19 | A2.1 | المنزل والغرف | غرف المنزل | الأثاث | — |
| 20 | A2.2 | حوار: في المقهى | طلب ورد | مفردات المقهى | — |
| 21 | A2.2 | العمل والمهن | المهن | في العمل | ✔ 6 turns |
| 22 | A2.2 | السفر والمواصلات | وسائل النقل | في المحطة | ✔ 6 turns |
| 23 | A2.2 | الحيوانات | حيوانات شائعة | عبارات عن الحيوانات | — |
| 24 | A2.2 | الهوايات والرياضة | الرياضة | هوايات | — |
| 25 | A2.2 | الاتجاهات والطريق | الاتجاهات الأساسية | السؤال عن الطريق | ✔ 6 turns |
