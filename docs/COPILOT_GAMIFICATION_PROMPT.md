# Copilot consultation prompt — Duolingo-style learning loop for Repite Conmigo

> **How to use:** open Copilot Chat in VS Code and send
> `@docs/COPILOT_GAMIFICATION_PROMPT.md Review this and answer the questions at the end.`
> Everything below the line is the prompt.

---

## CONTEXT

**Product:** "Repite Conmigo" — a Spanish-learning app for **Arabic speakers**.
**Platforms:** React 19 + Vite + **Capacitor (Android APK)**, Electron (Windows), web (HashRouter, offline-first).
**Backend:** Firebase (free tier) for auth + deck sync. **All learner state is in `localStorage`.**
**Content:** ~27k bundled sentences/words; stories; 1.1k verb-conjugation entries with examples.

**What exists today (shipped):**
- Leitner SRS (5 boxes) keyed by normalized Spanish text: `again / hard / good / easy` + undo.
- Study session: reveal → 4-way self-rating, cloze-free flashcards, TTS (6 speeds), sentence pause, manual-step mode.
- "Listening mode": hear Spanish → pick the Arabic meaning (feeds the same SRS).
- Pronunciation scoring via Whisper (free Groq tier), with graceful offline fallback.
- Stories: single-slide reader, interlinear word glosses (auto-filled + cached), karaoke highlight, TTS.
- Daily goal ring, streak (current/best), 7-day chart, weakest-words list, progress screen.
- Decks CRUD, CSV/Quizlet import, cloud publish/sync, community decks.

**What is missing (the gap):** it is still a *card viewer with good tools* — no guided path, no reward loop, almost no exercise variety. A new learner does not know "what do I do next?" beyond opening a deck.

---

## PROPOSAL UNDER REVIEW (Duolingo-style loop, 4 phases)

### A. Learning path (highest impact)
Replace the flat deck list with a vertical **path of units → lessons**:
- Unit = themed group of 4–6 lessons + a unit test.
- Lesson = 8–12 exercises, ~5 minutes, built from cards the learner already has (no new content needed).
- Sequential unlocking; completed lessons collapse to a check state; next lesson is the primary CTA.

### B. Exercise variety inside a lesson (same card, different tasks)
| Type | Example | Reuse of existing data |
|---|---|---|
| Multiple choice (ar→es / es→ar) | «البيت» = ? | card |
| Listening choice | hear "la casa" → pick meaning | card + TTS |
| Typing | write the Spanish for «البيت» | card |
| Word order | la / es / grande / casa | sentence card (split by space) |
| Matching | 4 words ↔ 4 meanings | 4 cards |
| Pronunciation | say it, Whisper score | card + STT (already shipped) |

### C. Reward loop
- **XP**: per exercise/lesson, **levels**, daily XP goal.
- **Lesson result screen**: XP earned, accuracy, combo, "continue".
- **Streak**: exists; add freeze protection (1 miss forgiven / week).
- **Daily quests** (3): e.g. 20 reviews, 1 story, 5 new words.
- **Badges**: 7-day streak, 100 words learned, 10 stories read.
- **Combo**: 5 correct in a row → XP multiplier.
- **Mascot**: the story penguin reacts to correct/wrong (CSS/animation only).
- **Hearts**: proposed as **optional** — default "gentle mode" with no hearts for beginners; hearts only if the learner opts in.

### D. Explicitly rejected
Paid energy, global leaderboards, hearts that hard-block the next day, any paid service.

---

## CONSTRAINTS (hard)

1. **No new runtime dependencies.** React + existing packages only.
2. **No breaking changes** to `localStorage`: existing keys/shapes untouched; new state must be additive (new keys or extra fields).
3. `HashRouter`, Capacitor TTS/STT, Firebase sync must keep working.
4. **Free tier only** — no paid API, no server required (Firebase free tier is acceptable).
5. **Offline-first**: a lesson must work with no network.
6. Arabic-first **RTL**, mobile 360–430 px, tap targets ≥ 44 px, light + dark.
7. Every existing action must stay reachable.

---

## AVAILABLE SIGNALS (for clever design)

Per card: `es`, `ar`, SRS `box (1-5)`, `due`, `n`, `ok`, `bad`, `last`.
Per day: reviews, new words, seconds studied.
Per learner: streak, daily goal, accuracy, weakest words.
Per deck: card count, learned count, difficulty mix.

---

## QUESTIONS FOR YOU

1. **Priority.** Of the three pillars (path, exercise variety, reward loop), what order maximizes *7-day retention* for an adult Arabic-speaking beginner, and why? Where would you start a solo developer with ~4 days?
2. **Path design.** Units/lessons generated from existing decks vs. hand-authored units — which is right here, and what unlock rule avoids both boredom (too easy) and wall-blocking (too hard)? Should the path be per-deck or global?
3. **Lesson generator.** Propose a concrete algorithm that turns a set of cards + SRS state into a 10-exercise lesson: mix ratios by box, new-vs-review ratio, intra-session repetition of failed items, and how to avoid showing the same card twice in a row.
4. **XP economy.** Give actual numbers: XP per exercise vs per lesson, level curve, daily goal in XP, how XP should relate to the existing "reviews" goal so we do not have two competing counters.
5. **Hearts.** Do hearts help or hurt beginners? If we ship "gentle mode" by default, what is the least-gimmicky way to add *stakes* without punishment?
6. **Quests.** Three daily quests that are measurable with the signals above and that push *learning* rather than busywork. Give exact targets for a beginner and for an intermediate.
7. **Exercise types.** Which two types from the table would you build first for maximum learning effect per hour of engineering, and what is the minimal spec for each (data needed, UI, grading, SRS mapping)?
8. **Dark patterns.** What must we deliberately *not* copy from Duolingo (streak anxiety, notification guilt, energy walls)? What is the ethically sound substitute for each?
9. **Measurement.** With no analytics backend, what minimal local metrics should we log to know whether the loop works (e.g., lesson completion rate, first-week return, accuracy trend), and how should they be surfaced?
10. **Risks / cuts.** What in this proposal is over-engineering for a 4-day sprint, and what would you cut without losing the magic?

Please answer concretely (numbers, rules, pseudocode where useful), and finish with a **2-week implementation roadmap** ordered by impact per day, flagging anything you think is a mistake.
