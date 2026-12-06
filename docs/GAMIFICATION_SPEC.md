# Repite Conmigo — Gamification & Learning-Loop Specification
**Role:** Principal Product Architect · **Horizon:** 14 days, one developer
**Goal:** D1/D7 retention, lesson completion, daily active learning — not vanity metrics.

---

## 0. The one-sentence diagnosis

Repite Conmigo is a **toolbox**, not a **course**: every screen says "here is everything you own", and none says "do this now". The missing thing is not rewards — it is a **finite, ordered, closed loop** (open app → one obvious next step → 5 minutes → measurable result → reason to come back).

Rewards are the *cheapest* part of that loop and the *least* important. Sequence accordingly.

---

## TASK 1 — Critique of the current plan

| Item | Verdict | Why |
|---|---|---|
| **A. Learning Path** | 🟢 Correct, but the stated version is vague | "Units → lessons → test" is right. The risk is **authoring**: a hand-built curriculum is 2–3 weeks alone. Must be *derived* from decks + SRS, never authored. |
| **B. Lesson Generator** | 🟢 The real engine | Without deterministic composition, "path" is just a menu. This is where the retention lives. |
| **C. Exercise Variety** | 🟡 Right, but order matters | Building 6 types first is classic over-engineering. Two types (MC + listening MC) cover 80% of the value; word-order and typing are next; matching is the weakest per hour. |
| **D. XP System** | 🟢 Cheap, high perceived value | But it **duplicates** the existing "reviews" goal. Two counters = user confusion. XP must be a *derived display* of the same activity, not a second economy. |
| **E. Levels** | 🟡 Nice, low impact | Levels matter after week 2. For D1/D7 they are noise. Ship a simple curve, do not tune it. |
| **F. Daily Quests** | 🟢 Strong | The single best D1 lever after the path: they give a *reason to open today* beyond "streak guilt". |
| **G. Streaks** | 🟠 Already there; risky as-is | Current streak is unforgiving (one missed day = zero). Ship **1 freeze token/week** or learners quit at the first miss. |
| **H. Rewards/badges/mascot** | 🔴 Defer | Pure polish. Badges are retention for week 3+; mascot is a distraction for a 14-day sprint. |

### Explicit mistakes to avoid

1. **Do not build a second activity economy.** XP must be `exercises × weight`, not a parallel goal.
2. **Do not ship hearts.** (See Task 7.) Hearts are a monetization artifact, not a learning one; in a free app they produce churn, not revenue.
3. **Do not author a curriculum.** Every unit must be computed from existing decks and SRS state.
4. **Do not put the path on a new route the user must discover** — it becomes the *home* screen or it will not be used.
5. **Do not build types 4–6 before types 1–2 are shipping in lessons.** Variety without a loop is a museum.
6. **Do not add a leaderboard.** No backend, no comparison population, and it invites dark patterns.

### Hidden complexity (the parts nobody estimates)

| Hidden cost | Reality |
|---|---|
| Lesson resume after interruption | Users close apps mid-lesson. Need `lessonInProgress` persisted, or completion rate dies. |
| Determinism | A lesson must generate the same on retry, or "retry" feels like a new lesson and progress is unmeasurable. Needs a seeded RNG per `unitId:lessonIndex`. |
| Path ↔ SRS coherence | A lesson can be "complete" while its cards are still box 1. **Unlock by lesson completion, mastery by SRS** — never mix them. |
| Offline generation | Card pools come from `localStorage` decks; no network allowed in the generator. Any async translation inside a lesson is a bug. |
| Exercise duplication | With 8–10 cards per lesson, repeats are mathematically forced. Must be *different type on a different position*, never adjacent. |

---

## TASK 2 — Learning path design

### 2.1 Objects

```
Unit     = one deck (or a merge of small decks), 10–60 cards
Lesson   = 8 distinct cards → 10 exercises        (~4–6 min)
Checkpoint = appears after lessons 2 and 4 of a unit, 6 exercises, 100% of them due/weak cards
Unit Test  = 12 exercises sampling the whole unit; pass ≥ 70%
```

### 2.2 Unit construction (deterministic, no authoring)

