# Repite Conmigo — Post-Release Educational Review
**Roles applied:** CEFR curriculum designer · Spanish instructor · learning scientist · retention specialist · product architect
**Scope:** education + retention only. No architecture changes proposed.
**Verdict up front:** the *engine* is sound; the *sequence* is the weakest part, and the checkpoint economy is inflated. Three sequencing errors, one redundant gate, one dead feature (saved lesson progress is never resumed), and a missing placement test are the real problems.

---

## TASK 1 — Curriculum audit

### 1.1 What is wrong today

| # | Problem | Why it matters |
|---|---|---|
| A | **Articles & gender come after three noun-heavy units** (family, food, places). Learners memorise `casa/perro/pan` without ever learning `el/la/un/una`. | Nouns are learned as vocabulary tokens, not as grammatical objects. Retro-fitting articles later is re-teaching. |
| B | **Adjectives & colors precede articles.** Adjective agreement (`casa blanca`) cannot be understood before gender exists. | The rule is presented before its prerequisite. |
| C | **Politeness is unit 9 (A1.2) but is survival language.** `perdón`, `¿puede repetir?`, `no entiendo` are week-1 needs for any traveller. | Delaying the phrases that prevent a breakdown in conversation is a sequencing mistake. |
| D | **No conjugation unit.** "أفعال أساسية" is a list of eight infinitives (`ser, estar, tener…`) with no conjugation. Present-tense forms appear only in the read-only grammar sheet, while units 12–14 (routine, past, plans) expect the learner to *produce* conjugated verbs. | This is the single largest pedagogical hole: production is requested before it is taught. |
| E | **`estar` vs `ser` is introduced as a vocabulary pair, not a contrast.** | Arabic speakers map both to «يكون»; without an explicit contrast unit the distinction never forms. |
| F | **`gustar` appears only as a grammar note inside hobbies** (A2.2). | `me gusta/me gustan` is the most-used structure in beginner conversation after `ser`. |
| G | **Travel sits at A2.2 while home/weather sit at A2.1.** | Practical urgency is inverted: a learner needs "a ticket to Madrid" before "the lamp is in the bedroom". |
| H | **Animals (A2.2) is low utility for adults.** | It occupies a unit slot that conjugation/comparatives need. |
| I | Numbers lesson 2 jumps 9 → 100 and omits 11–19 irregularities (`once, doce, trece, catorce, quince`). | The teens are the hardest part of the number system and are skipped. |

### 1.2 Proposed sequence (25 units, same content pool, reordered + 3 replacements)

**A1.1 — survival + the machinery of the noun**
1. التحيات والتعريف (+dialogue)
2. المجاملات والتعامل *(moved from 9)*
3. الأرقام 1–20 *(trimmed: 100 moves to A1.2)*
4. أدوات التعريف والجنس *(moved from 7; now before any noun unit)*
5. العائلة *(now taught with articles)*
6. الضمائر + ser/estar *(explicit contrast: identity vs state/place)*

**A1.2 — describing and acting**
7. الصفات والألوان *(agreement now has a prerequisite)*
8. الطعام والشراب
9. الأماكن والمدينة
10. السؤال والاستفهام *(moved from 15; needed to ask anything)*
11. **المضارع -ar** *(new unit — replaces nothing; uses existing verbs)*
12. **المضارع -er/-ir** *(new)*
13. الوقت والتواريخ *(absorbs 11–19 + dates)*
14. السفر والمواصلات (+dialogue) *(moved from A2.2)*
15. في المقهى والمطعم (+dialogue) *(moved from A2.2)*

**A2.1 — daily life and the past**
16. الملابس والتسوق (+dialogue)
17. الروتين اليومي (reflexives)
18. الصحة والجسم (+dialogue)
19. العمل والمهن (+dialogue)
20. الماضي البسيط
21. المستقبل والخطط
22. **المقارنة (más/menos/tan)** *(new — replaces animals)*
23. **gustar والأفعال الشبيهة** *(new — replaces animals)*

**A2.2 — independence**
24. الهوايات والرياضة
25. الاتجاهات والطريق (+dialogue)

