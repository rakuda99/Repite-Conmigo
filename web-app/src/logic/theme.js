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
  } catch (e) {}
  return 'system';
}

function systemIsDark() {
  if (!isBrowser || !window.matchMedia) return false;
  try {
    return window.matchMedia(DARK_QUERY).matches;
  } catch (e) {
    return false;
  }
}

function paint(isDark) {
  if (!isBrowser) return;
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#0b1115' : '#f2f6f7');
  try {
    window.dispatchEvent(new CustomEvent('repite_theme', { detail: { isDark } }));
  } catch (e) {}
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
  } catch (e) {}
  applyTheme(pref);
}

/** Applies stored preference and keeps "system" in sync with OS changes. */
export function initTheme() {
  if (!isBrowser) return () => {};
  const pref = getThemePref();
  applyTheme(pref);

  let mql = null;
  const onChange = () => {
    if (getThemePref() === 'system') applyTheme('system');
  };

  try {
    mql = window.matchMedia(DARK_QUERY);
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else if (mql.addListener) mql.addListener(onChange);
  } catch (e) {}

  return () => {
    try {
      if (mql && mql.removeEventListener) mql.removeEventListener('change', onChange);
      else if (mql && mql.removeListener) mql.removeListener(onChange);
    } catch (e) {}
  };
}

export const THEME_KEY = KEY;