```js
buildPath(decks, srs) {
  // 1. candidates: decks with >= 8 usable cards
  let pool = decks.filter(d => usableCards(d).length >= 8)

  // 2. merge tiny decks into "mixed" units (max 3 decks or 24 cards)
  pool = mergeSmall(pool, { minCards: 8, maxPerUnit: 3 })

  // 3. order: easiest first — average SRS box desc, then card count asc, then id
  pool.sort((a,b) => avgBox(b) - avgBox(a) || a.cards - b.cards || a.id.localeCompare(b.id))

  return pool.map((deck, i) => ({
    id: `unit_${deck.id}`,
    deckIds: deck.ids,
    index: i,
    lessons: buildLessons(deck),   // see 2.3
    test: { index: 'test', size: 12 }
  }))
}
```

### 2.3 Lesson counts per unit

```js
lessonCount = clamp(ceil(cards / 8), 2, 6)
// 8 cards → 2 lessons; 24 → 3; 48 → 6; 60+ → 6 (rest go to the unit test pool)
// Last lesson is always a "review lesson": 100% due/weak cards, 0 new.
```

### 2.4 Unlock rules (exact)

| Element | Unlocked when | Rationale |
|---|---|---|
| Unit 1 | always | instant start |
| Lesson 1 of unit N | previous unit's **test passed** | one gate per unit only |
| Lesson k (2..n) | lesson k−1 completed with **accuracy ≥ 60%** | forgiving enough to avoid walls |
| Checkpoint | lessons 2 and 4 completed | spaced self-tests |
| Unit Test | all lessons completed | proof before next unit |
| **Skip test** | available from the Unit card | returning learners who already know the unit (SRS avg box ≥ 3.5 auto-suggests it) |

Retry policy: a failed lesson can be retried **immediately and unlimited** — no timer, no energy, no hearts. Failure costs time, never access.

### 2.5 Persistence (additive, new key)

```jsonc
// localStorage["repite_path_v1"]
{
  "v": 1,
  "order": ["unit_custom_...","unit_deck_3"],
  "units": {
    "unit_custom_...": {
      "lessons": {
        "1": { "done": true,  "stars": 3, "acc": 100, "at": "2026-12-06" },
        "2": { "done": true,  "stars": 2, "acc": 80,  "at": "2026-12-07" },
        "3": { "done": false, "stars": 0, "acc": 0,   "at": null }
      },
      "test": { "passed": false, "best": 62 }
    }
  },
  "inProgress": { "unitId": "...", "lesson": 3, "exercises": [], "cursor": 2, "seed": 913 },
  "freeze": { "tokens": 1, "lastUsed": null }
}
```

Nothing existing is touched. If the key disappears, the path regenerates and only progress is lost — decks, SRS and stats survive.

---

## TASK 3 — Lesson generator

### 3.1 Pools (all from SRS + deck, no network)

```js
newCards    = cards with no SRS record
dueCards    = srs.due <= today           (sorted: due asc, box asc)
weakCards   = box <= 2  OR  ok/(ok+bad) < 0.6   (sorted: errorRate desc then n desc)
strongCards = box >= 3                            (fill, random by seed)

// previous exposure in the last 7 days is deprioritised for `new` and `strong`
```

### 3.2 Exact composition for 10 exercises

| Lesson type | new | due | weak | reinforce | Total cards used |
|---|---|---|---|---|---|
| Standard (lessons 1..n−1) | 3 | 4 | 3 | 2 of them repeat | 8 distinct → 10 |
| Review lesson (last) | 0 | 5 | 5 | 2 repeats | 8 distinct → 10 |
| Checkpoint (6 ex.) | 0 | 3 | 3 | 0 | 6 |
| Unit test (12 ex.) | 0 | 6 | 6 | 0 | 12, sampled across unit |

Fallbacks (must be explicit or the generator breaks on small decks):
```
if new < 3  → give the deficit to due
if due < 4  → give to weak
if weak < 3 → give to due, then strong
if distinct < 6 → pull from strong; if still < 6, lesson size = distinct*1.25 rounded
```

### 3.3 Ordering rules