**Dropped:** الحيوانات (keep the 2 lessons as an *optional* "محتوى إضافي" deck, not a gated unit).
**Kept but moved:** المنزل والغرف, الطقس والفصول → A2.2 extras (optional), because they are describable, not operational.

**Justification in one line:** the new order teaches *how Spanish nouns and verbs work* (articles → pronouns → conjugation) before asking for production, and moves survival language to the first week.

### 1.3 CEFR level corrections

| Unit | Current | Correct | Reason |
|---|---|---|---|
| المجاملات | A1.2 | **A1.1** | survival register, high frequency |
| أدوات التعريف | A1.2 | **A1.1** | prerequisite for all nouns |
| الضمائر | A1.2 | **A1.1** | prerequisite for conjugation |
| الوقت | A2.1 | **A1.2** | `¿qué hora es?` is A1 |
| المنزل / الطقس | A2.1 | **A2.2 optional** | descriptive, not operational |
| السفر | A2.2 | **A1.2** | transactional survival |
| المقارنة | — | **A2.1** | required for opinions |

---

## TASK 2 — Checkpoint review

**Current:** a cumulative 12-exercise checkpoint after *every* unit (25 checkpoints ≈ 300 extra exercises on top of 25 unit tests ≈ 300 more).

### Critique
- **Cognitive load:** the learner faces a test after every 2 lessons. At ~8 items per lesson, that is a test every 16 new items — assessment density is 1:16, roughly double what spaced practice suggests for beginners.
- **Motivation:** two consecutive gates (unit test then checkpoint) before the next unit is a "gate after gate" pattern; it converts a reward moment into an obstacle. This is the classic place where D3–D7 churn appears.
- **Retention:** the *idea* is right (cumulative recall), but the frequency is wrong. Spacing research favours reviews at expanding intervals: 1 unit, then 3, then 6.
- **Redundancy:** the unit test and the checkpoint draw from the same generator and the same pool; a learner who just scored 90% on the unit test is re-tested 2 minutes later on nearly the same material.

### Recommendation (exact)
```
Checkpoint after units: 3, 6, 9, 12, 15, 18, 21, 24   → 8 checkpoints
Size: 15 exercises (not 12), drawn from ALL units so far
Pass: 70%; unlimited free retries; best score kept
Unlock rule: the checkpoint gates the unit AFTER it (unit 4 needs checkpoint@3),
             not the immediately next unit
Badge: the checkpoint node shows "مراجعة شاملة" and the units it covers
```
**Why:** 8 instead of 25 cuts assessment volume by 68% while keeping cumulative review every ~3 units (≈ 24 new items between reviews, which matches a 2–4 day interval at normal pace). It also removes the double-gate inside a single day.

---

## TASK 3 — Lesson length

**Current:** fixed 8 items → 10 exercises, every unit, every level.

| Learner | Current fit | Verdict |
|---|---|---|
| Absolute beginner, week 1 | 8 new items + 10 exercises + intro + learn = **5–7 min**, not 3–5 | **too long**; abandonment risk on the first sessions |
| Intermediate (box ≥ 3 everywhere) | 10 exercises, mostly typing | **too short** for meaningful production practice |
| Mobile (one-handed, commuting) | fine, but no "quick session" path | acceptable |

### Recommendation (exact scaling)
```
lessonSize(unitIndex, learnerAvgBox):
  first 5 lessons of the course      → 6 items →  8 exercises   (≈2.5 min)
  default (until 60% of cards box≥3) → 8 items → 10 exercises   (≈4 min)
  advanced (60%+ box≥3)              → 8 items → 12 exercises   (≈6 min, +2 production)
```
Keep it **deterministic** (a function of unit index + SRS state, not of the clock), so retries stay stable. Do **not** exceed 12 exercises — completion rate matters more than volume.

---

## TASK 4 — Exercise mix review

### Current (by SRS box)
```
box ≤ 1 : 60% MC(es→ar) · 40% listening
box = 2 : 25% listening · 35% MC(es→ar) · 25% MC(ar→es) · 15% typing
box ≥ 3 : 22% listening · 33% typing · 25% MC(ar→es) · 20% MC(es→ar)
phrases : 55% order · 25% MC(ar→es) · 20% typing
```

