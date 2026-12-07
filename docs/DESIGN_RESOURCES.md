# Design resources worth adopting (from GitHub & the open-source ecosystem)

A shortlist of vetted, permissively-licensed resources that would visibly raise the design level of Repite Conmigo, with what each would fix and how it would be wired into this codebase (React + CSS tokens, no heavy dependencies).

---

## 1. Colour systems

| Resource | What it gives | Licence | How we would use it |
|---|---|---|---|
| **[Radix Colors](https://github.com/radix-ui/colors)** | 12-step accessible scales (1 = background, 12 = text), light + dark + wide-gamut P3, `A1–A12` alpha variants | MIT | Replace our ad-hoc surfaces with steps 1–4 and borders with 6–7. This is the single biggest visual upgrade available: depth without guesswork. |
| **[Open Props](https://github.com/argyleink/open-props)** | Ready-made design tokens (spacing, easing, shadows, gradients) as CSS variables | MIT | Borrow the easing/shadow set; our `--shadow-*` and transitions are the weakest part of the current system. |

**Recommendation:** adopt Radix's grey scale for `--bg/--surface/--line/--ink` and their green/sand/indigo scales for the three accents we just shipped. It makes the palette look deliberate instead of hand-picked.

---

## 2. Illustration & characters

| Resource | What it gives | Licence | Fit |
|---|---|---|---|
| **[DiceBear](https://github.com/dicebear/dicebear)** | Programmatic avatars (`bottts`, `adventurer`, `fun-emoji`) from a seed string; deterministic | MIT / CC0 styles | Could give each learner a face, and give Pico variants per unit. |
| **[OpenMoji](https://github.com/hfg-gmuend/openmoji)** | 4,000+ hand-drawn emoji as **SVG**, consistent stroke style | CC BY-SA 4.0 | Replaces the system emoji in the teaching card (they render differently on each Android OEM — the current screenshots show Samsung emoji). |
| **[unDraw](https://undraw.co)** | Flat scenes with one accent colour you can recolor | Custom (free commercial use, no attribution, **no AI training**) | Good for empty states and the onboarding screen; must not be used to train models. |
| **[illlustrations.co](https://illlustrations.co)** | 120+ flat illustrations, CC0 | CC0 | A lighter alternative to unDraw for empty states. |

**Recommendation:** OpenMoji for word illustrations (consistency across devices) + DiceBear only if we add profiles.

---

## 3. Motion

| Resource | What it gives | Licence | Fit |
|---|---|---|---|
| **[Lottie / lottie-web](https://github.com/airbnb/lottie-web)** | Vector animations (JSON) at 60 fps, ~50 KB each | MIT (library), animations vary | A "correct answer" burst and a streak flame animation. Adds one dependency (~60 KB gzip) — the only one I would consider. |
| **[Motion One](https://github.com/motiondivision/motion)** | 5 KB animation engine, WAAPI-based | MIT | Only if we want spring easing beyond what CSS gives us. |

**Recommendation:** skip both for now; our CSS verdict shake + slide-up already covers feedback. Revisit if we ship a streak celebration.

---

## 4. Arabic / RTL-first design systems (reference, not adoption)

| Resource | Why look at it |
|---|---|
| **[Banhaten](https://www.npmjs.com/package/banhaten)** | Arabic-first React design system with generated tokens and RTL behaviour; useful as a checklist for RTL spacing/typography decisions. |
| **[NYX CSS](https://github.com/fadyehabamer/NYX)** | Zero-dependency CSS framework with first-class Arabic typography and logical properties; good reference for line-heights and letter-spacing (we already removed negative tracking). |

Neither should replace our tokens — but both are worth reading before the next visual pass.

---

## 5. What was shipped from this research (today)

- **Three selectable accents** (`مريمي` / `رملي` / `نيلي`) in الإعدادات → «لون التطبيق», applied via `data-accent` on `<html>`, stored in `repite_accent_v1`, each with its own light + dark scale and hero gradient.
- Hero CTA now inherits the accent instead of a hard-coded green.

## 6. Suggested next step (ordered)

1. Swap the grey ramp for **Radix step 1–12** (biggest perceptible change, 1 file).
2. Replace system emoji with **OpenMoji SVG** for the ~180 mapped words (device-consistent illustrations).
3. Add **one Lottie** only for the perfect-lesson celebration (`~50 KB`).
4. Re-read **Banhaten**'s RTL rules before touching typography.
