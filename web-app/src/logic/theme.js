/* =========================================================================
   theme.js — single theme controller ("system" | "light" | "dark")
   ========================================================================= */
const KEY = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const isBrowser = typeof window !== 'undefined';

export function getThemePref() {
  if (!isBrowser) return 'system';
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {}
  return 'system';
}

function systemIsDark() {
  if (!isBrowser || !window.matchMedia) return false;
  try {
    return window.matchMedia(DARK_QUERY).matches;
  } catch {
    return false;
  }
}

function paint(isDark) {
  if (!isBrowser) return;
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  updateThemeColorMeta();
  try {
    window.dispatchEvent(new CustomEvent('repite_theme', { detail: { isDark } }));
  } catch {}
}

export function applyTheme(pref = getThemePref()) {
  if (!isBrowser) return;
  const resolved = pref === 'system' ? (systemIsDark() ? 'dark' : 'light') : pref;
  paint(resolved === 'dark');
  return resolved;
}

export function setThemePref(pref) {
  if (!isBrowser) return;
  try {
    localStorage.setItem(KEY, pref);
  } catch {}
  applyTheme(pref);
}

/** Applies stored preference and keeps "system" in sync with OS changes. */
export function initTheme() {
  if (!isBrowser) return () => {};
  const pref = getThemePref();
  applyTheme(pref);
  applyFontScale(getFontScale());

  let mql = null;
  const onChange = () => {
    if (getThemePref() === 'system') applyTheme('system');
  };

  try {
    mql = window.matchMedia(DARK_QUERY);
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else if (mql.addListener) mql.addListener(onChange);
  } catch {}

  return () => {
    try {
      if (mql && mql.removeEventListener) mql.removeEventListener('change', onChange);
      else if (mql && mql.removeListener) mql.removeListener(onChange);
    } catch {}
  };
}

export const THEME_KEY = KEY;

/* ---------------- accent palettes ---------------- */
const ACCENT_KEY = 'repite_accent_v1';

export const ACCENTS = [
  { id: 'sage', label: 'مريمي', dot: '#2f7d66', bg: '#f4f6f2' },
  { id: 'sand', label: 'رملي', dot: '#a2683f', bg: '#faf6ef' },
  { id: 'indigo', label: 'نيلي', dot: '#4a5aa8', bg: '#f4f5fb' },
];

export function getAccent() {
  if (!isBrowser) return 'sage';
  try {
    const v = localStorage.getItem(ACCENT_KEY);
    return ACCENTS.some((a) => a.id === v) ? v : 'sage';
  } catch {
    return 'sage';
  }
}

export function applyAccent(id) {
  if (!isBrowser) return;
  const accent = ACCENTS.some((a) => a.id === id) ? id : 'sage';
  document.documentElement.setAttribute('data-accent', accent);
  updateThemeColorMeta();
}

export function setAccent(id) {
  if (!isBrowser) return;
  try {
    localStorage.setItem(ACCENT_KEY, id);
  } catch {}
  applyAccent(id);
}

/* ---------------- background tints ---------------- */
const BG_KEY = 'repite_bg_v1';

export const BG_TINTS = [
  { id: 'default', label: 'افتراضي', dot: '#f4f6f2' },
  { id: 'warm', label: 'دافئ', dot: '#faf1e3' },
  { id: 'cool', label: 'بارد', dot: '#eef3fb' },
  { id: 'rose', label: 'وردي', dot: '#fbf0f3' },
  { id: 'grey', label: 'رمادي', dot: '#f1f2f4' },
];

export function getBgTint() {
  if (!isBrowser) return 'default';
  try {
    const v = localStorage.getItem(BG_KEY);
    return BG_TINTS.some((b) => b.id === v) ? v : 'default';
  } catch {
    return 'default';
  }
}

export function applyBgTint(id) {
  if (!isBrowser) return;
  const tint = BG_TINTS.some((b) => b.id === id) ? id : 'default';
  if (tint === 'default') document.documentElement.removeAttribute('data-bg');
  else document.documentElement.setAttribute('data-bg', tint);
  updateThemeColorMeta();
}

export function setBgTint(id) {
  if (!isBrowser) return;
  try {
    localStorage.setItem(BG_KEY, id);
  } catch {}
  applyBgTint(id);
}

/** Keeps the Android status bar / PWA chrome in sync with the active tokens. */
export function updateThemeColorMeta() {
  if (!isBrowser) return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  try {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (bg) meta.setAttribute('content', bg);
  } catch {}
}

/* ---------- text size ---------- */
const FS_KEY = 'repite_font_scale_v1';

export const FONT_SCALES = [
  { id: 'sm', label: 'صغير', scale: 0.92 },
  { id: 'md', label: 'عادي', scale: 1 },
  { id: 'lg', label: 'كبير', scale: 1.08 },
  { id: 'xl', label: 'كبير جدًا', scale: 1.16 },
];

export function getFontScale() {
  if (!isBrowser) return 'md';
  try {
    const v = localStorage.getItem(FS_KEY);
    return FONT_SCALES.some((f) => f.id === v) ? v : 'md';
  } catch {
    return 'md';
  }
}

export function applyFontScale(id) {
  if (!isBrowser) return;
  const pref = FONT_SCALES.find((f) => f.id === id) || FONT_SCALES[1];
  document.documentElement.style.fontSize = `${16 * pref.scale}px`;
  document.documentElement.setAttribute('data-fs', pref.id);
}

export function setFontScale(id) {
  if (!isBrowser) return;
  try {
    localStorage.setItem(FS_KEY, id);
  } catch {}
  applyFontScale(id);
}