1. Positions 1–2: **due/weak** (warm-up, no new material in the first 30 seconds).
2. Positions 3–7: interleave new and review — never two new cards adjacent.
3. Positions 8–10: reinforcement of the **two weakest** cards seen this lesson, with a **different exercise type**.
4. A card failed (quality 0/1) is **re-inserted 4 positions later** (or appended if within last 3), once.
5. No card appears twice within 2 positions. No card appears more than twice.
6. Deterministic: `seed = hash(unitId + ':' + lessonIndex)`.

### 3.4 Pseudocode

```js
function buildLesson(unit, lessonIndex, srs, opts = {}) {
  const seed = hash(`${unit.id}:${lessonIndex}`)
  const rng  = mulberry32(seed)
  const cards = usableCards(unit)                 // {es, ar, deckId}

  const isReview = lessonIndex === unit.lessons.length
  const spec = isReview ? { new:0, due:5, weak:5 } : { new:3, due:4, weak:3 }

  const buckets = {
    new: shuffle(filter(cards, noRecord), rng),
    due: sortBy(filter(cards, c => srs[c.key]?.due <= today), ['due','box'], rng),
    weak: sortBy(filter(cards, isWeak), ['errorRate','n'], rng),
    strong: shuffle(filter(cards, c => srs[c.key]?.box >= 3), rng),
  }

  const picked = []
  const take = (bucket, n) => {
    while (n > 0 && buckets[bucket].length) {
      const c = buckets[bucket].shift()
      if (!picked.some(p => p.key === c.key)) { picked.push(c); n-- }
    }
    return n
  }

  let need = spec.new;  need = take('new', need);  take('due', need)
  need = spec.due;      need = take('due', need);  take('weak', need)
  need = spec.weak;     need = take('weak', need); take('due', need); take('strong', need)
  while (picked.length < 8) take('strong', 1)

  // 8 distinct → 10 exercises: two reinforcement slots, different type, weakest first
  const weakestTwo = [...picked].sort((a,b) => errorRate(b) - errorRate(a)).slice(0, 2)
  const exercises = []

  picked.forEach((card, i) => {
    exercises.push({ card, type: pickType(card, srs, rng, i) })
  })

  // insert reinforcement at fixed positions so the pattern is stable
  insertAt(exercises, 7, { card: weakestTwo[0], type: differentType(exercises, weakestTwo[0]) })
  insertAt(exercises, 9, { card: weakestTwo[1], type: differentType(exercises, weakestTwo[1]) })

  assert noAdjacentDuplicates(exercises)
  assert maxTwoPerCard(exercises)
  return { seed, lessonIndex, exercises }
}
```

`pickType(card, srs, rng)`:
```
if card is a phrase (≥3 words) → 60% WORD_ORDER, 40% MC_AR_TO_ES
else if box <= 1              → 50% MC_ES_TO_AR, 50% LISTENING_MC
else if box === 2             → 40% LISTENING_MC, 30% MC_ES_TO_AR, 30% TYPING (if enabled)
else                          → 40% TYPING, 30% MC_AR_TO_ES, 30% LISTENING_MC
```

Resume: `path.inProgress` stores `{seed, cursor, answers[]}`; on reopen, resume exactly, so abandons do not punish.

---

## TASK 4 — Exercise system

### 4.1 Ranking

Impact = learning effect, Retention = perceived variety, Cost = engineering days.

| # | Type | Learning | Retention | Cost | MVP? |
|---|---|---|---|---|---|
| 1 | **Multiple choice (es→ar / ar→es)** | High (recognition) | Medium | 0.5 d | ✅ **Day 1** |
| 2 | **Listening MC** (audio → meaning) | **Highest** (sound-form link) | High | 0.5 d (TTS exists) | ✅ **Day 1** |
| 3 | **Word order** (build the sentence) | High (syntax, production) | High | 1 d | ✅ Day 4 |
| 4 | **Typing** (free recall) | **Highest** (production) | Medium | 1 d | 🟡 Day 9 |
| 5 | Matching (4 pairs) | Medium (recognition) | High | 1 d | ⏸ defer |
| 6 | Pronunciation | Medium (motor) | High (already a differentiator) | 0 (exists) | ✅ reuse |