### Critique by phase
| Phase | Problem |
|---|---|
| **Week 1** | Typing is nearly absent (correct) but **listening is under-used** — the sound-form link is the strongest memory hook for a new script. MC dominates. |
| **Week 2** | Typing appears at 15%, but the learner has no *dictation* task and no **listen-and-produce**; recognition still dominates. |
| **Month 1** | Production caps at ~33% typing even when the learner is ready for more. Dialogue is a one-off, never revisited. `order` is only used for phrases — it is excellent for word order in questions and should appear more. |

**Overused:** multiple choice (both directions). It is the cheapest to generate and the weakest for encoding.
**Underused:** listening (−), sentence ordering for questions (+), typing for phrases.

### Recommendation (exact)
```
Week 1 (first 8 lessons):  40% MC · 40% listening · 20% order
Week 2 (lessons 9–20):     30% MC · 30% listening · 20% order · 20% typing
Month 1 (box≥3):           20% MC · 25% listening · 20% order · 35% typing
Phrases anywhere:          40% order · 30% typing · 30% MC(ar→es)
```
Add **one** new type in the next sprint: `listen_type` (hear a sentence, type it) — it merges listening + production and is the highest-value missing drill.

---

## TASK 5 — Dialogue system

| Option | Learning impact | Retention impact | Cost |
|---|---|---|---|
| **C. Fill-in-the-blank turn** | High — produces the function words and verb forms that carry meaning | Medium | **0.5 day** (reuse `gap`/typing grader) |
| **B. Conversation ordering** | Medium — comprehension of turn-taking, no production | High (feels like a game) | 0.5 day |
| **A. Voice reply (Whisper)** | **Highest** — real production, and the mic is already integrated | Highest (novelty + real skill) | 1.5 days + permission/UX risk |

**Recommendation:** ship **C** first (best impact per hour), then **A** (your differentiator), and treat **B** as polish.

Concrete first implementation: in each dialogue, hide 2 of the B lines and show them as a text input with the first letter(s) as a hint (`M_ llamo Ahmed. ¿Y tú?`) → typed, similarity-graded, then revealed and played. No new content; same 6 dialogues.

---

## TASK 6 — Placement test (existing content only)

### Design
- **15 items**, 5 per band, drawn deterministically from unit items already shipped.
- Bands: **B1 = units 1–6 (A1.1)**, **B2 = 7–15 (A1.2)**, **B3 = 16–25 (A2.1/2)**.
- Item types fixed per band: B1 = `mc_es_ar`, B2 = `mc_ar_es`, B3 = `listen_mc` + `order`.
- **Adaptive stop:** start at B1. If ≥4/5 correct → go to B2. If B2 ≥4/5 → B3. If a band scores ≤2/5 → **stop**; place at that band.
- **Confidence rule:** if the final band score is exactly 3/5, place **one band lower** (conservative). Report confidence: 5/5 = high, 4/5 = medium, 3/5 = low.
- **Routing:**
```
B1 fail → unit 1        B1 pass, B2 fail → unit 7
B2 pass, B3 fail → unit 16     B3 pass → unit 22 (+ optional "test out" of A2.1)
```
- **Seeding (critical):** on completion, mark the covered units' lessons as `done` with `bestAcc = 80`, and seed SRS for their items as `box 3, due = today + 3`. The learner starts with a real review queue instead of an empty one, and the path does not re-teach known material.
- **Cost:** ~4 hours including the seeding and the result screen.

---

## TASK 7 — Missing topics (top 5, ranked for Arabic speakers)

| # | Topic | Why it matters for an Arabic speaker |
|---|---|---|
| 1 | **Present-tense conjugation (-ar/-er/-ir)** | Arabic conjugates by person too, but Spanish endings must become automatic; without a unit the learner cannot form a sentence they haven't memorised. **Highest gap.** |
| 2 | **`gustar` and similar verbs** (`me gusta / me gustan / me duele`) | Arabic says «أحب القهوة» (I love coffee); Spanish makes the coffee the subject. The reversed structure is the #1 persistent error. |
| 3 | **`ser` vs `estar`** | Both map to «يكون»; Arabic uses context (دائم/مؤقت) not two verbs. Needs explicit contrast, not a vocabulary pair. |
| 4 | **Comparatives & superlatives** (`más… que`, `menos`, `tan… como`) | Required for opinions and shopping; completely absent. |
| 5 | **Numbers 11–19, dates, and telling the time** (`a las tres y media`) | Booking, appointments, prices; the teens are irregular and currently skipped. |

