/* =========================================================================
   xp.js — XP, combo, levels. Display-only economy derived from real activity.
   One counter in the UI; XP is a view over the same events as the review goal.
   ========================================================================= */

const KEY = 'repite_xp_v1';
export const XP_EVENT = 'repite_xp_updated';

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
let cache = null;

/** Used by cloud sync after it replaces the stored payload. */
export function invalidateXpCache() {
  cache = null;
}

const day = () => new Date().toISOString().slice(0, 10);

const base = () => ({ v: 1, total: 0, days: {}, bestCombo: 0 });

function normalize(raw) {
  const b = base();
  if (!raw || typeof raw !== 'object') return b;
  return {
    v: 1,
    total: Math.max(0, Number(raw.total) || 0),
    days: raw.days && typeof raw.days === 'object' ? raw.days : {},
    bestCombo: Math.max(0, Number(raw.bestCombo) || 0),
  };
}

export function readXP() {
  if (cache) return cache;
  if (!isBrowser) return (cache = base());
  try {
    const raw = localStorage.getItem(KEY);
    cache = normalize(raw ? JSON.parse(raw) : null);
  } catch (e) {
    cache = base();
  }
  return cache;
}

function persist() {
  if (!isBrowser || !cache) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch (e) {}
  try {
    window.dispatchEvent(new CustomEvent(XP_EVENT, { detail: getXPInfo() }));
  } catch (e) {}
}

/* ---------------- levels ---------------- */
export const xpToNext = (level) => 100 + 40 * (level - 1);

export function levelFromTotal(total) {
  let level = 1;
  let remaining = Math.max(0, Number(total) || 0);
  while (remaining >= xpToNext(level) && level < 99) {
    remaining -= xpToNext(level);
    level += 1;
  }
  return { level, into: remaining, need: xpToNext(level), pct: Math.round((remaining / xpToNext(level)) * 100) };
}

/* ---------------- awards ---------------- */
export const XP = {
  correct: 10,
  wrong: 2,
  lessonDone: 20,
  perfect: 15,
  firstTime: 10,
  checkpoint: 30,
  unitTest: 60,
};

export function comboBonus(streak) {
  return Math.min(10, 2 * Math.max(0, Number(streak) - 2));
}

/** Award XP and bump the combo tracker. Returns the amount actually added. */
export function awardXP(amount, { combo = 0 } = {}) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  if (!n) return 0;
  const s = readXP();
  const d = day();
  const entry = s.days[d] || (s.days[d] = { xp: 0, ex: 0 });
  entry.xp += n;
  s.total += n;
  if (combo > (s.bestCombo || 0)) s.bestCombo = combo;
  persist();
  return n;
}

export function noteExercise(correct = false) {
  const s = readXP();
  const d = day();
  const entry = s.days[d] || (s.days[d] = { xp: 0, ex: 0, ok: 0 });
  entry.ex = (entry.ex || 0) + 1;
  if (correct) entry.ok = (entry.ok || 0) + 1;
  persist();
}

export function todayStats() {
  const s = readXP();
  const d = day();
  const e = s.days[d] || { xp: 0, ex: 0, ok: 0 };
  return {
    xp: e.xp || 0,
    exercises: e.ex || 0,
    correct: e.ok || 0,
    accuracy: e.ex ? Math.round(((e.ok || 0) / e.ex) * 100) : 0,
  };
}

export function getXPInfo() {
  const s = readXP();
  const d = day();
  const todayXP = (s.days[d] && s.days[d].xp) || 0;
  const todayExercises = (s.days[d] && s.days[d].ex) || 0;
  const lvl = levelFromTotal(s.total);
  return {
    total: s.total,
    todayXP,
    todayExercises,
    bestCombo: s.bestCombo || 0,
    ...lvl,
  };
}

/** Stars for a lesson result: 3 = perfect, 2 = >=80%, 1 = >=60%. */
export function starsFor(accuracy) {
  if (accuracy >= 100) return 3;
  if (accuracy >= 80) return 2;
  if (accuracy >= 60) return 1;
  return 0;
}

export const XP_KEY = KEY;