**Recommendation:** ship 1, 2, 6 in week 1; add 3 in week 1/2; 4 after the loop is proven; 5 never in this sprint (highest cost per learning point).

### 4.2 Scoring & SRS mapping (single source of truth)

```js
// each exercise returns { correct: boolean, quality: 0..3 }
quality = {
  MULTIPLE_CHOICE: correct ? 2 : 0,
  LISTENING_MC:    correct ? 3 : 1,   // harder perception → reward more
  WORD_ORDER:      exact ? 3 : (oneError ? 1 : 0),
  TYPING:          lev >= 0.90 ? 3 : lev >= 0.75 ? 2 : 0,
  PRONUNCIATION:   score >= 85 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0,
}
// then: rate(card.key, quality)  ← existing srs.js, unchanged
```

Partial credit for word order: Levenshtein on the token sequence, ≤1 transposition = "hard" not "fail".

**Never call `rate()` twice for the same exercise.** One exercise = one SRS event.

---

## TASK 5 — XP economy

### 5.1 Numbers

| Event | XP |
|---|---|
| Exercise correct | 10 |
| Exercise wrong | 2 (effort credit — prevents zero-XP sessions) |
| Combo bonus | +2 per consecutive correct after the 2nd, **cap +10** (5-streak) |
| Lesson completed | +20 |
| Perfect lesson (0 wrong) | +15 |
| First completion of a lesson | +10 |
| Checkpoint passed | +30 |
| Unit test passed | +60 |

### 5.2 Formulas

```
lessonXP = Σ exercises(10 | 2) + comboBonus + 20 + (perfect ? 15 : 0) + (firstTime ? 10 : 0)
comboBonus = min(10, 2 * max(0, streak - 2))
```
Expected lesson: 10 exercises, ~80% correct → `8*10 + 2*2 + 20 + ~6 combo = 110 XP`.
Range: 55 (bad) … 145 (perfect first time).

### 5.3 Levels

```
xpToNext(L) = 100 + 40 * (L - 1)      // L1→2: 100, L2→3: 140, L10→11: 460
totalTo(L)  = 50L² - 10L              // closed form
```
Level 10 ≈ 4,900 XP ≈ 45 lessons; level 25 ≈ 28,750 XP. No level cap issue before month 3.

### 5.4 Relation to the existing "daily reviews" goal (critical)

**One counter, two views.** Keep the existing review goal untouched; define:

```
1 exercise = 1 review-equivalent
dailyGoalXP = reviewsGoal * 10      // default 20 reviews → 200 XP
```

The ring shows reviews (as today); the result screen shows XP. **No second goal setting.**

### 5.5 Anti-inflation rules

1. Re-reviewing the same card more than 3× in one day → **50% XP**.
2. Lesson XP is granted only on the **first** completion per lesson per day (replays give 30%).
3. Daily XP is capped at `max(600, dailyGoalXP * 2.5)`.
4. No XP for tapping through without an exercise (no "watch" rewards).

---

## TASK 6 — Daily quests

Three quests/day, derived from the existing day log (`repite_srs_v1.days[today]`), reset at local midnight, no new tracking needed for most.

### Beginner (avg box < 1.8 or < 50 reviews lifetime)
| Quest | Target | Reward |
|---|---|---|
| أكمل درسًا | 1 lesson completed | 40 XP |
| راجع 20 تمرينًا | 20 exercises today | 60 XP |
| تعلّم 5 كلمات جديدة | 5 new words today | 50 XP |

### Intermediate (box 1.8–3.2)
| Quest | Target | Reward |
|---|---|---|
| أكمل درسين | 2 lessons | 70 XP |
| نظّف 15 بطاقة مستحقة | 15 due cards answered | 80 XP |
| دقة ≥ 85% في 25 تمرينًا | accuracy ≥ 85% over ≥25 | 90 XP |

### Advanced (box > 3.2)
| Quest | Target | Reward |
|---|---|---|
| أكمل درسًا بلا أخطاء | perfect lesson | 100 XP |
| اقرأ قصة كاملة | 1 story finished | 80 XP |
| نطق ≥ 85% في 3 بطاقات | 3× pronunciation ≥ 85 | 110 XP |