Honourable mention: **possessives** beyond `mi/mis` (`tu/tus`, `su/sus`) and **object pronouns** (`lo/la/le`) — both absent.

---

## TASK 8 — Grammar review

**Verdict: the current grammar sheet will be ignored.** Evidence: it is optional, it has no assessment, and it is the only place in the loop with no interaction. In a Duolingo-style product, an unassessed explanation is decoration.

### Minimal drill design (reuses the pipeline, no new UI concept)
Add one exercise type: **`gap`** — a single sentence with one gap and a hint in brackets, graded by the same similarity function as `typing`.

```
Prompt:  Yo ___ español.        hint: (hablar)
Answer:  hablo
Grading: similarity ≥ 85 → EASY ; 70–84 → HARD ; else AGAIN
```
- 3 `gap` items per grammar point, placed as **exercise 3, 6, 9** of the first lesson of the relevant unit.
- Authoring: 25 grammar points × 3 sentences = **75 items** (≈ 2 hours of content work).
- They feed the same SRS because the key is the verb form (`hablo`), so a wrong conjugation resurfaces on its own.
- The grammar sheet gets one button: **«تدرّب على القاعدة»** → opens a 3-item drill. That single button converts the sheet from decoration into a loop.

---

## TASK 9 — Retention analysis

### D1 (return tomorrow)
| Risk | Severity | Fix |
|---|---|---|
| First session is long (intro + learn + 10 exercises ≈ 6 min) | **High** | 6-item first lessons (Task 3); add "جلسة سريعة 3 دقائق" that skips the learn step |
| **Saved lesson progress is never resumed** — `repite_path_v1.inProgress` is written but nothing reads it. Closing mid-lesson silently loses the session. | **Critical** | Home CTA becomes «أكمل الدرس (3/10)» when `inProgress` exists; one tap back into the exact exercise |
| No end-of-session reason to return | Medium | Result screen: "غدًا: الدرس 2 · 4 دقائق" + optional reminder |

### D7 (weekly habit)
| Risk | Severity | Fix |
|---|---|---|
| **Content is exhausted in ~2 weeks** (400 items, 25 units) and units 1–3 are very easy | **High** | Expansion plan (Task 10) + surface stories/listening inside the path as optional side-quests after lesson 2 |
| Checkpoint after every unit = gate fatigue | **High** | Every 3 units (Task 2) |
| Streak is unforgiving; one missed day erases the number | High | 1 freeze token/week, earned by 3/3 quests (already designed, not shipped) |
| Unit test blocks new content on first failure | Medium | Allow "continue anyway" after one retry; keep the gate only for the checkpoint |

### D30 (monthly)
| Risk | Severity | Fix |
|---|---|---|
| Plateau: A2 ends, nothing to aim at | **High** | Next-level teaser (B1 preview unit) + weekly report card with trend |
| No visible mastery signal beyond a percentage | Medium | Stars on the unit card + "كلمات أتقنتها" counter |
| Repetition fatigue: same 8 items, same types | Medium | Type progression (Task 4) + new `listen_type` |

**Rank:** D7 (content exhaustion + gate fatigue) > D1 (no resume) > D30 (plateau).

---

## TASK 10 — Expansion strategy

**Is 400 enough?** A learner doing 2 lessons/day (16 items) finishes in **25 days**; at the average pace (1 lesson/day) in **50 days**. For a product that wants D30+, that is the minimum, not a surplus.

**Next +400 split (recommended):**

| Type | Items | % | Why |
|---|---|---|---|
| Words & phrases | 180 | 45% | base coverage for the 5 missing topics |
| Full sentences | 120 | 30% | `order`/`typing` practice + story seeds |
| Dialogues | 40 turns | 10% | 5 new dialogues (doctor, hotel, bank, phone, directions-plus) |
| Listening scripts | 40 | 10% | same sentences tagged `audio: true` → future `listen_type` |
| Grammar drills | 20 | 5% | ~7 new grammar points × 3 gaps |

