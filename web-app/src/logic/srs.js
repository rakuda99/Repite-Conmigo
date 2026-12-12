/* =========================================================================
   srs.js — Leitner spaced-repetition engine (pure logic, no React)
   -------------------------------------------------------------------------
   Contract:
   • All data in localStorage["repite_srs_v1"] — additive key, never touches
     the deck schema, so sync and legacy builds are unaffected.
   • Every function is safe to call with corrupt/missing storage.
   • Global event "repite_progress_updated" fires after committed writes.
   ========================================================================= */

const KEY = 'repite_srs_v1';
const EVENT = 'repite_progress_updated';
const VERSION = 1;

/* Box → interval in days after a "good" rating */
const INTERVAL_GOOD = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 16 };
/* Box → interval in days after an "easy" rating */
const INTERVAL_EASY = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };
/* Max cards kept before LRU pruning (protects the ~5 MB quota) */
const MAX_CARDS = 20000;

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';

/* ---------------- dates (local, never UTC) ---------------- */
export const ymd = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const today = () => ymd();

export const parseYmd = (s) => {
  const [y, m, d] = String(s || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
};

export const addDays = (dateStr, n) => {
  const d = parseYmd(dateStr);
  d.setDate(d.getDate() + n);
  return ymd(d);
};

/* ---------------- key normalisation ----------------
   Must stay in sync with storage.js / useSync sentence keys so that a future
   "embed srs into card objects" migration is a straight join on this value. */
export const srsKey = (raw) =>
  String(raw || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/* ---------------- state ---------------- */
const emptyState = () => ({
  v: VERSION,
  cards: {},
  days: {},
  streak: { c: 0, last: '', best: 0 },
  goal: 20,
  totals: { r: 0 },
  freeze: { tokens: 1, lastUsed: null },
});

let cache = null;

/** Used by cloud sync after it replaces the stored payload. */
export function invalidateSrsCache() {
  cache = null;
}
let writeTimer = null;
let writesDisabled = false;

const clone = (o) => JSON.parse(JSON.stringify(o));

function normalize(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base, ...raw };
  out.cards = raw.cards && typeof raw.cards === 'object' ? raw.cards : {};
  out.days = raw.days && typeof raw.days === 'object' ? raw.days : {};
  out.streak = { ...base.streak, ...(raw.streak || {}) };
  out.totals = { ...base.totals, ...(raw.totals || {}) };
  out.freeze = { ...base.freeze, ...(raw.freeze || {}) };
  out.goal = Number(raw.goal) > 0 ? Math.min(200, Math.max(5, Math.round(Number(raw.goal)))) : 20;
  return out;
}

export function readSrs() {
  if (cache) return cache;
  if (!isBrowser) return (cache = emptyState());
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return (cache = emptyState());
    const parsed = JSON.parse(raw);
    if (parsed && parsed.v > VERSION) {
      // Future schema: keep the data readable, refuse to mutate it.
      writesDisabled = true;
      return (cache = normalize(parsed));
    }
    return (cache = normalize(parsed));
  } catch (e) {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) localStorage.setItem(KEY + '.bak', raw);
      localStorage.removeItem(KEY);
    } catch (_) {}
    return (cache = emptyState());
  }
}

function persistNow() {
  if (!isBrowser || !cache || writesDisabled) return;
  try {
    /* LRU prune if the store grew too large */
    const keys = Object.keys(cache.cards);
    if (keys.length > MAX_CARDS) {
      keys
        .sort((a, b) => String(cache.cards[a].last || '').localeCompare(String(cache.cards[b].last || '')))
        .slice(0, keys.length - MAX_CARDS)
        .forEach((k) => delete cache.cards[k]);
    }
    /* Trim day history older than 400 days */
    const cutoff = addDays(today(), -400);
    Object.keys(cache.days).forEach((d) => {
      if (d < cutoff) delete cache.days[d];
    });
    localStorage.setItem(KEY, JSON.stringify(cache));
    window.dispatchEvent(new CustomEvent(EVENT, { detail: getMetrics() }));
  } catch (e) {
    if (String(e && e.name) === 'QuotaExceededError') {
      /* one prune attempt, then stop writing for this session */
      Object.keys(cache.days)
        .sort()
        .slice(0, Math.max(1, Math.floor(Object.keys(cache.days).length / 2)))
        .forEach((d) => delete cache.days[d]);
      try {
        localStorage.setItem(KEY, JSON.stringify(cache));
        return;
      } catch (_) {
        writesDisabled = true;
      }
    } else {
      console.warn('SRS write failed', e);
    }
  }
}

export function saveSrs() {
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    persistNow();
  }, 400);
}