Completion of all 3 → **streak freeze token** (max 2 banked). That is the only cross-quest reward; no chests, no random loot.

---

## TASK 7 — Hearts: **NO**

**Decision: do not ship hearts.** Reasons, in order of weight:

1. They convert *learning failure* into *access denial* — the exact opposite of the goal (adults learning a foreign language quit at the first wall).
2. They only make sense with a paid refill or an infinite loop of ads; without monetization they are pure friction.
3. They punish the learners who need practice most (low accuracy = fast depletion).

### Ethical stakes substitute

| Mechanism | How it creates stakes | Why it is safe |
|---|---|---|
| **Lesson stars (0–3)** | 100% / 80% / 60% accuracy → 1/2/3 stars | Loss is *status*, not access |
| **Combo counter** | 5-in-a-row → multiplier; a miss resets it | Momentary, visible, self-inflicted |
| **Checkpoint gate** | Unit test ≥70% to advance | Gates *new* content, never blocks review |
| **Daily quest completion** | 3/3 → freeze token | Reward for finishing, no punishment |
| **Streak with 1 freeze/week** | Missed day consumes a token | Prevents the "all-or-nothing" quit |
| **"Focus mode" (opt-in)** | User chooses 3 lives for a challenge run | Stakes are *opt-in*, not imposed |

---

## TASK 8 — Ethical gamification (dark pattern → substitute)

| Dark pattern | Why it is harmful | Our substitute |
|---|---|---|
| Energy/lives walls | Monetizes frustration; blocks learning | Unlimited retries; stakes = stars |
| Guilt notifications ("Ana is sad…") | Emotional manipulation | Neutral reminder, max 1/day, user-chosen time, off by default |
| Streak-loss threats | Turns learning into obligation | Freeze token; streak shows "best" not "in danger" |
| Artificial scarcity / FOMO events | Manufactures anxiety | No timed events in v1 |
| Variable-ratio loot boxes | Gambling mechanics | Fixed, visible XP/quest rewards |
| Leaderboards vs strangers | Comparison without context | Compare with **yourself** (7-day trend, personal best) |
| Endless scroll of content | Paralysis, no completion | One recommended next lesson; path is finite |
| Pay-to-skip learning | Sells the outcome, not the skill | "Skip test" only for already-known material, free |
| Fake social proof | Dishonesty | Real counts only (your own decks/stories) |

Principle: **the app may celebrate, it may not coerce.** Every notification must be useful if the learner ignores it.

---

## TASK 9 — Local analytics (no backend)

### 9.1 Data model (new key, additive)

```jsonc
// localStorage["repite_metrics_v1"]
{
  "v": 1,
  "firstDay": "2026-12-06",
  "days": {
    "2026-12-06": {
      "opens": 2, "sessions": 2, "minutes": 11,
      "exercises": 24, "correct": 20,
      "newWords": 6, "dueCleared": 14,
      "lessonsStarted": 2, "lessonsDone": 2,
      "storiesRead": 0, "pronHigh": 1
    }
  },
  "lessons": {
    "unit_x:3": { "starts": 2, "completes": 1, "abandons": 1, "bestAcc": 80 }
  },
  "cards": { "la casa": { "firstSeen": "2026-12-06", "boxedAt": { "3": "2026-12-08" } } }
}
```

Written by: session start, each exercise, lesson end, story end, app open. All synchronous, ~1 write/lesson (buffer in memory, flush on lesson end) to protect quota.

### 9.2 Formulas

| Metric | Formula | Reading |
|---|---|---|
| **D1 return** | `1 if days[firstDay+1].opens > 0 else 0` | Did they come back tomorrow? |
| **D7 return** | `1 if any opens in [firstDay+1 .. firstDay+7]` | Weekly habit |
| **Lesson completion** | `Σ completes / Σ starts` | Loop quality |
| **Accuracy trend** | rolling 7-day `correct/exercises` | Is learning happening? |
| **Velocity** | `newWords` per active day | Pace vs. overwhelm |
| **Retention proxy** | `% cards reaching box ≥3 within 7 days of firstSeen` | Real memory gain |
| **Session length** | `minutes / sessions` | 5–8 min is healthy; >20 = pacing problem |

