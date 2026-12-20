# Audit — Repite Conmigo × Magic Factory
**Against the "A1 → C1 Visual Maps (~520)" contract (Kotlin/Compose/Room + per-map JSON schema + 3 quiz types + progress tracking)**

**Date:** 2026-12-20 · **Method:** static inspection of the actual repository, no assumptions.
**Files inspected (all under `D:\MY DATA\MY APP\Repite Conmigo`):**

| Area | Files / evidence |
|---|---|
| Native Android app (Kotlin, Compose, Room) | `app/src/main/java/com/repite/conmigo/**` 60 files · `app/src/main/assets/lessons.json` (402 KB) · `AppDatabase.kt`, `LessonDao.kt`, `Models.kt`, `LessonLoader.kt`, `Repository.kt`, `LessonViewModel.kt`, `LearningScreen.kt` |
| Magic Factory pipeline | `lesson_factory.html` (17 KB, "Magic Assistant") · `super_factory.py` (6 KB HTTP server) · `web-factory/` (React editor, `src/lessons.json` 143 lessons) · `Run_WebFactory.bat` |
| Shipped web app (React + Capacitor + Electron) | `web-app/src/data/curriculum*.js` (25 units) · `web-app/src/data/videoLessons.js` (38 lessons) · `web-app/src/data/reviews/*.json` (38) · `web-app/src/logic/*` · `web-app/src/pages/*` |
| Existing audits | `docs/AUDIT_SPANISH_COURSE.md`, `docs/SYLLABUS.md` |

---

## 0. Verdict in one screen

1. **The spec describes a product that does not exist in this repository.** The repo contains **two different apps**:
   - `app/` — the native **Kotlin / Jetpack Compose / Room** app the prompt describes (content: `lessons.json`, 144 lessons / 2,349 sentences).
   - `web-app/` — the app that is actually being shipped (React/Vite + Capacitor APK + Electron EXE; progress in **localStorage**, no Room; 25 units, A1.1 → A2.2).
2. **"Magic Factory" = `lesson_factory.html` ("Magic Assistant") + `super_factory.py` + `web-factory/`.** It is a sentence splitter + AI auto-fill + JSON writer. It has **no schema, no validator and no prompt** for the visual-map contract.
3. **Visual-map contract compliance: 0 %.**
   - `order`, `track`, `level`, `dialect`, `rule`, `examples[3–4]`, `learner_trap`, `quick_tip_ar`, `practice_sentence`, `review`, `quiz` → **none exist** in any JSON or Kotlin model.
   - Quiz types: native has 8 exercise screens (mcq, fill-blank, hidden-audio, matching, reorder, short answer, reverse short answer, true/false) but **no `trap_fix`** and **no `speaking` quiz item type**. Web has 9 exercise types, also **no `trap_fix`** and **no graded `speaking` item**.
   - `speaking` is not wired as a quiz at all: audio recording/scoring exists **only** inside the general "listen & repeat" study flow (native) and a standalone "practice pronunciation" button (web). Nothing reads `min_score`, nothing gates the quiz on ≥ 80.
   - Progress: native Room has **no per-map progress**. Entities are `Sentence`, `UserProgress`, `LearningRecord`. There is no `mapId / isCompleted / lastScore / needsReview`, no auto-flag at < 75 % and no "Retry Mistakes Only" for maps.
4. **Level scope: only A1–A2 exists.**
   - Native: 7 `rawLevel` buckets, **no CEFR tags anywhere** (`A1/A2/B1/B2/C1` => 0 matches).
   - Web: `A1.1` ×3, `A1.2` ×6, `A2.1` ×10, `A2.2` ×6 units.
   - **B1, B2, C1: zero content, zero grammar data, zero runs.** Subjuntivo / condicional / passive / reported speech do not appear in any file.
5. **Level target vs reality:** requested ~520 maps; maps that satisfy the contract **= 0**. Content that could be re-cut into maps: native 144 lessons / 2,349 sentences, web 25 units / 50 lessons / 400 items + 38 video lessons.

---

## 1. Coverage Matrix

