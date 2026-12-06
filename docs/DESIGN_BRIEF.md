# Repite Conmigo — Design Brief (for a UI/UX designer)

**Product:** Repite Conmigo — a Spanish course for Arabic speakers.
**Platforms:** one React codebase shipped as Android APK (Capacitor), Windows EXE (Electron) and web.
**Stage:** shipped and usable; the *engine* is done (spaced repetition, guided path, lessons, XP, quests, dialogues, pronunciation scoring). What it lacks is a designer's hand on the **interface** and on the **sense of progression**.

---

## 1. Who the user is

An adult Arabic speaker (18–45) learning Spanish for travel, work or migration. Usually on a phone, one-handed, in short bursts (3–8 minutes), often offline. Arabic is the interface language; Spanish is the content; the interface is fully RTL.

They are not "power users". The first session decides whether they come back tomorrow.

---

## 2. Hard constraints

| Constraint | Why |
|---|---|
| Arabic RTL first, Spanish inside it (bidirectional text) | mixed-direction text is the #1 visual breakage risk |
| 360–430 px wide, one-handed | the bottom third of the screen is the interactive zone |
| Tap targets ≥ 44 px | accessibility |
| Light **and** dark | both are shipping |
| Works offline, no backend | no server-rendered states, no skeletons dependent on network |
| No new runtime libraries | design must be achievable with CSS + React only |
| Colors/spacing/type come from one token file (`src/styles/theme.css`) | we already enforce a single source of truth |

---

## 3. What exists today (screens)

| Screen | Purpose | Current state |
|---|---|---|
| **Home (path)** | the guided entry: one card with the next step, a numbered "what comes after" map, daily goal, quests (collapsed), full path (collapsed) | recently simplified; still visually heavy |
| **Lesson** | intro → learn (one card per item + mic) → 10 exercises → result | functional, dense, needs hierarchy |
| **Unit test / checkpoint** | 12 mixed exercises, pass 60% / 70% | same layout as a lesson |
| **Exercise types** | MC (es→ar / ar→es), listening MC, word order, typing, dialogue reply | five different interaction patterns, inconsistent feedback |
| **Result** | stars, accuracy, XP, combo, "next in your path", continue/retry | informative but flat |
| **Deck library** (`/words`, `/sentences`, `/stories`) | browse and study saved content | list of cards, functional |
| **Story reader** | one sentence at a time, interlinear word glosses, karaoke highlight, TTS | strong idea, typography needs work |
| **Settings** | appearance, audio (6 speeds, pause, voice picker), daily goal, account, data | long list, needs grouping |
| **Verbs** | conjugation tables + examples | dense reference screen |

---

## 4. What we need from you

### A. A visual language (highest value)
A calm, confident, "adult Duolingo" — not childish, not corporate. Deliver:
1. **Type scale** for Arabic + Spanish mixed text (sizes, weights, line-heights), including the big flashcard word and the story reading view.
2. **Color system**: primary/secondary/semantic (success, warning, danger, info), surfaces, borders, and the exact dark-mode equivalents. Must pass WCAG AA on both surfaces.
3. **Spacing + radius scale** (4/8/12/16/24…), elevation rules, and where each radius is used.
4. **Component state tables** for: button, exercise option (idle / selected / correct / wrong / disabled), lesson node (locked / current / done / checkpoint), progress bar/ring, sheet, toast.

### B. The learning loop, visually
The flow is fixed (intro → learn → exercises → result). We need:
- a layout for **one exercise** that reads instantly on a 390 px phone (prompt zone, answer zone, feedback zone, progress);
- the **learn card** (word + translation + speaker + mic score);
- the **result screen** as a moment of reward, not a data table;
- **one** signature motion for "correct" and one for "wrong" that we can implement in CSS.

### C. The path
We already show one unit at a time, with a numbered roadmap. We want an opinion on:
- should the path be a **vertical road of nodes** (Duolingo-style) instead of cards?
- how to show "current / locked / done / checkpoint" without color-only encoding;
- how much of the full 25-unit map to expose.

### D. Optional (quote separately)
- Icon set consistency (we use `lucide-react`).
- Onboarding: a 3-screen first-run that ends *inside* the first lesson.

---

## 5. Deliverables & handoff format

| Deliverable | Format |
|---|---|
| Tokens | a table mapping 1:1 to our CSS variables (`--brand`, `--surface`, `--r-lg`, …) so it drops into `theme.css` |
| Screens | Figma frames at 390×844 (light + dark) for: home, lesson intro, learn card, one MC exercise, listening exercise, result, path node states |
| Components | variants + states as a named set |
| Motion | written spec: what moves, duration ms, easing curve |
| Copy | Arabic microcopy suggestions where the flow needs words (we will translate/finalise) |

We do **not** need: marketing assets, app-store screenshots, or a new brand identity.

---

## 6. Known problems to solve (be blunt about them)

1. **Hierarchy on home**: the green hero carries chips, title, position, item count, objective and a button. Too many things at one weight.
2. **Exercise screens look like forms**: the answer options are large grey rounded rectangles; correct/wrong states rely on tint only.
3. **RTL/bidi**: Spanish words inside Arabic sentences flip punctuation and numbers in some layouts.
4. **Feedback has no personality**: a red X and a green check; no motion, no sound, no rhythm.
5. **The path is a list of cards**, not a place you travel through.
6. **Density in settings/verbs**: long unbroken lists.
7. **The result screen is a spreadsheet** (four stat tiles) instead of a celebration.

---

## 7. Scope & timing

| Phase | Content | Time |
|---|---|---|
| 1 | tokens + type scale + 3 core screens (home, exercise, result) | 3–4 days |
| 2 | learn card, path node states, empty/error/offline states, dark mode pass | 2–3 days |
| 3 | story reader typography, settings grouping, optional onboarding | 2 days |

**Budget guide:** ask for phase 1 first; it is the change that will be visible in the next release.

---

## 8. What "good" looks like (acceptance)

- A new user can point at the screen and say what to do **without reading the button text**.
- One exercise fits above the fold at 390 px with no scrolling.
- Every state is distinguishable in **grayscale** (not color-only).
- Arabic and mixed Spanish text never reflow oddly at 360 px.
- Dark mode is a first-class design, not an inversion.
- The result screen makes you want to tap "continue".