### 9.3 Visualization (Progress screen, no libraries)

- **Habit strip**: last 14 days, filled/empty + streak count.
- **Accuracy trend**: the existing 7-day bar chart, second series (dots) for accuracy.
- **Learning velocity**: single number + 7-day sparkline ("+6 كلمات/يوم").
- **Retention proxy**: one ring ("78% من كلماتك ثبتت").
- **Loop health** (dev only, hidden): completion rate per unit, abandon positions — stored but not shown to learners.

---

## TASK 10 — 14-day roadmap (impact per engineering day)

| Day | Deliverable | Value | Cost | Risk | Depends on |
|---|---|---|---|---|---|
| 1 | `logic/xp.js` + day-log writer + XP on study rating | ★★★★★ | 0.5 d | low | srs.js |
| 2 | Lesson result screen (XP, accuracy, stars, combo) | ★★★★★ | 0.5 d | low | Day 1 |
| 3 | **Lesson generator** (`logic/lesson.js`, deterministic, resumable) | ★★★★★ | 1 d | **med** | srs.js |
| 4 | **Path screen v1**: units → lessons with lock states (replaces Home) | ★★★★★ | 1 d | med | Day 3 |
| 5 | MC exercise component + grading → SRS | ★★★★★ | 0.5 d | low | Day 3 |
| 6 | Listening MC exercise (TTS + 4 options) | ★★★★☆ | 0.5 d | low | Day 5 |
| 7 | Lesson runner wiring (resume, abandon, results) | ★★★★★ | 1 d | med | 3,5,6 |
| 8 | Daily quests (3, rotating by SRS band) | ★★★★☆ | 1 d | low | Day 1 |
| 9 | Streak freeze token + forgiving streak rule | ★★★☆☆ | 0.5 d | low | Day 1 |
| 10 | Local analytics module + Progress additions | ★★★☆☆ | 1 d | low | Day 1 |
| 11 | Word-order exercise | ★★★☆☆ | 1 d | med | Day 5 |
| 12 | Checkpoint + unit test (gate) | ★★★☆☆ | 0.5 d | low | Day 7 |
| 13 | Polish: empty states, a11y, dark mode, 360 px | ★★★☆☆ | 1 d | low | all |
| 14 | APK + regression + release | — | 1 d | low | all |

### Classification

**Must ship (days 1–8):** XP + result screen + generator + path + MC + listening MC + lesson runner + quests.
**Should ship (9–12):** freeze, analytics, word-order, checkpoint/test.
**Can wait:** typing, matching, badges, mascot, levels tuning, leaderboards (never), animations beyond CSS.

### Risk analysis

| Risk | P | Impact | Mitigation |
|---|---|---|---|
| Path replaces Home and hides existing tools → user revolt | Med | High | Keep tabs; add "المكتبة" for the old deck list; never delete an entry point |
| Generator picks too many new cards → overwhelm | Med | High | Hard cap 3 new/lesson; `new` only from box-0 AND not seen in 7 days |
| Lesson completion drops because sessions are long | Med | High | 10 exercises, target 4–6 min; abandon forgiven, resume supported |
| Two counters (reviews vs XP) confuse | High | Med | XP is display-only, derived from the same event (Task 5.4) |
| Analytics quota overflow | Low | Med | buffer in memory, flush on lesson end, cap 180 days |
| Determinism bug → lesson changes on retry | Med | Med | seeded RNG + stored `inProgress` |
| Scope creep into badges/mascot | High | High | explicit "can wait" list; freeze scope at Day 8 |
| SRS double-count (exercise + study screen) | Med | Med | one `rate()` per answered exercise, guarded by `exerciseId` |

### What I would cut if the sprint slips

Cut in this order: word-order → analytics UI (keep logging) → checkpoint → streak freeze → levels.
**Never cut:** generator, path, MC, listening MC, result screen. Those *are* the product.

---

## Appendix A — Architecture at a glance

