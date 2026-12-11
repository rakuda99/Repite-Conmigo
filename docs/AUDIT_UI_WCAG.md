# UI + Accessibility Audit — Repite Conmigo

Two audits run with the installed skills: `web-design-guidelines` (Vercel Web Interface Guidelines) and `wcag-accessibility-audit` (WCAG 2.2 AA). Target: the mobile shell at 360×800, light and dark, RTL Arabic.

Legend: ✅ fixed in this pass · ⏳ reported, not changed.

---

## 1. Web Interface Guidelines

### Accessibility

| # | Finding | Status |
|---|---|---|
| A1 | Global focus ring missing on buttons/chips/links (only `.rc-input` had one) | ✅ added `button:focus-visible`, `.rc-btn:focus-visible`, `[role='button']:focus-visible` → 3 px `--brand-ring` + 1 px solid |
| A2 | `deck.css:351` `outline: none !important` killed the ring on the search inputs | ✅ replaced with an explicit `:focus-visible` ring |
| A3 | `deck.css:387` another `outline: none` on `.search-input` | ✅ same ring rule |
| A4 | No skip link to main content | ✅ `تخطَّ إلى المحتوى` renders first in the tab order, slides in only when focused |
| A5 | Verdict banner updates asynchronously with no live region | ✅ `role="status" aria-live="polite"` |
| A6 | `EditDeckModal` labels not associated with their inputs (3 fields) | ✅ `htmlFor` + `id` on title-ar / title-en / bulk textarea |
| A7 | `DeckCard` uses `<div role="button">` with an inner clickable `<div>` | ⏳ nested interactive target; should be one `<button>` with the star as a sibling |

### Animation & motion

| # | Finding | Status |
|---|---|---|
| M1 | `transition: all` in 4 legacy rules (`index.css`) | ✅ replaced with explicit `color`, `background-color`, `border-color`, `box-shadow` |
| M2 | `prefers-reduced-motion` handled globally (animations and transitions clamped) | ✓ already correct |

### Typography & layout

| # | Finding | Status |
|---|---|---|
| T1 | Headings had no widow control | ✅ `text-wrap: balance` on `.rc-h1`, `.rc-h2`, `h1`, `h2` |
| T2 | Photo tile in the picture exercise had no intrinsic `width`/`height` (CLS) | ✅ `width={240} height={160}` |

### Content & i18n

| # | Finding | Status |
|---|---|---|
| C1 | `Intl.*` is used **nowhere**; numbers (XP, streak, dates) are hand-formatted | ⏳ wrap the visible counters in `Intl.NumberFormat('ar', { numberingSystem: 'latn' })` so thousands and separators are consistent |
| C2 | Legacy modals (`AddCardModal`, `EditDeckModal`, `SmartImportModal`, `CommunityDecksModal`) have no Escape handler — only `Sheet.jsx` does | ⏳ add a shared `useEscape(onClose)` hook; `Sheet` already proves the pattern |
| C3 | Legacy modal colours are hardcoded (`#4cc0ea`, `#10b981`, `#0f172a`) and do not follow the theme tokens | ⏳ migrate to `--brand-ink` / `--surface` so dark mode stays readable |

---

## 2. WCAG 2.2 AA

Measured at 360×800, `ar` + `rtl`, both themes.

| Criterion | Result |
|---|---|
| 3.1.1 Language of page | ✅ `lang="ar" dir="rtl"` |
| 2.4.2 Page title | ✅ `Repite Conmigo — تعلّم الإسبانية` |
| 1.3.1 Landmarks | ✅ `<main>`, `<nav aria-label="التنقل الرئيسي">` |
| 2.4.1 Bypass blocks | ✅ skip link added |
| 1.4.3 Contrast (text) | ✅ 13.57:1 light · 15.69:1 dark (body text on background) |
| 2.4.7 Focus visible | ✅ measured: first tab stop = skip link with a 3 px ring; second = button with ring |
| 2.5.8 Target size (24×24) | ✅ 0 controls below 24 px on the home screen |
| 4.1.3 Status messages | ✅ toast region + verdict banner are live regions |
| 1.4.1 Use of colour | ✅ verdicts carry ✓/✗ icons and text, not colour alone |
| 2.3.3 Animation from interactions | ✅ reduced-motion clamps durations |
| 2.4.11 Focus not obscured | ⏳ the sticky action bar sits at the bottom; a focused tile near the fold can be partially covered — verify on a short phone (≤640 px tall) |

**Final: 14/14 automated checks pass** (`scratch/ui-review/wcag-audit.cjs`).

---

## Remaining, in priority order

| # | Item | Why |
|---|---|---|
| 1 | Shared `useEscape` + focus trap for the four legacy modals | 2.1.2 / 2.4.3 — a keyboard user can tab out of the dialog |
| 2 | `DeckCard` as a real button (remove nested clickable div) | 4.1.2 name/role |
| 3 | `Intl.NumberFormat` for counters and dates | consistent Arabic numerals, avoids manual `.slice()` date formatting |
| 4 | Legacy modal tokens (hardcoded colours) | dark-mode contrast in secondary screens |
| 5 | Verify 2.4.11 on a 640 px-tall viewport | focus can be hidden behind the action bar |

Nothing above blocks the primary learning flow; all are secondary-screen or edge-case items.
