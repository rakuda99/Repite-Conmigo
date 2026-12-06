/* =========================================================================
   lesson.js — deterministic lesson generator (10 exercises from 8 cards).
   Pure functions + seeded RNG: the same unit+lesson always produces the same
   lesson, so retries and resumes are stable.
   ========================================================================= */

import { srsKey, QUALITY } from './srs';
import { calculateSimilarity } from './levenshtein';

/* ---------------- seeded RNG ---------------- */
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(a) {
  let t = a >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffleWith = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

/* ---------------- exercise types ---------------- */
export const TYPES = {
  MC_ES_AR: 'mc_es_ar', // show Spanish → choose Arabic
  MC_AR_ES: 'mc_ar_es', // show Arabic  → choose Spanish
  LISTEN: 'listen_mc', // hear Spanish → choose Arabic
  ORDER: 'order', // build the sentence (phrases)
  TYPING: 'typing', // produce the Spanish (recall)
};

const todayStr = () => new Date().toISOString().slice(0, 10);

function cardStats(card, srsCards) {
  const st = srsCards[card.key];
  if (!st) return { seen: false, box: 0, due: '9999-12-31', n: 0, bad: 0, errRate: 0 };
  const n = st.n || 0;
  return {
    seen: n > 0,
    box: st.b || 1,
    due: st.due || '9999-12-31',
    n,
    bad: st.bad || 0,
    errRate: n ? (st.bad || 0) / n : 0,
  };
}

function chooseType(card, stats, rng) {
  const isPhrase = card.es.trim().split(/\s+/).length >= 3;
  const r = rng();
  if (isPhrase) return r < 0.55 ? TYPES.ORDER : r < 0.8 ? TYPES.MC_AR_ES : TYPES.TYPING;
  if (!stats.seen || stats.box <= 1) return r < 0.6 ? TYPES.MC_ES_AR : TYPES.LISTEN;
  if (stats.box === 2) return r < 0.25 ? TYPES.LISTEN : r < 0.6 ? TYPES.MC_ES_AR : r < 0.85 ? TYPES.MC_AR_ES : TYPES.TYPING;
  return r < 0.22 ? TYPES.LISTEN : r < 0.55 ? TYPES.TYPING : r < 0.8 ? TYPES.MC_AR_ES : TYPES.MC_ES_AR;
}

function buildOptions(card, type, pool, rng) {
  const useSpanish = type === TYPES.MC_AR_ES;
  const answer = useSpanish ? card.es : card.ar;
  const seen = new Set([answer]);
  const options = [answer];

  const candidates = shuffleWith(
    pool.filter((c) => c.key !== card.key).map((c) => (useSpanish ? c.es : c.ar)),
    rng
  );
  for (const c of candidates) {
    if (options.length >= 4) break;
    if (!c || seen.has(c)) continue;
    seen.add(c);
    options.push(c);
  }
  return shuffleWith(options, rng);
}

function makeExercise(card, type, pool, rng, idx) {
  const needsOptions = type === TYPES.LISTEN || type === TYPES.MC_ES_AR || type === TYPES.MC_AR_ES;
  const options = needsOptions ? buildOptions(card, type, pool, rng) : [];
  const promptArabic = type === TYPES.MC_AR_ES || type === TYPES.TYPING;

  return {
    id: `${card.key}:${idx}`,
    key: card.key,
    es: card.es,
    ar: card.ar,
    type,
    options,
    prompt: promptArabic ? card.ar : card.es,
    answer: promptArabic ? card.es : card.ar,
    words: card.es.split(/\s+/),
  };
}

/**
 * Build one lesson for a unit.
 * @returns {{seed:number, exercises:Array, size:number}}
 */
export function buildLesson(unit, lessonIndex, srs, size = 10) {
  const srsCards = srs?.cards || {};
  const lessonDef = unit?.lessons?.[lessonIndex];
  const cards = lessonDef?.items
    ? lessonDef.items
        .map((i) => ({ key: srsKey(i.es), es: i.es, ar: i.ar, deckId: unit?.id }))
        .filter((c) => c.key)
    : unit?.cards || [];
  const seed = hashSeed(`${unit?.id || 'unit'}:${lessonIndex}`);
  const rng = mulberry32(seed);
  const today = todayStr();

  const isReview = lessonDef?.isReview === true;

  const withStats = cards.map((c) => ({ card: c, st: cardStats(c, srsCards) }));
  const poolNew = shuffleWith(withStats.filter((x) => !x.st.seen), rng);
  const poolDue = shuffleWith(withStats.filter((x) => x.st.seen && x.st.due <= today), rng).sort(
    (a, b) => String(a.st.due).localeCompare(String(b.st.due))
  );
  const poolWeak = shuffleWith(withStats.filter((x) => x.st.seen && (x.st.box <= 2 || x.st.errRate >= 0.4)), rng).sort(
    (a, b) => b.st.errRate - a.st.errRate || (a.st.box || 0) - (b.st.box || 0)
  );
  const poolStrong = shuffleWith(withStats.filter((x) => x.st.seen && x.st.box >= 3), rng);

  const wanted = isReview ? { new: 0, due: 4, weak: 4 } : { new: 3, due: 3, weak: 2 };
  const selected = [];

  const takeFrom = (bucket, n) => {
    let remaining = n;
    for (const entry of bucket) {
      if (remaining <= 0) break;
      if (selected.some((s) => s.card.key === entry.card.key)) continue;
      selected.push(entry);
      remaining -= 1;
    }
    return remaining;
  };

  let deficit = takeFrom(poolNew, wanted.new);
  deficit = takeFrom(poolDue, wanted.due + deficit);
  deficit = takeFrom(poolWeak, wanted.weak + deficit);
  deficit = takeFrom(poolStrong, deficit);
  while (selected.length < 8 && selected.length < withStats.length) {
    const remaining = withStats.filter((x) => !selected.some((s) => s.card.key === x.card.key));
    if (!remaining.length) break;
    selected.push(remaining[0]);
  }

  /* weakest first for reinforcement, strongest candidates later in the list */
  const weakestTwo = [...selected].sort((a, b) => b.st.errRate - a.st.errRate).slice(0, 2);
  const base = [...selected];
  const pool = cards;

  const exercises = [];

  /* positions 1-2: due/weak warm-up (no new material in the first 30 seconds) */
  const warm = [...base].sort((a, b) => (a.st.seen === b.st.seen ? b.st.errRate - a.st.errRate : a.st.seen ? -1 : 1));
  const ordered = [...warm.filter((x) => x.st.seen), ...warm.filter((x) => !x.st.seen)];

  ordered.forEach((entry, i) => {
    const type = chooseType(entry.card, entry.st, rng);
    exercises.push(makeExercise(entry.card, type, pool, rng, i));
  });

  /* reinforcement: two weakest cards, different type, fixed positions 7 and 9 */
  weakestTwo.forEach((entry, n) => {
    const usedTypes = new Set(exercises.filter((e) => e.key === entry.card.key).map((e) => e.type));
    let type = chooseType(entry.card, entry.st, rng);
    for (let k = 0; k < 4 && usedTypes.has(type); k += 1) {
      type = type === TYPES.MC_ES_AR ? TYPES.LISTEN : type === TYPES.LISTEN ? TYPES.MC_AR_ES : TYPES.MC_ES_AR;
    }
    const ex = makeExercise(entry.card, type, pool, rng, 100 + n);
    const pos = n === 0 ? 7 : 9;
    exercises.splice(Math.min(pos, exercises.length), 0, ex);
  });

  /* trim / pad to the requested size, never adjacent duplicates */
  let final = [];
  for (const ex of exercises) {
    const prev = final[final.length - 1];
    if (prev && prev.key === ex.key && prev.type === ex.type) continue;
    final.push(ex);
  }
  if (final.length > size) final = final.slice(0, size);

  return { seed, size: final.length, exercises: final };
}

/** Unit test: 12 exercises sampled across the whole unit, due/weak first. */
export function buildTest(unit, srs, size = 12) {
  const srsCards = srs?.cards || {};
  const seed = hashSeed(`${unit?.id || 'unit'}:test`);
  const rng = mulberry32(seed);
  const cards = unit?.cards || [];
  const pool = cards;

  const withStats = cards.map((c) => ({ card: c, st: cardStats(c, srsCards) }));
  const ordered = shuffleWith(withStats, rng).sort((a, b) => {
    const score = (x) => (x.st.seen ? 2 : 0) + (x.st.box <= 2 ? 3 : 0) + x.st.errRate * 4;
    return score(b) - score(a);
  });

  const exercises = [];
  const limit = Math.min(size, ordered.length);
  for (let i = 0; i < limit; i += 1) {
    const entry = ordered[i % ordered.length];
    const type = chooseType(entry.card, entry.st, rng);
    exercises.push(makeExercise(entry.card, type, pool, rng, i));
  }
  return { seed, size: exercises.length, exercises };
}

/**
 * Checkpoint: cumulative review of every unit up to (and including) `unitIndex`.
 * This is the spaced-repetition gate between units — old material must come back.
 */
export function buildCheckpoint(units, unitIndex, srs, size = 12) {
  const srsCards = srs?.cards || {};
  const covered = (units || []).slice(0, unitIndex + 1).filter((u) => u.isPlan);
  const seed = hashSeed(`checkpoint:${unitIndex}`);
  const rng = mulberry32(seed);

  const pool = covered.flatMap((u) => u.cards || []);
  if (!pool.length) return { seed, size: 0, exercises: [] };

  const withStats = pool.map((c) => ({ card: c, st: cardStats(c, srsCards) }));
  const ordered = shuffleWith(withStats, rng).sort((a, b) => {
    const score = (x) => (x.st.seen ? 1 : 0) + (x.st.box <= 2 ? 4 : 0) + x.st.errRate * 5;
    return score(b) - score(a);
  });

  const exercises = [];
  const seen = new Set();
  for (const entry of ordered) {
    if (exercises.length >= size) break;
    if (seen.has(entry.card.key)) continue;
    seen.add(entry.card.key);
    exercises.push(makeExercise(entry.card, chooseType(entry.card, entry.st, rng), pool, rng, exercises.length));
  }

  return { seed, size: exercises.length, exercises };
}

/* ---------------- grading ---------------- */
const normalizeText = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:'"()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 0..100 similarity between the expected Spanish and what the learner wrote. */
export function similarityFor(exercise, answer) {
  if (!exercise) return 0;
  return calculateSimilarity(normalizeText(exercise.es), normalizeText(answer));
}

export function isCorrect(exercise, answer) {
  if (!exercise) return false;
  if (exercise.type === TYPES.ORDER) {
    return normalizeText(answer) === normalizeText(exercise.es);
  }
  if (exercise.type === TYPES.TYPING) {
    return similarityFor(exercise, answer) >= 85;
  }
  return String(answer || '').trim() === String(exercise.answer || '').trim();
}

/** Map an exercise result to the existing SRS quality scale. */
export function qualityFor(exercise, correct, almostCorrect = false) {
  if (exercise?.type === TYPES.LISTEN) return correct ? QUALITY.EASY : QUALITY.HARD;
  if (exercise?.type === TYPES.ORDER) return correct ? QUALITY.EASY : almostCorrect ? QUALITY.HARD : QUALITY.AGAIN;
  if (exercise?.type === TYPES.TYPING) return correct ? QUALITY.EASY : almostCorrect ? QUALITY.HARD : QUALITY.AGAIN;
  return correct ? QUALITY.GOOD : QUALITY.AGAIN;
}

export const srsKeyOf = (exercise) => srsKey(exercise?.es || '');