```
                 ┌────────────────────────────┐
                 │  Home = Learning Path      │  ← new primary surface
                 │  (units → lessons)         │
                 └────────────┬───────────────┘
                              │ open lesson
                 ┌────────────▼───────────────┐
                 │  Lesson Runner             │
                 │  10 exercises · resumable  │
                 └───────┬──────────┬─────────┘
        ┌────────────────┘          └──────────────┐
        │                                          │
┌───────▼────────┐   ┌──────────────┐   ┌──────────▼─────────┐
│ logic/lesson.js│   │ ui/exercises │   │ logic/xp.js         │
│ deterministic  │   │ MC · Listen  │   │ XP · combo · level  │
│ generator      │   │ Order (later)│   │ quests · result     │
└───────┬────────┘   └──────┬───────┘   └──────────┬─────────┘
        │                   │                      │
        └─────────► logic/srs.js (unchanged) ◄─────┘
                              │
                 ┌────────────▼─────────────┐
                 │ logic/metrics.js          │
                 │ local analytics (new key) │
                 └───────────────────────────┘

New localStorage keys:  repite_path_v1 · repite_xp_v1 · repite_metrics_v1
Untouched:              decks · srs · stories · favorites · theme · prefs
```

## Appendix B — Definition of done (sprint)

1. A brand-new user reaches their first exercise in **≤ 2 taps**.
2. A lesson is 10 exercises, resumable, deterministic, offline.
3. Every exercise updates SRS exactly once.
4. Result screen shows XP, accuracy, stars, combo.
5. Home shows the next lesson, locked/unlocked states, and unit progress.
6. Quests reset at local midnight and are computed from real activity.
7. No hearts, no energy, no forced timers, no backend.
8. Bundle growth < 25 KB gzip; zero new dependencies.

---

## Appendix C — Implementation status (this sprint)

| Deliverable | Status | Where |
|---|---|---|
| Deterministic lesson generator (10 exercises from 8 cards, seeded) | shipped | `logic/lesson.js` |
| Path engine (units from decks, lesson counts, unlock rules, next step) | shipped | `logic/path.js` |
| Lesson runner (MC es→ar, MC ar→es, listening, word order) | shipped | `pages/LessonPage.jsx` |
| XP + combo + levels + stars | shipped | `logic/xp.js` |
| Lesson result screen | shipped | `pages/LessonPage.jsx` |
| Path home (next-step CTA, quests, unit rail) | shipped | `pages/PathPage.jsx` |
| Daily quests (3, banded beginner/intermediate/advanced) | shipped | `logic/quests.js` |
| Old dashboard preserved | shipped | `/dashboard` route |
| Local analytics module | not started (logging hooks exist in xp/path) | — |
| Streak freeze token | not started (field reserved in `repite_path_v1`) | — |
| Typing / matching exercises | deferred (spec says can wait) | — |
| Hearts | deliberately not built | — |

Verification: 8/8 path+lesson checks, 12/12 SRS regression, 8/8 story reader, `vite build` clean.

---

## Appendix D — Study plan (syllabus) layer

The path is now ordered by a real curriculum, not by deck size:

- `data/syllabus.js` — 18 units across **A1.1 → A2.2**, each with one learning objective and one micro grammar lesson (3 rules + 2 examples). Metadata only; all vocabulary still comes from the learner's decks.
- Decks are bound to units by title keywords (`عائلة → العائلة`, `ألوان → الألوان`, `قصص → القراءة`…). Unmatched decks are appended as "محتوى إضافي".
- `logic/path.js` orders units by syllabus first, then extras; each unit carries `level`, `objective`, `grammar`.
- The path UI groups units under level headers (`A1 · البدايات`) and shows a "قاعدة الوحدة" chip that opens the micro lesson before studying.

Verified: 6 units bound to plan metadata in a fresh install, level headers render, grammar sheet opens with rules and examples.

---

## Appendix E — Curriculum v2 (16 units) + production exercise

