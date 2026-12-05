/* =========================================================================
   prefs.js — single source of truth for reader/audio preferences.
   All values are additive localStorage keys, safe to delete at any time.
   ========================================================================= */

const KEY = 'repite_prefs_v1';
export const PREFS_EVENT = 'repite_prefs_updated';

export const SPEEDS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
export const PAUSES = [0, 1000, 2000, 3000, 5000];

const DEFAULTS = {
  v: 1,
  translationVisible: true, // 👁 / 🙈
  speed: 1.0, // one of SPEEDS
  pauseMs: 0, // pause between sentences
  readMode: 'continuous', // 'continuous' | 'manual'
  voiceIndex: null, // Capacitor TTS voice index
  voiceURI: null, // Web Speech voice URI
  voiceName: '', // display only
  beginnerMode: false,
  largeText: false, // accessibility: bigger reading text
};

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
let cache = null;

function normalize(raw) {
  const base = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base, ...raw };
  out.translationVisible = raw.translationVisible !== false;
  out.speed = SPEEDS.includes(Number(raw.speed)) ? Number(raw.speed) : 1.0;
  out.pauseMs = PAUSES.includes(Number(raw.pauseMs)) ? Number(raw.pauseMs) : 0;
  out.readMode = raw.readMode === 'manual' ? 'manual' : 'continuous';
  out.beginnerMode = Boolean(raw.beginnerMode);
  out.largeText = Boolean(raw.largeText);
  return out;
}

export function readPrefs() {
  if (cache) return cache;
  if (!isBrowser) return (cache = { ...DEFAULTS });
  try {
    const raw = localStorage.getItem(KEY);
    cache = normalize(raw ? JSON.parse(raw) : null);
  } catch (e) {
    // keep the corrupt bytes, start clean
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) localStorage.setItem(`${KEY}.bak`, raw);
    } catch (_) {}
    cache = { ...DEFAULTS };
  }
  return cache;
}

export function getPrefs() {
  return readPrefs();
}

export function getPref(name, fallback) {
  const p = readPrefs();
  return p[name] === undefined ? fallback : p[name];
}

export function setPref(name, value) {
  const next = normalize({ ...readPrefs(), [name]: value });
  cache = next;
  if (!isBrowser) return next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    console.warn('prefs write failed', e);
  }
  try {
    window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: next }));
  } catch (e) {}
  return next;
}

export function patchPrefs(patch) {
  let next = { ...readPrefs() };
  Object.entries(patch || {}).forEach(([k, v]) => {
    next[k] = v;
  });
  next = normalize(next);
  cache = next;
  if (!isBrowser) return next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {}
  try {
    window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: next }));
  } catch (e) {}
  return next;
}

export function toggleTranslation() {
  return setPref('translationVisible', !readPrefs().translationVisible);
}

/** One-tap beginner profile: translation on, 0.75x, 3s pause, larger text. */
export function enableBeginnerMode() {
  return patchPrefs({ beginnerMode: true, translationVisible: true, speed: 0.75, pauseMs: 3000, largeText: true });
}

export function disableBeginnerMode() {
  return patchPrefs({ beginnerMode: false });
}

export const PREFS_KEY = KEY;
export const PREFS_DEFAULTS = DEFAULTS;