**Where to spend it first:** conjugation (-ar/-er/-ir × 3 lessons), `gustar`, `ser/estar`, comparatives, numbers/dates. That is ~5 units ≈ 160 items; the rest goes to a B1 teaser unit (2 lessons) and sentence banks for existing units.

---

## TASK 11 — User confusion audit

| # | Where | Confusion | Simplification |
|---|---|---|---|
| 1 | Home | The objective is shown on the home card **and again** on the intro screen | Keep it on the intro only; home shows title + count + minutes |
| 2 | Home → Lesson | The button says «ابدأ» even when a lesson is half-finished | Resume state: «أكمل الدرس (3/10)» |
| 3 | Learn step | 8 cards must be tapped through before any practice; no "skip all" memory | Add "اختبرني فورًا" on the first card (skips to exercises) |
| 4 | Exercises | A wrong answer waits 1.05 s with no explanation of *why* | Show the rule chip when the item belongs to a grammar drill |
| 5 | Unit test button | Tapping while locked fires an error toast | Disable it visually (grey + lock) instead of toasting an error |
| 6 | Checkpoint shield | Purple icon with no label; the learner does not know what it is | Label under the node: «مراجعة شاملة» + units covered |
| 7 | Result screen | Stars are shown but never used again | Show them on the unit card (`★★☆`) or remove them |
| 8 | «إنهاء مؤقت» | Leaves the lesson with no trace | Already saved in `inProgress`; **just surface it** |
| 9 | Quests | Collapsed row shows `0/3` without context | One-line preview: «درس واحد · 20 تمرينًا · 5 كلمات» |

---

## TASK 12 — 72-hour impact plan

| Rank | Change | Effort | Risk | Impact | Class |
|---|---|---|---|---|---|
| 1 | **Resume lesson from home** (read `inProgress`, restore cursor, CTA «أكمل») | 2 h | Low | **Very high** — recovers every abandoned session; directly lifts completion and D1 | **Must** |
| 2 | **Checkpoint every 3 units** (8 instead of 25) | 2 h | Low | High — removes gate fatigue, keeps cumulative review | **Must** |
| 3 | **Placement test** (15 items + unit SRS seeding) | 4 h | Medium | High — stops advanced learners from churning on unit 1 | **Must** |
| 4 | **Streak freeze** (1 token/week, earned by 3/3 quests) | 1 h | Low | High — prevents the "lost streak → quit" moment | **Must** |
| 5 | **First-5-lessons are 6 items/8 exercises** | 2 h | Low | Medium-high — shorter first sessions, better D1 | Should |
| 6 | **`gap` grammar drills** (type + 75 items + "تدرّب" button) | 6 h | Medium | High for learning quality (fixes the biggest gap) | Should |
| 7 | **Dialogue fill-in** (C) | 4 h | Medium | Medium-high | Should |
| 8 | Disable-locked-button + node labels + stars on unit card | 2 h | Low | Medium (confusion) | Nice |
| 9 | `listen_type` exercise | 6 h | Medium | High, but only after content exists | Nice |
| 10 | Voice dialogue (A) | 12 h | High (permissions) | Highest long-term | Nice (next sprint) |

**If only 3 days:** items 1–4 (Must) = 9 hours of engineering, leaving room for QA and an APK build. That set alone addresses the largest D1 and D7 leaks without touching the architecture or adding content.

**What I would remove / stop spending on:** the per-unit checkpoint, the animals unit as a gated unit, and the read-only grammar sheet without a drill entry point.

---

## One-paragraph executive summary

The engine (SRS + deterministic generator + guided path + XP/quests) is good and should not be rebuilt. The educational weaknesses are sequencing (articles, pronouns and conjugation arrive after the units that need them), a missing placement test, an over-dense checkpoint economy, and an unassessed grammar sheet. The largest retention bug is not pedagogical at all: **the app saves mid-lesson progress and never resumes it.** Fix resume, thin the checkpoints to every third unit, add a placement test, and grant a weekly streak freeze — that is 9 engineering hours and it addresses more churn than any new feature. Then add conjugation and `gustar` units with `gap` drills, and rebalance the exercise mix toward listening and production.