/** Force an immediate, synchronous commit (used before navigating away). */
export function flushSrs() {
  if (writeTimer) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  persistNow();
}

/* ---------------- rating ---------------- */
export const QUALITY = { AGAIN: 0, HARD: 1, GOOD: 2, EASY: 3 };

function ensureCard(state, key, meta) {
  const t = today();
  if (!state.cards[key]) {
    state.cards[key] = {
      b: 1,
      due: t,
      n: 0,
      ok: 0,
      bad: 0,
      ef: 2.5, // SM-2 readiness (unused by Leitner)
      ivl: 0, // SM-2 readiness (unused by Leitner)
      last: '',
      first: new Date().toISOString(),
      es: meta && meta.es ? String(meta.es) : key,
      ar: meta && meta.ar ? String(meta.ar) : '',
    };
  }
  return state.cards[key];
}

function bumpStreak(state) {
  const t = today();
  const st = state.streak;
  if (st.last === t) return;
  const yesterday = addDays(t, -1);

  if (st.last === yesterday) {
    st.c = (Number(st.c) || 0) + 1;
  } else if (st.last && Number(state.freeze?.tokens) > 0) {
    /* one missed day is forgiven — the streak survives instead of restarting */
    state.freeze.tokens = Number(state.freeze.tokens) - 1;
    state.freeze.lastUsed = t;
    st.c = Math.max(1, Number(st.c) || 0);
  } else {
    st.c = 1;
  }
  st.last = t;
  st.best = Math.max(Number(st.best) || 0, st.c);
}

export function getFreezeTokens() {
  const s = readSrs();
  return Number(s.freeze?.tokens) || 0;
}

/** Grant a freeze token (max 2 banked). Used by the all-quests-complete reward. */
export function grantFreezeToken() {
  const s = readSrs();
  const tokens = Math.min(2, (Number(s.freeze?.tokens) || 0) + 1);
  s.freeze = { ...(s.freeze || {}), tokens };
  saveSrs();
  flushSrs();
  return tokens;
}

/**
 * Record one review.
 * @param {string} rawKey  Spanish text
 * @param {0|1|2|3} quality 0 again · 1 hard · 2 good · 3 easy
 * @param {{es?:string, ar?:string, deckId?:string}} meta
 * @returns {{key:string, quality:number, box:number, due:string, undo:object}|null}
 */
export function rate(rawKey, quality, meta = {}) {
  const key = srsKey(rawKey);
  if (!key) return null;
  const state = readSrs();
  const t = today();

  const undo = {
    card: state.cards[key] ? clone(state.cards[key]) : null,
    day: state.days[t] ? clone(state.days[t]) : null,
    streak: clone(state.streak),
    totals: clone(state.totals),
  };

  const card = ensureCard(state, key, meta);
  const q = Math.min(3, Math.max(0, Number(quality) || 0));

  let box = card.b;
  let due;
  if (q === QUALITY.AGAIN) {
    box = 1;
    due = t; // due again today → re-queued in-session
  } else if (q === QUALITY.HARD) {
    box = Math.max(1, card.b);
    due = addDays(t, INTERVAL_GOOD[box]);
  } else if (q === QUALITY.GOOD) {
    box = Math.min(5, card.b + 1);
    due = addDays(t, INTERVAL_GOOD[box]);
  } else {
    box = Math.min(5, card.b + 2);
    due = addDays(t, INTERVAL_EASY[box]);
  }

  const isNew = card.n === 0;
  card.b = box;
  card.due = due;
  card.n += 1;
  if (q >= 2) card.ok += 1;
  else card.bad += 1;
  card.last = new Date().toISOString();
  card.ivl = Math.max(0, Math.round((parseYmd(due) - parseYmd(t)) / 86400000));
  card.ef = Math.max(1.3, Math.min(3.0, (Number(card.ef) || 2.5) + (q === 0 ? -0.2 : q === 1 ? -0.05 : 0.05)));
  if (meta.es) card.es = String(meta.es);
  if (meta.ar) card.ar = String(meta.ar);
  if (meta.deckId) card.deckId = String(meta.deckId);

  const day = state.days[t] || (state.days[t] = { r: 0, s: 0, w: 0 });
  day.r += 1;
  if (isNew) day.w += 1;

  state.totals.r = (Number(state.totals.r) || 0) + 1;
  bumpStreak(state);

  saveSrs();
  return { key, quality: q, box, due, undo };
}

