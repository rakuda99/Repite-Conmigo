# Spanish Course Audit — Repite Conmigo

**Scope:** the authored curriculum (25 units, 50 lessons, 400 items), the 25 grammar blocks, the exercise engine, and the reading/pronunciation/writing strands, as they exist in `web-app/src/data/` and `web-app/src/logic/` today.
**Audience:** adult Arabic-speaking beginners (A1.1 → A2.2).
**Method:** static audit of the data files + generator + UI, plus measurements (counts, levels, phonetic coverage). Nothing was rewritten.

---

## What is already solid

| Area | Evidence |
|---|---|
| Curriculum size | 25 units × 2 lessons × 8 items = **400 items**, 6 dialogues |
| Consistency | every unit has exactly 2 lessons and 8 items per lesson — predictable weekly load |
| Grammar coverage | **25 grammar blocks**, each with a title, 3 rules and 2 bilingual examples |
| Exercise variety | 7 auto-graded types: recognition, listening, cloze, ordering, translation bank, typing, matching, picture |
| Answer keys | automatic grading with held correction and explicit expected answer |
| Bilingual support | every item has an Arabic gloss; no empty translations (verified: 0) |
| Adult register | examples are about work, travel, cafés, health — no childish scenarios |
| Offline | everything bundled (vocabulary, dialogues, 36 photos) |

---

## 1. Critical

### C1 — There is no pronunciation strand at all

The course teaches **zero** phonetics. Pronunciation is delegated entirely to device TTS and to a speech-recognition "practice" button (`PronounceButton.jsx` → `startSTT`). That measures *whether the recogniser heard something*, not whether the learner produced Spanish sounds.

The vocabulary is full of the exact sounds Arabic speakers need taught:

| Sound | Words already in the course | Taught? |
|---|---|---|
| `j` = /x/ | 26 words (trabajo, viaje, jugar…) | no |
| `rr` / `r-` | 6 words (perro, arroz, correr…) | no |
| `ñ` | 12 words (mañana, niño, año…) | no |
| `ll` / `y` | 21 words (llave, calle, llegar…) | no |
| silent `h` | 9 words (hola, hora, hablar…) | no |
| written accent / stress | **84 words** with á é í ó ú | no |

**Fix (highest value in the whole audit):** add a 5-lesson pronunciation strand before/alongside unit 1, each with minimal pairs and an ASR-scored drill:
1. The five pure vowels — `a e i o u` never reduce; contrast `pero/perro` at vowel level.
2. `r` vs `rr` vs `l` — `pero/perro`, `caro/carro`, `hola/hora`.
3. `j` and soft `g` — `trabajo`, `gente`, `girasol`; warn that `j` ≠ Arabic ح.
4. `c/z` (θ in Spain, s in Latin America) and `b/v` (same sound) — pick one variety and state it.
5. Stress and accents — aguda / llana / esdrújula, and why `mamá` ≠ `mama`.

Each lesson: 6–8 items `{ es, ar, tip_ar, minimalPair }`, the same exercise types already exist, plus a "قارن" audio pair. This is the single change that most improves adult beginners' intelligibility.

### C2 — Three conflicting level systems

The same 25 units carry three different levels:

- `unit.level` in `curriculum*.js`
- positional levels in `path.js` (`levelForPosition`: A1.1 ×6, A1.2 ×7, A2.1 ×6, A2.2 ×7)
- the level column in `docs/SYLLABUS.md`

Measured disagreements between the data and the positional syllabus: **8 of 25 units**

| Unit | data | syllabus position | position # |
|---|---|---|---|
| politeness | A1.2 | A1.1 | 2 |
| articles | A1.2 | A1.1 | 3 |
| verbs | A2.1 | A1.1 | 5 |
| home | A2.1 | A1.2 | 10 |
| directions | A2.2 | A1.2 | 13 |
| clothes | A2.1 | A2.2 | 20 |
| health | A2.1 | A2.2 | 21 |
| cafe | A2.2 | A1.2 | 9 |

Consequence: the "A1.1" badge a learner sees can contradict the roadmap position, and the doc cannot be trusted as a reference.

**Fix:** make `SYLLABUS_ORDER` the only source of truth — derive `level` from the index (`levelForPosition`) and delete the per-unit `level` field, or generate `SYLLABUS.md` from the code so they cannot drift.

### C3 — Grammar accuracy errors in three blocks

| Block | Problem | Correct version |
|---|---|---|
| Unit 1 «فعل ser + الضمائر» | second example is **`¿Cómo estás?`** — that is *estar*, not *ser*, and it is never explained | replace with `¿Cómo eres?` / `Eres muy amable.` and add a one-line ser vs estar note |
| Unit 6 «الملكية: mi / mis» | rule says «تُطابق الجمع فقط» — inaccurate: the possessive agrees in **number with the noun**, not "only plural" | «mi + اسم مفرد، mis + اسم جمع؛ لا تتغير مع جنس الاسم» |
| Unit 13 «pretérito -ar» | the table lists only `-ar` endings, but the example is **`¿Comiste paella?`** (`-er`), and no `-er/-ir` endings are given | either use `¿Hablaste con ella?` or retitle to «الماضي: -ar و -er/-ir» and add `comí/comiste/comió` |