| Addition | Detail |
|---|---|
| Units 9–16 | أدوات التعريف · الضمائر وحروف الجر · المجاملات · الروتين اليومي · الماضي · الخطط · السؤال · حوار المقهى |
| Sentence lessons | units 12–15 carry full sentences (order/typing exercises are generated from them automatically) |
| Typing exercise | `TYPES.TYPING` — learner produces the Spanish; graded by accent-insensitive similarity (≥85 correct, 70–85 "almost" → SRS *hard*) |
| Total content | 16 units · 32 lessons · 256 curated items (words + phrases + sentences) |
| Path composition | authored course first, learner decks appended as "محتوى إضافي" |

Verification: 4/4 typing checks (4 typing exercises in one lesson), 5/5 curriculum, 8/8 path, 12/12 SRS, 8/8 story reader.

---

## Appendix F — Cumulative checkpoint

- After a unit test passes, a **checkpoint** (purple shield) unlocks at the end of the unit and becomes the home CTA.
- It generates **12 exercises sampled across every unit learned so far** (`buildCheckpoint(units, unitIndex)`), prioritising due/weak/failed cards.
- Passing ≥70% unlocks the next unit; failing is free and unlimited, and the best score is kept.
- `repite_path_v1` gains `units[id].checkpoint = { passed, best, at }` (additive).

Verified: CTA switches to "المراجعة التراكمية", runner shows 12 mixed exercises, result recorded.

---

## Appendix G — Guided home (Duolingo-style single decision)

The home is no longer a catalogue. It answers one question: *"what do I do now?"*

- **Hero**: current unit chip (level · unit 1 · 0/2 lessons) → the next lesson title → item count + expected minutes → the unit objective → one button: **ابدأ**.
- **Passive status only**: daily-goal ring, streak, today's XP (no actions competing with the CTA).
- **"بعدها"** preview: what comes after this lesson (unit test → cumulative checkpoint), with a shortcut to the grammar note.
- **Everything else is collapsed**: quests behind a single "مهام اليوم 0/3" row, the full 28-unit path behind "المسار الكامل".
- **Lesson intro screen**: every lesson now opens on a narrative page (what you will learn, how many items, 3–5 minutes, the objective) before the first exercise. Tests and checkpoints show the pass threshold instead.

Verified: 11/11 guided-flow checks (collapsed by default, expands, intro renders, exercise starts), plus 8/8 path, 5/5 checkpoint, 4/4 typing, 12/12 SRS, 8/8 story.

---

## Appendix H — Conversation practice + missing topics

**8 new units (17–24):** الصحة والجسم · الملابس والتسوق · الطقس والفصول · المنزل والغرف · العمل والمهن · السفر والمواصلات · الحيوانات · الهوايات والرياضة.

**Conversation lessons:** a unit that defines a `dialogue` gets an extra lesson at the end:
- the prompt line (speaker A) is displayed and read aloud automatically;
- the learner picks the correct reply (3 options, distractors taken from other replies);
- the reply is then shown with its translation and played;
- accuracy feeds the same lesson record / XP / SRS flow.

Dialogues ship in: التحيات (التعريف بالنفس) · الصحة (في العيادة) · الملابس (في المتجر) · العمل (تعريف بالعمل) · السفر (محطة القطار).

**Directions (unit 25):** `الاتجاهات والطريق` — right/left/straight/turn/near/far/in front/behind + asking-the-way phrases (`¿cómo llego a…?`, `la primera calle`, `el semáforo`, `estoy perdido`) with a dialogue at the station. (Places existed since unit 6; directions did not — now they do.)

---

## Appendix I — Retention fixes shipped (Must-Do from the review)

| Fix | Behaviour |
|---|---|
| **Resume lesson** | `repite_path_v1.inProgress` is now read on mount: the home CTA becomes «أكمل الدرس (n)» and the lesson opens exactly at the saved exercise; the save effect was reordered so it can no longer overwrite the saved cursor before it is read |
| **Checkpoint every 3 units** | only units 3, 6, 9, 12, 15, 18, 21, 24 carry a cumulative checkpoint (8 nodes instead of 25) |
| **Streak freeze** | one missed day is forgiven while a token exists (max 2 banked); finishing all 3 daily quests grants one token, with a toast |
| **Lesson size scaling** | first five units → 6 teaching cards / 8 exercises; default 8/10; advanced (60% of the unit at box ≥ 3) → 8/12 |