/** Restore the snapshot returned by rate() — used by the study Undo button. */
export function undoRate(snapshot) {
  if (!snapshot) return false;
  const state = readSrs();
  const t = today();
  const key = snapshot.key;

  if (snapshot.undo.card) state.cards[key] = snapshot.undo.card;
  else delete state.cards[key];

  if (snapshot.undo.day) state.days[t] = snapshot.undo.day;
  else delete state.days[t];

  state.streak = snapshot.undo.streak;
  state.totals = snapshot.undo.totals;
  saveSrs();
  return true;
}

export function addStudySeconds(seconds) {
  const s = Math.round(Number(seconds) || 0);
  if (s <= 0) return;
  const state = readSrs();
  const day = state.days[today()] || (state.days[today()] = { r: 0, s: 0, w: 0 });
  day.s += s;
  saveSrs();
}

export function setGoal(n) {
  const state = readSrs();
  state.goal = Math.min(200, Math.max(5, Math.round(Number(n) || 20)));
  saveSrs();
  flushSrs();
}

export function getGoal() {
  return readSrs().goal;
}

/* ---------------- queries ---------------- */
export function getCard(rawKey) {
  const k = srsKey(rawKey);
  return readSrs().cards[k] || null;
}

export function dueKeys(limit = 0) {
  const state = readSrs();
  const t = today();
  const out = Object.entries(state.cards)
    .filter(([, c]) => c && c.due <= t)
    .sort((a, b) => String(a[1].due).localeCompare(String(b[1].due)) || (a[1].b || 0) - (b[1].b || 0));
  return (limit > 0 ? out.slice(0, limit) : out).map(([key, c]) => ({
    key,
    es: c.es || key,
    ar: c.ar || '',
    box: c.b || 1,
  }));
}

export function getMetrics() {
  const state = readSrs();
  const t = today();
  const cards = Object.values(state.cards).filter(Boolean);

  const seen = cards.filter((c) => (c.n || 0) > 0);
  const learned = cards.filter((c) => (c.b || 1) >= 3);
  const due = cards.filter((c) => c.due <= t).length;

  const ok = cards.reduce((a, c) => a + (c.ok || 0), 0);
  const bad = cards.reduce((a, c) => a + (c.bad || 0), 0);
  const totalAnswers = ok + bad;

  const day = state.days[t] || { r: 0, s: 0, w: 0 };
  const goal = state.goal || 20;

  return {
    totalCards: cards.length,
    seen: seen.length,
    learned: learned.length,
    due,
    reviewsTotal: Number(state.totals.r) || 0,
    reviewsToday: day.r || 0,
    newToday: day.w || 0,
    secondsToday: day.s || 0,
    goal,
    goalPct: Math.min(100, Math.round(((day.r || 0) / goal) * 100)),
    accuracy: totalAnswers ? Math.round((ok / totalAnswers) * 100) : 0,
    streak: state.streak.c || 0,
    bestStreak: state.streak.best || 0,
    activeDays: Object.keys(state.days).length,
    writesDisabled,
  };
}

/** Last n days, oldest → newest. */
export function weekSeries(n = 7) {
  const state = readSrs();
  const out = [];
  const labels = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  for (let i = n - 1; i >= 0; i -= 1) {
    const dateStr = addDays(today(), -i);
    const d = parseYmd(dateStr);
    out.push({
      date: dateStr,
      label: labels[d.getDay()],
      value: (state.days[dateStr] && state.days[dateStr].r) || 0,
      isToday: i === 0,
    });
  }
  return out;
}

export function weakestWords(limit = 5) {
  const state = readSrs();
  return Object.entries(state.cards)
    .filter(([, c]) => c && (c.bad || 0) > 0 && (c.n || 0) >= 2)
    .map(([key, c]) => ({
      key,
      es: c.es || key,
      ar: c.ar || '',
      box: c.b || 1,
      bad: c.bad || 0,
      n: c.n || 0,
      errorRate: (c.bad || 0) / Math.max(1, c.n || 1),
    }))
    .sort((a, b) => b.errorRate - a.errorRate || b.bad - a.bad)
    .slice(0, limit);
}

/** Cards already due, joined with the deck so the session can render them. */
export function dueSession(limit = 20) {
  return dueKeys(limit).map((c) => ({ key: c.key, es: c.es, ar: c.ar, item: { es: c.es, ar: c.ar } }));
}

export function resetSrs() {
  if (!isBrowser) return;
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  cache = emptyState();
  writesDisabled = false;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: getMetrics() }));
}

/** For export/import in Settings → Data. */
export function exportSrs() {
  return clone(readSrs());
}

export function importSrs(payload) {
  if (!payload || typeof payload !== 'object' || !payload.cards) return false;
  cache = normalize(payload);
  flushSrs();
  return true;
}

export const SRS_EVENT = EVENT;
export const SRS_STORAGE_KEY = KEY;