Also minor: unit 3 («tener للعمر») uses `¿Cuánto cuesta?` as its second example — a price question, not age. Fine as recycling, but it should carry a label («للسعر، انظر وحدة الأرقام»).

---

## 2. Pedagogical / structural gaps

### P1 — Reading is generated, not authored, and never assessed

The only reading in the product is `storyForLesson()`: an AI story produced **on tap**, with no comprehension questions, no level guarantee, and nothing offline. So the course has no measured reading comprehension at A1/A2.

**Fix:** author **one 60–90-word passage per checkpoint** (8 passages), built from the unit's own vocabulary, each with 5 questions (3 literal, 1 inference, 1 vocabulary-in-context). Store as `data/readings.js`; reuse the existing checkpoint UI.

### P2 — Writing is recognition-only

The learner never produces free text: `TYPING` is one word, `AR_ORDER` is a word bank, `ORDER` is a word bank. There is no dictation and no open production with a model answer.

**Fix (two small additions):**
1. **Dictation** — play the phrase, learner types it; grade with the existing `similarityFor` (≥85). Reuses `TTS` + `TYPING` screens, so it is a ~1-file change.
2. **One production task per unit** in the result screen: «اكتب جملتين عن نفسك باستخدام: …» with a **model answer** and a 3-point self-check (verb form, gender agreement, accent). No AI needed.

### P3 — Data order and syllabus order disagree for 24 of 25 units

`SYLLABUS_ORDER` in `path.js` is the runtime truth, but the arrays in `curriculum*.js` list the units in a different order (e.g. `politeness` is #2 in the syllabus and #11 in the data). Runtime is correct; **maintenance is not** — a future author adding a unit at the "wrong" place will silently break the intended progression.

**Fix:** reorder the arrays to match `SYLLABUS_ORDER`, or build the array with `SYLLABUS_ORDER.map(id => unitById[id])`.

### P4 — Eight duplicate headwords inflate the deck

`el aeropuerto`, `la estación`, `la oficina`, `mañana`, `trabajar`, `la mesa`, `el camarero`, `el médico` each appear twice (two units). The SRS key normalises the word, so the learner sees one card but the curriculum claims 400 items.

**Fix:** keep the second occurrence but tag it `reviewOf: 'travel'` and exclude tagged items from the "new items" count in the lesson header.

### P5 — Cognitive-load spike in the numbers unit

`من 9 إلى 100` compresses 9–100 into **one lesson of 8 items** — the biggest single jump in the course. Adult learners need the teens and the tens separated.

**Fix:** split into «11–20» and «العشرات 30–100» across the unit's two lessons, keeping 8 items each.

### P6 — Politeness is taught twice under two names

«طلب مهذب» (politeness unit) and «الطلب المهذب» (café unit) carry near-identical rules (`por favor`, `quisiera`, `¿me puede ayudar?`). Repetition is fine; two verbatim blocks is not.

**Fix:** make the café unit a *transfer* task («اطلب في مقهى»), and reference the politeness rules instead of repeating them.

---

## 3. Polish

- **P-1** Question words are stored bare (`qué`, `cómo`) while the unit rule says «علامة ¿ في البداية». Store the display form `¿qué?` and keep the bare form as the SRS key.
- **P-2** Every unit has exactly 2 lessons / 16 items — even `past` and `plans`, the two hardest. Consider 3 lessons (24 items) for A2.1+.
- **P-3** Emoji-decorated unit titles are friendly but read young; for an adult product keep the emoji only in the roadmap, not in the lesson header.
- **P-4** `mañana` appears in `time` and `plans` with different senses (morning / tomorrow) and one gloss only. Split the gloss per sense.
- **P-5** No "variety of Spanish" statement anywhere. `c/z`, `vosotros`, `ll` differ between Spain and Latin America; state the target variety once (recommended: neutral Latin American + a Spain note).

---

## Priority order, with effort

| # | Fix | Effort | Why first |
|---|---|---|---|
| 1 | Pronunciation strand (5 lessons) | ~2 files + data | the only missing *skill* in the course |
| 2 | Single source of truth for levels | small refactor | removes 8 contradictions + doc drift |
| 3 | The three grammar corrections | minutes | factual errors in beginner material |
| 4 | Dictation exercise | 1 file | turns recognition into production |
| 5 | 8 authored reading passages | data + 1 screen | reading becomes measurable |
| 6 | Split numbers unit, tag duplicates, reorder arrays | small | load + maintainability |

**Not in scope of this audit:** the exercise generator, SRS scheduling, and UI were reviewed for correctness only; they are functioning (verified by the running suites).