### 1a. By level (spec contract: every map carries rule/examples/trap/tip/practice/review/quiz)

| Level | Expected maps | Spec modules | Maps matching contract | Raw content that exists | Missing | Status |
|---|---|---|---|---|---|---|
| **A1** | 80–100 | Pronunciation/alphabet, articles & gender (el/la + exceptions), pronouns & ser/estar/tener/ir/hacer, introductions/numbers/time, prepositions & directions, daily life (food/shopping/family/home), End-of-A1 Review + Speaking Test | **0** | Native: `Grammar Level 📘` 2 lessons (alphabet) + `Primary Level 👶` 21 lessons + others untagged. Web: 3×A1.1 + 6×A1.2 = 9 units, incl. articles, verbs, greetings, numbers, time, prepositions, directions, food, clothes, family, home | All 12 contract fields; pronunciation maps; End-of-A1 review + speaking test as an object | ⚠️ Partial |
| **A2** | 100–120 | Indefinido vs Imperfecto, near & simple future, reflexive/routine verbs, comparatives/superlatives, direct/indirect object pronouns, scenarios (travel, doctor, bank, complaints), End-of-A2 Review + Speaking Test | **0** | Web: 10×A2.1 + 6×A2.2 = 16 units (time, weather, questions, routine, past, plans, clothes, health, animals, work, travel, hobbies). Native: `Intermediate Level 🚀` 50 lessons (untagged) | Imperfect vs indefinido (only pretérito -ar exists), simple future, comparatives/superlatives, DO/IO pronouns, bank & complaints scenarios, end review + speaking test | ⚠️ Partial |
| **B1** | 120–140 | Subjuntivo intro (wishes/requests/emotions/advice), combining past tenses, Conditionals 1 & 2, reported speech, meaning-changing verbs (ser/estar, quedar, poner, llevar, volver), work/study/idioms, End review + speaking test | **0** | None (native `Advanced Level 🎓` 20 lessons are untagged generic; no subjuntivo/condicional/estilo indirecto data) | Everything | ❌ Missing |
| **B2** | 100–120 | Subjuntivo mastery (imperfecto/perfecto/triggers), Condicional Compuesto, advanced si clauses, passive/causative, discourse connectors, nuance vocab & por/para, End review + speaking test | **0** | None | Everything | ❌ Missing |
| **C1** | 80–100 | Stylistics, dialectal depth (ES/MX/AR/CO), irony/diplomacy/nuance, analytical writing & translation, End review + cumulative test | **0** | None (dialect field doesn't exist either) | Everything | ❌ Missing |
| **Total** | **~520** (480–580) | | **0** | 144 native lessons / 2,349 sentences; web 25 units / 400 items (+38 video lessons) | 520 maps with full contract + quiz engine + progress | ❌ Missing |

### 1b. Module-level check (A1/A2 — the only content that exists)

| Required module | Found today | Evidence | Status |
|---|---|---|---|
| Pronunciation / alphabet (A1) | Native alphabet lesson (2 lessons, 40 sentences, `Grammar Level 📘`); web has **no** pronunciation strand (`docs/AUDIT_SPANISH_COURSE.md` C1) | `assets/lessons.json` label `الحروف والنطق` | ⚠️ Partial |
| Articles & gender el/la + exceptions | Web unit `articles` (2 lessons, 8 items each) | `curriculum.js` id `articles` | ⚠️ Partial (content exists, no map schema) |
| Subject pronouns + ser/estar/tener/ir/hacer | Web `greetings` grammar (ser), `verbs` (2 lessons) | `curriculum.js` | ⚠️ Partial |
| Introductions / numbers / time | Web units `greetings`, `numbers`, `time` | `curriculum.js` | ⚠️ Partial |
| Prepositions & directions | Web units `prepositions`, `directions` | `curriculum.js` | ⚠️ Partial |
| Daily life (food, shopping, family, home) | Web units `food`, `clothes`, `family`, `home` | `curriculum.js` | ⚠️ Partial |
| End-of-A1 Review + Speaking Test | Unit tests + cumulative checkpoints (`needsCheckpoint`), **no speaking test** | `path.js` | ❌ Missing |
| Indefinido vs Imperfecto (A2) | Web unit `past` = "pretérito -ar" only; no imperfecto | `SYLLABUS.md` #18 | ❌ Missing |
| Near & simple future | Web unit `plans` = "ir a + مصدر" only | `SYLLABUS.md` #19 | ⚠️ Partial |
| Reflexive / routine verbs | Web unit `routine` | `SYLLABUS.md` #17 | ⚠️ Partial |
| Comparatives / superlatives | None | — | ❌ Missing |
| Direct / indirect object pronouns | Web `prepositions` unit = "الضمائر وحروف الجر" (needs review; not a DO/IO unit) | `SYLLABUS.md` #12 | ⚠️ Partial |
| Scenarios travel / doctor / bank / complaints | travel `travel`, doctor `health`; **bank & complaints missing** | `curriculum.js` | ⚠️ Partial |
| End-of-A2 Review + Speaking Test | No | — | ❌ Missing |

---

## 2. Schema & Code Gaps

### 2a. JSON

| Contract field | Exists? | Evidence |
|---|---|---|
| `id`, `title` (bilingual) | ⚠️ lessons have `id`, `title.ar-SA/en-US` | `assets/lessons.json` |
| `order`, `track`, `level`, `dialect` | ❌ | lesson fields across **all 144 lessons** = `id,title,rawLevel,icon,color,sentences` |
| `rule` (Arabic summary + details) | ❌ | no `rule`/`grammar` key; grammar only in web `curriculum*.js` (`unit.grammar.title/rules/examples`) |
| `examples` 3–4 with `es/ar/tag` | ❌ (sentences have `es/ar` but no `tag`) | sentence fields = `es, ar, imagePrompt, imageUrl, contentType, en` |
| `learner_trap` (wrong/correct/note_ar) | ❌ | 0 matches in `app/` and assets |
| `quick_tip_ar` | ❌ | 0 matches |
| `practice_sentence` (es/ar/focus_words) | ❌ | 0 matches |
| `review.key_points_ar` / `review.recall_items` | ❌ | 0 matches |
| `quiz` array (`mcq`, `trap_fix`, `speaking` + `min_score`) | ❌ | 0 lessons with `quiz`; native quiz screens take sentences, not quiz objects |
| Web curriculum | ⚠️ better but still no map: units have `title, level, objective, grammar{rules, examples[es,ar]}, lessons[{title, items[{es,ar}]}], dialogue`, plus `srs/path` progress; **no** `learner_trap/quick_tip/practice_sentence/review/quiz` | `web-app/src/data/curriculum*.js` |

**Lesson-level counts (native `assets/lessons.json`):**

| Bucket | Lessons | Sentences |
|---|---|---|
| Grammar Level 📘 | 2 | 40 |
| Primary Level 👶 | 21 | 808 |
| Intermediate Level 🚀 | 50 | 315 |
| Advanced Level 🎓 | 20 | 160 |
| Duo Spanish Vocab 🦉 | 30 | 706 |
| Short Stories 📚 | 20 | 120 |
| أهم الأفعال 🔴 | 1 | 200 |
| **Total** | **144** | **2,349** |

### 2b. Room / Native data layer

| Item | Status | Evidence |
|---|---|---|
| Map entity (`visual_maps`) | ❌ | `AppDatabase.kt` entities = `[Sentence, UserProgress, LearningRecord]`, version 8 |
| Progress entity (`mapId,isCompleted,lastScore,needsReview`) | ❌ | `Models.kt` has only `UserProgress` global (xp/streak/highestAccuracy/sessionCount/totalWordsLearned) and per-sentence `LearningRecord(sentenceId,date,accuracy,transcription)` + `Sentence.pronunciationScore/memorizationDifficulty` |
| DAO queries for maps / review queue | ❌ | `LessonDao.kt` (64 lines) has sentence/progress/record queries only; no `MapDao` |
| `needsReview` auto-flag at < 75 % | ❌ | no such field/query |
| "Retry Mistakes Only" | ❌ for maps | study modes: `AnkiState.testMode = "all" \| "difficult" \| "random"`; `wrongWords` is only a highlight set during a session |
| Repository / ViewModel | ⚠️ lesson-oriented | `Repository.kt`, `LessonViewModel.kt` (3.2k lines, sessions/accuracy/threshold), no map session, no quiz-item model |
| Compose UI for map (rule → examples → trap → tip → practice → review → quiz) | ❌ | screens present: `LearningScreen`, 8 `*QuizScreen`, `Beginner/Intermediate/AdvancedScreen`, etc. No map/review/trap screen |

### 2c. Magic Factory pipeline

| Item | Status | Evidence |
|---|---|---|
| Generator prompt | ❌ | no prompt template anywhere; `lesson_factory.html` "Magic Assistant" (`processMagic`, line 103) only splits the pasted text on `./?/!` and calls `autoMagicFill` per sentence |
| Validator | ❌ | `super_factory.py` writes `app/src/main/assets/lessons.json` (line 82) and `web-factory/src/lessons.json` (line 88) with no schema check |
| Schema / level / quiz / review generation | ❌ | output format is `{id,title,rawLevel,icon,color,sentences:[{es,ar,imagePrompt,imageUrl,contentType,en}]}` |
| "Magic Factory" naming | ⚠️ | the string does not exist in the repo; nearest artifacts are the two files above + `web-factory` editor |

### 2d. Level taxonomy

| Source | Values | Problem |
|---|---|---|
| Native `lessons.json` | `Grammar Level 📘`, `Primary Level 👶`, `Intermediate Level 🚀`, `Advanced Level 🎓`, `Duo Spanish Vocab 🦉`, `Short Stories 📚`, `أهم الأفعال 🔴` | No CEFR; not aligned to A1–C1 |
| Web curriculum | `A1.1` (3), `A1.2` (6), `A2.1` (10), `A2.2` (6) | Only A1–A2 |
| `docs/SYLLABUS.md` | Level column A1.1→A2.2 | Same as web |

---

## 3. Pronunciation & Quiz Wiring Check

**Question:** do `speaking` quiz items actually trigger audio recording and scoring?

**Answer: no — because no `speaking` quiz item exists anywhere, and nothing in the quiz flow reads `min_score`.**

What exists instead:

| Platform | What exists | How it works | Gap vs contract |
|---|---|---|---|
| Native (`app/`) | Listen-and-repeat flow inside `LearningScreen` | `AudioRecorder` → `SpeechToTextManager` (Android STT) + `WhisperApi` (`whisper-1`) → `SpeechAnalyzer.calculateAccuracy()` = Levenshtein similarity → `lastAccuracy` (0–100) → green ≥ 85, orange ≥ 60, pass ≥ 70; ring in `LearningScreen.kt:309–331` | Not a quiz item; score threshold is a global setting (`accuracy_threshold`, default **70f**, `LessonViewModel.kt:58`), **not** `min_score ≥ 80`; no per-question gating; no `trap_fix`; no map score |
| Native | 8 quiz screens: `MCQQuizScreen`, `FillBlankQuizScreen`, `HiddenAudioQuizScreen`, `MatchingQuizScreen`, `ReorderQuizScreen`, `ShortAnswerQuizScreen`, `ReverseShortAnswerQuizScreen`, `TrueFalseQuizScreen` | Sentence-based | `mcq` ✅, `trap_fix` ❌, `speaking` ❌ |
| Web (`web-app/`) | `PronounceButton` + `evaluatePronunciation()` | Groq Whisper (if key + budget) or local acoustic fallback → similarity score | Standalone practice button, not an exercise type, not graded, no `min_score` |
| Web | `TYPES` in `logic/lesson.js`: `mc_es_ar`, `mc_ar_es`, `listen_mc`, `order`, `typing`, `cloze`, `image_mc`, `match`, `ar_order` | 9 auto-graded types | No `trap_fix`, no `speaking` |

**Conclusion for the "Pronunciation engine" requirement:** the scoring engine exists (Levenshtein over transcript; web adds Groq/acoustic), but it is **not wired to any quiz item**, does not enforce `min_score ≥ 80`, and is not persisted as `lastScore` per map. `needsReview` (< 75 %) does not exist on either platform.

---

## 4. Action Plan (prioritized, exact)

> The contract cannot be met by "adding JSON": the app has no object to hold a map, no quiz-item model, and no per-map progress. Recommended order: **decide the canonical client → schema → data layer → quiz/speaking UI → content batches → factory guardrails**.

### P0 — Decide the canonical product (1 hour, blocking everything)

| Option | Meaning | Consequence |
|---|---|---|
| **A. Web app is canonical** (recommended — it is what ships as APK/EXE) | Implement the map contract in JS/React + localStorage (or move to IndexedDB), port existing 25 units to maps, keep Capacitor. Room/Kotlin items become parity requirements, not literal ones. | Fastest path to the spec's user-facing features; the "Room" wording becomes "local persistence". |
| **B. Native `app/` is canonical** | Port the web curriculum + 38 video lessons to native; rebuild the exercise set around maps; abandon the Capacitor app. | Weeks of work; two content models must be merged. |
| **C. Two products** | Keep both; duplicate content work. | Highest cost; drift is already visible (144 vs 50 lessons, different level names). |

### P0 — Close the schema gap (both tracks)

1. Add `docs/schemas/visual_map.schema.json` (JSON Schema, draft 2020-12) with the exact contract + **validation that rejects** missing fields.
2. Add `MapQuizItem`/`VisualMap`/`MapProgress` data classes + Room migration (native) or JS model + persistence (web).
3. Wire Magic Factory: run the validator in `super_factory.py` before writing `assets/lessons.json` and `web-factory/src/lessons.json`; reject the batch if any map fails.
4. Add the generator prompt (below) and require `quiz` to contain all 3 types; speaking `min_score` hard-coded ≥ 80 (validator blocks lower).

### P1 — Build the 3 quiz paths + review screen

- `trap_fix`: show `learner_trap.wrong` → learner fixes → compare against `correct` (normalised, accent-tolerant) → show `note_ar` + `explanation_ar`; score 0/100.
- `speaking`: reuse `AudioRecorder` + `SpeechToTextManager`/`WhisperApi` + `SpeechAnalyzer` (native) or `PronounceButton`/`evaluatePronunciation` (web); `score >= min_score (80)` to pass; persist score; show `explanation_ar`.
- `review`: render `key_points_ar` (≤3) and `recall_items` (3–5) as a completion screen before the quiz.
- `Retry Mistakes Only`: filter by `needsReview = 1` (native Room query) or the existing `buildReview(unit, missed, …)` (web) + "difficult" Anki mode already present.

### P2 — Content batches to the targets

| Batch | Level | Target maps | Suggested module split |
|---|---|---|---|
| B-A1 | A1 | 80–100 | pronunciation 10 · articles/gender 12 · pronouns+core verbs 16 · introductions/numbers/time 14 · prepositions/directions 12 · daily life 16 · End-of-A1 + speaking test 3 |
| B-A2 | A2 | 100–120 | indefinido vs imperfecto 18 · future 10 · reflexives 12 · comparatives/superlatives 10 · DO/IO pronouns 16 · scenarios 34 · End-of-A2 + speaking test 4 |
| B-B1 | B1 | 120–140 | subjuntivo intro 24 · past combos 18 · conditionals 1–2 16 · reported speech 12 · meaning-changing verbs 18 · work/study/idioms 24 · End + speaking test 4 |
| B-B2 | B2 | 100–120 | subjuntivo mastery 26 · condicional compuesto/si 18 · passive/causative 14 · connectors 14 · nuance + por/para 20 · End + speaking test 4 |
| B-C1 | C1 | 80–100 | stylistics 20 · dialects 16 · irony/diplomacy 16 · analytical writing & translation 20 · End + cumulative test 4 |

> A1/A2 already have 400 items / 50 lessons — they should be **re-cut** into maps (same content, contract fields added) before generating new maps, so the batch counts above are "new/re-cut".

### P3 — Fix level taxonomy

- Native: replace `rawLevel` with `level: "A1"|"A2"|"B1"|"B2"|"C1"` + `track`; write a migration map for the 7 old buckets (Grammar/Primary → A1, Intermediate → A2, Advanced → B2, etc.) **and** flag every old lesson as "untagged legacy" until reviewed.
- Web: add `track` + maps.

---

## 5. Exact next prompts and patches

### 5a. Generator prompt (paste into Magic Factory / any LLM) — one map

```
You are the Spanish A1→C1 curriculum generator for Repite Conmigo (Arabic-speaking adults).
Return ONLY valid JSON (no markdown, no comments) for ONE visual map that satisfies:
{
  "id": "a1_articles_01",
  "order": 1,
  "track": "grammar",
  "level": "A1",
  "dialect": "general",
  "title": { "es": "el / la + gender", "ar": "أدوات التعريف والجنس" },
  "rule": { "summary_ar": "…", "details_ar": "…" },
  "examples": [ { "es": "…", "ar": "…", "tag": "el" }, { "es": "…", "ar": "…", "tag": "la" }, { "es": "…", "ar": "…", "tag": "exception" } ],
  "learner_trap": { "wrong": "…", "correct": "…", "note_ar": "…" },
  "quick_tip_ar": "…",
  "practice_sentence": { "es": "…", "ar": "…", "focus_words": ["…", "…"] },
  "review": { "key_points_ar": ["…", "…"], "recall_items": ["…", "…", "…"] },
  "quiz": [
    { "type": "mcq", "question_ar": "…", "options": ["…","…","…"], "answer": "…", "explanation_ar": "…" },
    { "type": "trap_fix", "error": "…", "question_ar": "صحّح الجملة", "correct": "…", "explanation_ar": "…" },
    { "type": "speaking", "prompt_es": "…", "min_score": 80, "explanation_ar": "…" }
  ]
}
Rules: examples exactly 3–4; review.key_points_ar ≤ 3; review.recall_items 3–5; quiz must contain at least one
mcq, one trap_fix and one speaking; speaking.min_score must be ≥ 80; Spanish must be natural and level-appropriate;
Arabic must be Modern Standard Arabic without diacritics. Level: {{LEVEL}} · Track: {{TRACK}} · Dialect: {{DIALECT}}.
```

### 5b. Kotlin patch — Room entities (new file `app/src/main/java/com/repite/conmigo/data/MapModels.kt`)

```kotlin
package com.repite.conmigo.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "visual_maps")
data class VisualMap(
    @PrimaryKey val id: String,
    val order: Int,
    val track: String,
    val level: String,
    val dialect: String,
    val title: String,
    val ruleAr: String,
    val ruleDetailsAr: String,
    val examplesJson: String,          // [{es,ar,tag}]  (3–4)
    val learnerTrapJson: String,       // {wrong,correct,note_ar}
    val quickTipAr: String,
    val practiceSentenceJson: String,  // {es,ar,focus_words[]}
    val reviewJson: String,            // {key_points_ar[<=3], recall_items[3..5]}
    val quizJson: String               // [{type: mcq|trap_fix|speaking, ...}]
)

@Entity(tableName = "map_progress")
data class MapProgress(
    @PrimaryKey val mapId: String,
    val isCompleted: Boolean = false,
    val lastScore: Int = 0,
    val needsReview: Boolean = false,
    val updatedAt: Long = 0L
)
```

`AppDatabase.kt`: add `VisualMap::class, MapProgress::class` to `@Database(entities = [...], version = 9)` and `abstract fun mapDao(): MapDao`.

```kotlin
package com.repite.conmigo.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface MapDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMaps(maps: List<VisualMap>)

    @Query("SELECT * FROM visual_maps WHERE level = :level ORDER BY `order`")
    fun mapsByLevel(level: String): Flow<List<VisualMap>>

    @Query("SELECT * FROM visual_maps WHERE id = :id")
    suspend fun map(id: String): VisualMap?

    @Query("SELECT * FROM map_progress")
    fun allProgress(): Flow<List<MapProgress>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProgress(p: MapProgress)

    /** < 75 % auto-flags for review (spec) */
    @Query("""UPDATE map_progress
              SET isCompleted = 1, lastScore = :score, updatedAt = :now,
                  needsReview = CASE WHEN :score < 75 THEN 1 ELSE 0 END
              WHERE mapId = :mapId""")
    suspend fun recordScore(mapId: String, score: Int, now: Long)

    @Query("SELECT m.* FROM visual_maps m JOIN map_progress p ON p.mapId = m.id WHERE p.needsReview = 1 ORDER BY m.`order`")
    fun reviewOnly(): Flow<List<VisualMap>>
}
```

### 5c. Kotlin patch — quiz model (`data/MapQuiz.kt`)

```kotlin
@kotlinx.serialization.Serializable
data class MapQuizItem(
    val type: String = "",                 // "mcq" | "trap_fix" | "speaking"
    val question_ar: String = "",
    val options: List<String> = emptyList(),
    val answer: String = "",
    val explanation_ar: String = "",
    val error: String = "",                // trap_fix: the wrong sentence
    val correct: String = "",              // trap_fix: the corrected sentence
    val prompt_es: String = "",            // speaking
    val min_score: Int = 80                // speaking: must be >= 80
)
```

### 5d. Kotlin patch — speaking wiring (reuses the existing engine)

```kotlin
/* SpeakingQuizScreen: same capture path as LearningScreen, but graded by the item's min_score */
@Composable
fun SpeakingQuizScreen(
    item: MapQuizItem,
    score: Float,                 // lastAccuracy from SpeechAnalyzer.calculateAccuracy
    recording: Boolean,
    onRecord: () -> Unit,
    onPassed: (Int) -> Unit
) {
    val threshold = item.min_score.coerceAtLeast(80)
    val passed = score >= threshold
    // show prompt_es, MicPulse(recording), score ring, threshold, "أعد المحاولة" until passed
    // onRecord() -> viewModel.startRecording(currentSentence)   // existing AudioRecorder + STT
    // whenever score > 0: onPassed(score.toInt()) if passed else stay on the question
}
```

### 5e. Python validator (add to `super_factory.py` before every write)

```python
REQUIRED = ["id", "order", "track", "level", "dialect", "title", "rule", "examples",
            "learner_trap", "quick_tip_ar", "practice_sentence", "review", "quiz"]

def validate_map(m: dict) -> list[str]:
    errs = [f"missing {k}" for k in REQUIRED if k not in m]
    ex = m.get("examples") or []
    if not 3 <= len(ex) <= 4: errs.append("examples must be 3–4")
    rev = m.get("review") or {}
    if len(rev.get("key_points_ar") or []) > 3: errs.append("review.key_points_ar <= 3")
    if not 3 <= len(rev.get("recall_items") or []) <= 5: errs.append("review.recall_items 3–5")
    quiz = m.get("quiz") or []
    types = {q.get("type") for q in quiz}
    for t in ("mcq", "trap_fix", "speaking"):
        if t not in types: errs.append(f"quiz missing {t}")
    for q in quiz:
        if q.get("type") == "speaking" and int(q.get("min_score", 0)) < 80:
            errs.append("speaking.min_score >= 80")
    return errs
```

Call `if errs: raise ValueError(...)` in the `/save`/write handler before `json.dump(...)` to `app/src/main/assets/lessons.json` and `web-factory/src/lessons.json` (lines 82/88).

### 5f. Sample compliant map JSON (A1, articles) — use as the first fixture/test

```json
{
  "id": "a1_articles_01", "order": 1, "track": "grammar", "level": "A1", "dialect": "general",
  "title": { "es": "el / la: gender and articles", "ar": "أدوات التعريف والجنس" },
  "rule": { "summary_ar": "الأسماء في الإسبانية مذكّرة أو مؤنّثة، والـ el/la يطابقان الاسم.", "details_ar": "معظم الأسماء المنتهية بـ -o مذكّرة (el libro) وبـ -a مؤنّثة (la casa)، لكن توجد استثناءات (el día، la mano، el agua)." },
  "examples": [
    { "es": "el libro", "ar": "الكتاب", "tag": "el" },
    { "es": "la casa", "ar": "البيت", "tag": "la" },
    { "es": "el día", "ar": "اليوم", "tag": "exception" }
  ],
  "learner_trap": { "wrong": "la libro", "correct": "el libro", "note_ar": "libro مذكّر رغم أن بعض المتعلّمين يظنونه مؤنثًا." },
  "quick_tip_ar": "انظر إلى نهاية الاسم: -o ← غالبًا el، -a ← غالبًا la، ثم احفظ الاستثناءات.",
  "practice_sentence": { "es": "El libro está en la mesa.", "ar": "الكتاب على الطاولة.", "focus_words": ["el", "la"] },
  "review": { "key_points_ar": ["الأسماء لها جنس", "el للاسم المذكّر وla للمؤنّث", "احفظ الاستثناءات"], "recall_items": ["el libro", "la casa", "el día", "la mano"] },
  "quiz": [
    { "type": "mcq", "question_ar": "أي أداة تناسب «libro»؟", "options": ["el", "la", "los"], "answer": "el", "explanation_ar": "libro اسم مذكّر مفرد." },
    { "type": "trap_fix", "error": "la libro", "question_ar": "صحّح الجملة", "correct": "el libro", "explanation_ar": "الجنس يحدّد الأداة." },
    { "type": "speaking", "prompt_es": "El libro está en la mesa.", "min_score": 80, "explanation_ar": "انطق الجملة بوضوح." }
  ]
}
```

---

## 6. Verification plan (acceptance criteria)

1. `python -m jsonschema docs/schemas/visual_map.schema.json assets/visual_maps.json` → 0 errors on every map.
2. Unit tests: `recordScore("a1_articles_01", 60, now)` ⇒ `needsReview == true`; `75` ⇒ `false`; `reviewOnly()` returns exactly the <75 maps.
3. Instrumented UI test: `trap_fix` wrong answer → score 0 and retry stays on the item; correct → advances; `speaking` score 79 → blocked, 80 → passes; `Retry Mistakes Only` starts a session over only the flagged maps.
4. Count assertions: A1 ≥ 80, A2 ≥ 100, B1 ≥ 120, B2 ≥ 100, C1 ≥ 80 maps, each carrying the 3 quiz types.
5. Factory: a map missing `learner_trap` or with only 2 quiz types fails the save with a clear error.

---

### Appendix — quick evidence index

- `app/src/main/assets/lessons.json`: 144 lessons / 2,349 sentences; buckets `Grammar Level 📘 2, Primary Level 👶 21, Intermediate Level 🚀 50, Advanced Level 🎓 20, Duo Spanish Vocab 🦉 30, Short Stories 📚 20, أهم الأفعال 🔴 1`; lesson keys `id,title,rawLevel,icon,color,sentences`; sentence keys `es,ar,imagePrompt,imageUrl,contentType,en`.
- `app/src/main/java/com/repite/conmigo/data/AppDatabase.kt`: Room v8, entities `Sentence, UserProgress, LearningRecord`.
- `app/src/main/java/com/repite/conmigo/data/LessonDao.kt`: no map queries.
- `app/src/main/java/com/repite/conmigo/data/Models.kt`: no map/quiz/progress fields.
- `web-app/src/data/curriculum*.js`: 25 units; levels A1.1×3, A1.2×6, A2.1×10, A2.2×6; `grammar{rules,examples}`; no map contract.
- `web-app/src/logic/lesson.js`: `TYPES` = 9 exercise types (no `trap_fix`, no `speaking`).
- `lesson_factory.html:103` `processMagic()`; `super_factory.py` writes `app/src/main/assets/lessons.json:82` and `web-factory/src/lessons.json:88`; no validator.
