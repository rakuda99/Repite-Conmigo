/* =========================================================================
   lesson.js — deterministic lesson generator (10 exercises from 8 cards).
   Pure functions + seeded RNG: the same unit+lesson always produces the same
   lesson, so retries and resumes are stable.
   ========================================================================= */

import { srsKey, QUALITY } from './srs';
import { calculateSimilarity } from './levenshtein';
import { emojiFor } from '../data/wordEmoji';
import { photoFor } from '../data/wordPhotos';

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


/* ---------------- exercise types ---------------- */
export const TYPES = {
  MC_ES_AR: 'mc_es_ar', // show Spanish → choose Arabic
  MC_AR_ES: 'mc_ar_es', // show Arabic  → choose Spanish
  LISTEN: 'listen_mc', // hear Spanish → choose Arabic
  ORDER: 'order', // build the sentence (phrases)
  TYPING: 'typing', // produce the Spanish (recall)
  CLOZE: 'cloze', // fill in the missing word
  IMAGE: 'image_mc', // which picture is this word?
  MATCH: 'match', // match 4 Spanish words with their meanings
  AR_ORDER: 'ar_order', // rebuild the Arabic translation from word chips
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

function chooseType(card, stats, rng, pool = []) {
  const words = card.es.trim().split(/\s+/).filter(Boolean);
  const isPhrase = words.length >= 3;
  const r = rng();
  const pick = (pairs) => {
    let acc = 0;
    for (const [type, weight] of pairs) {
      acc += weight;
      if (r < acc) return type;
    }
    return pairs[pairs.length - 1][0];
  };

  /* IMAGE needs three distinct pictures from the pool, otherwise it would render
     fewer than three choices */
  const imageSafe = () => {
    /* a real photo makes the question unambiguous on its own */
    const answerPhoto = photoFor(card.es);
    if (answerPhoto) {
      const others = new Set(
        pool
          .filter((c) => c && c.key !== card.key)
          .map((c) => photoFor(c.es))
          .filter((p) => p && p !== answerPhoto)
      );
      if (others.size >= 2) return true;
    }
    const answerEmoji = emojiFor(card.es, card.deckId || '');
    if (!answerEmoji) return false;
    const seen = new Set([answerEmoji]);
    for (const other of pool) {
      if (!other || other.key === card.key) continue;
      const e = emojiFor(other.es, other.deckId || '');
      if (!e) continue;
      /* the same picture must not stand for two different words, otherwise the
         question has more than one right answer (e.g. hola / adiós both 👋) */
      if (e === answerEmoji) return false;
      seen.add(e);
      if (seen.size >= 3) return true;
    }
    return false;
  };
  const safe = (type) => (type === TYPES.IMAGE && !imageSafe() ? TYPES.MC_ES_AR : type);

  /* «أكمل الفراغ» and «رتّب الجملة» need a real sentence: a single word would
     leave a blank with no context («____» means nothing). */
  if (isPhrase) {
    return pick([
      [TYPES.ORDER, 0.28],
      [TYPES.AR_ORDER, 0.24],
      [TYPES.CLOZE, 0.2],
      [TYPES.MC_AR_ES, 0.16],
      [TYPES.TYPING, 0.12],
    ]);
  }

  /* two-word items («con permiso») can take a cloze because one word stays
     visible as context; a single word never can */
  if (words.length === 2) {
    if (!stats.seen || stats.box <= 1) return pick([[TYPES.MC_ES_AR, 0.55], [TYPES.LISTEN, 0.45]]);
    if (stats.box === 2) {
      return pick([
        [TYPES.LISTEN, 0.18],
        [TYPES.AR_ORDER, 0.24],
        [TYPES.MC_ES_AR, 0.24],
        [TYPES.MC_AR_ES, 0.2],
        [TYPES.CLOZE, 0.14],
      ]);
    }
    return pick([
      [TYPES.LISTEN, 0.18],
      [TYPES.AR_ORDER, 0.24],
      [TYPES.CLOZE, 0.18],
      [TYPES.MC_AR_ES, 0.2],
      [TYPES.TYPING, 0.2],
    ]);
  }

  if (!stats.seen || stats.box <= 1) {
    return pick([
      [TYPES.MC_ES_AR, 0.55],
      [TYPES.LISTEN, 0.45],
    ]);
  }
  if (stats.box === 2) {
    return safe(
      pick([
        [TYPES.LISTEN, 0.18],
        [TYPES.IMAGE, 0.18],
        [TYPES.MC_ES_AR, 0.24],
        [TYPES.MC_AR_ES, 0.2],
        [TYPES.TYPING, 0.2],
      ])
    );
  }
  return safe(
    pick([
      [TYPES.LISTEN, 0.16],
      [TYPES.IMAGE, 0.16],
      [TYPES.TYPING, 0.28],
      [TYPES.MC_AR_ES, 0.24],
      [TYPES.MC_ES_AR, 0.16],
    ])
  );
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
  const needsOptions =
    type === TYPES.LISTEN ||
    type === TYPES.MC_ES_AR ||
    type === TYPES.MC_AR_ES ||
    type === TYPES.CLOZE;
  const options = needsOptions ? buildOptions(card, type, pool, rng) : [];
  /* word-order asks the learner to BUILD the Spanish sentence from its Arabic
     meaning — showing the Spanish prompt would hand over the answer */
  const promptArabic =
    type === TYPES.MC_AR_ES || type === TYPES.TYPING || type === TYPES.ORDER;

  /* Arabic word bank: the learner rebuilds the translation from chips */
  if (type === TYPES.AR_ORDER) {
    /* the glossary sometimes carries a clarification in brackets —
       «مساء الخير (بعد الظهر)» — which is not part of the sentence the learner
       has to rebuild, so the bank uses the clean sentence */
    const arWords = cleanArabicWords(card.ar);
    const distractors = [];
    for (const other of shuffleWith(pool.filter((c) => c.key !== card.key), rng)) {
      for (const w of cleanArabicWords(other.ar)) {
        if (!w || arWords.includes(w)) continue;
        if (distractors.some((d) => d === w)) continue;
        distractors.push(w);
        if (distractors.length >= 2) break;
      }
      if (distractors.length >= 2) break;
    }
    return {
      id: `${card.key}:${idx}`,
      key: card.key,
      es: card.es,
      ar: card.ar,
      type,
      options: shuffleWith([...arWords, ...distractors], rng),
      cloze: null,
      prompt: card.es,
      answer: arWords.join(' '),
      words: arWords,
    };
  }
  /* image multiple choice («أي واحدة من هذه؟»): pick the picture for the word */
  if (type === TYPES.IMAGE) {
    /* a real photograph wins when the word has one and two other words do too */
    const answerPhoto = photoFor(card.es);
    if (answerPhoto) {
      const others = shuffleWith(pool.filter((c) => c.key !== card.key), rng)
        .map((c) => photoFor(c.es))
        .filter((p) => p && p !== answerPhoto);
      const unique = [...new Set(others)];
      if (unique.length >= 2) {
        options.length = 0;
        options.push(...shuffleWith([answerPhoto, unique[0], unique[1]], rng));
        return {
          id: `${card.key}:${idx}`,
          key: card.key,
          es: card.es,
          ar: card.ar,
          type,
          options,
          cloze: null,
          prompt: card.es,
          answer: answerPhoto,
          words: card.es.split(/\s+/),
        };
      }
    }

    const correctEmoji = emojiFor(card.es, card.deckId || '');
    const seenEmoji = new Set([correctEmoji]);
    const emojiOptions = [correctEmoji];
    for (const other of shuffleWith(pool.filter((c) => c.key !== card.key), rng)) {
      const e = emojiFor(other.es, other.deckId || '');
      if (!e || seenEmoji.has(e)) continue;
      seenEmoji.add(e);
      emojiOptions.push(e);
      if (emojiOptions.length >= 3) break;
    }
    options.length = 0;
    options.push(...emojiOptions);
    return {
      id: `${card.key}:${idx}`,
      key: card.key,
      es: card.es,
      ar: card.ar,
      type,
      options,
      cloze: null,
      prompt: card.es,
      answer: correctEmoji,
      words: card.es.split(/\s+/),
    };
  }

  /* cloze («أكمل الفراغ»): blank the longest word and offer word choices */
  let cloze = null;
  if (type === TYPES.CLOZE) {
    const words = card.es.split(/\s+/).filter(Boolean);
    const clean = (w) => String(w || '').replace(/[^\p{L}]/gu, '');
    let targetIdx = 0;
    words.forEach((w, i) => {
      if (clean(w).length > clean(words[targetIdx]).length) targetIdx = i;
    });
    const missing = words[targetIdx];
    const masked = words.map((w, i) => (i === targetIdx ? '____' : w)).join(' ');
    const distractors = [];
    for (const other of shuffleWith(pool.filter((c) => c.key !== card.key), rng)) {
      for (const w of String(other.es || '').split(/\s+/)) {
        if (!w || clean(w) === clean(missing)) continue;
        if (distractors.some((d) => d.toLowerCase() === w.toLowerCase())) continue;
        distractors.push(w);
        if (distractors.length >= 3) break;
      }
      if (distractors.length >= 3) break;
    }
    cloze = { masked, missing, sentence: card.es };
    options.length = 0;
    options.push(...shuffleWith([missing, ...distractors].slice(0, 4), rng));
  }

  return {
    id: `${card.key}:${idx}`,
    key: card.key,
    es: card.es,
    ar: card.ar,
    type,
    options,
    cloze,
    prompt: cloze ? cloze.masked : promptArabic ? card.ar : card.es,
    answer: cloze ? cloze.missing : promptArabic ? card.es : card.ar,
    words: card.es.split(/\s+/),
  };
}

/**
 * Build one lesson for a unit.
 * @returns {{seed:number, exercises:Array, size:number}}
 */
export function buildLesson(unit, lessonIndex, srs, size = 10, opts = {}) {
  const srsCards = srs?.cards || {};
  const lessonDef = unit?.lessons?.[lessonIndex];
  const cards = lessonDef?.items
    ? lessonDef.items
        .map((i) => ({ key: srsKey(i.es), es: i.es, ar: i.ar, deckId: unit?.id }))
        .filter((c) => c.key)
    : unit?.cards || [];

  /* lesson size scales: 6/8 for the first lessons, 8/10 default, 8/12 advanced */
  const itemTarget = Math.max(4, Math.min(10, Number(opts.items) || 8));
  const exTarget = Math.max(itemTarget, Math.min(14, Number(opts.exercises) || size || 10));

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

  const wantNew = isReview ? 0 : Math.max(2, Math.round(itemTarget * 0.375));
  const wantDue = Math.max(2, Math.round(itemTarget * 0.375));
  const wantWeak = Math.max(1, itemTarget - wantNew - wantDue);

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

  let deficit = takeFrom(poolNew, wantNew);
  deficit = takeFrom(poolDue, wantDue + deficit);
  deficit = takeFrom(poolWeak, wantWeak + deficit);
  takeFrom(poolStrong, deficit);
  while (selected.length < itemTarget && selected.length < withStats.length) {
    const rest = withStats.filter((x) => !selected.some((s) => s.card.key === x.card.key));
    if (!rest.length) break;
    selected.push(rest[0]);
  }

  const pool = cards;
  const warm = [...selected].sort((a, b) =>
    a.st.seen === b.st.seen ? b.st.errRate - a.st.errRate : a.st.seen ? -1 : 1
  );

  const exercises = [];
  warm.forEach((entry, i) => {
    exercises.push(makeExercise(entry.card, chooseType(entry.card, entry.st, rng, pool), pool, rng, i));
  });

  /* reinforcement: extra exercises on the weakest cards, with a different type */
  const reinfCount = Math.max(0, exTarget - exercises.length);
  if (reinfCount > 0 && selected.length) {
    const weakest = [...selected].sort(
      (a, b) => b.st.errRate - a.st.errRate || (a.st.box || 0) - (b.st.box || 0)
    );
    for (let n = 0; n < reinfCount; n += 1) {
      const entry = weakest[n % weakest.length];
      const usedTypes = new Set(exercises.filter((e) => e.key === entry.card.key).map((e) => e.type));
      let type = chooseType(entry.card, entry.st, rng, pool);
      for (let k = 0; k < 4 && usedTypes.has(type); k += 1) {
        type = type === TYPES.MC_ES_AR ? TYPES.LISTEN : type === TYPES.LISTEN ? TYPES.MC_AR_ES : TYPES.MC_ES_AR;
      }
      exercises.push(makeExercise(entry.card, type, pool, rng, 100 + n));
    }
  }

  let final = [];
  for (const ex of exercises) {
    const prev = final[final.length - 1];
    if (prev && prev.key === ex.key && prev.type === ex.type) continue;
    final.push(ex);
  }
  /* one «match the pairs» round on some sessions — four words, tap both sides */
  /* every lesson with enough cards includes one matching round */
  if (selected.length >= 4 && final.length >= 5) {
    const pairs = shuffleWith(selected, rng)
      .slice(0, 4)
      .map((s) => ({ key: s.card.key, es: s.card.es, ar: s.card.ar }));
    const matchEx = {
      id: `match:${seed}`,
      key: '__match__',
      type: TYPES.MATCH,
      pairs,
      options: [],
      prompt: '',
      answer: '',
      es: '',
      ar: '',
      words: [],
    };
    const slot = 2 + Math.floor(rng() * Math.max(1, final.length - 4));
    final[slot] = matchEx;
  }

  if (final.length > exTarget) final = final.slice(0, exTarget);

  return { seed, size: final.length, exercises: final, items: selected.map((s) => s.card) };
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
    const type = chooseType(entry.card, entry.st, rng, pool);
    exercises.push(makeExercise(entry.card, type, pool, rng, i));
  }
  return { seed, size: exercises.length, exercises };
}

/**
 * Mistake review: one short drill over the words that were just missed, always
 * with a *different* exercise type than the one that failed.
 * `missed` = [{ key, type }]
 */
export function buildReview(unit, missed, srs, size = 6) {
  const srsCards = srs?.cards || {};
  const fromCards = unit?.cards || [];
  const fromLessons = (unit?.lessons || []).flatMap((l) =>
    (l.items || []).map((i) => ({ key: srsKey(i.es), es: i.es, ar: i.ar, deckId: unit?.id }))
  );
  const pool = fromCards.length ? fromCards : fromLessons;
  const byKey = new Map([...fromCards, ...fromLessons].map((c) => [c.key, c]));

  const seed = hashSeed(`review:${unit?.id || 'unit'}:${missed.map((m) => m.key).join(',')}`);
  const rng = mulberry32(seed);

  const alternatives = {
    [TYPES.MC_ES_AR]: [TYPES.TYPING, TYPES.LISTEN],
    [TYPES.MC_AR_ES]: [TYPES.TYPING, TYPES.MC_ES_AR],
    [TYPES.LISTEN]: [TYPES.MC_AR_ES, TYPES.TYPING],
    [TYPES.TYPING]: [TYPES.MC_ES_AR, TYPES.LISTEN],
    [TYPES.CLOZE]: [TYPES.MC_ES_AR, TYPES.TYPING],
    [TYPES.ORDER]: [TYPES.CLOZE, TYPES.TYPING],
    [TYPES.AR_ORDER]: [TYPES.ORDER, TYPES.MC_AR_ES],
    [TYPES.IMAGE]: [TYPES.MC_ES_AR, TYPES.LISTEN],
    [TYPES.MATCH]: [TYPES.MC_ES_AR, TYPES.TYPING],
  };

  const exercises = [];
  const seen = new Set();
  for (const m of missed) {
    if (exercises.length >= Math.max(3, size)) break;
    if (seen.has(m.key)) continue;
    seen.add(m.key);
    const card = byKey.get(m.key);
    if (!card) continue;
    const st = cardStats(card, srsCards);
    let type = chooseType(card, st, rng, pool);
    if (type === m.type) {
      const alts = alternatives[m.type] || [TYPES.MC_ES_AR];
      type = alts[0];
      if (type === m.type) type = alts[1] || TYPES.MC_ES_AR;
    }
    exercises.push(makeExercise(card, type, pool, rng, exercises.length));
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
    exercises.push(makeExercise(entry.card, chooseType(entry.card, entry.st, rng, pool), pool, rng, exercises.length));
  }

  return { seed, size: exercises.length, exercises };
}

/* ---------------- grading ---------------- */
/* «مساء الخير (بعد الظهر)» → ['مساء','الخير'] : brackets and punctuation are
   editor notes, not part of the sentence the learner rebuilds */
function cleanArabicWords(text) {
  return String(text || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[«»"']/g, ' ')
    .replace(/\s*[/|]\s*/g, ' ')
    .replace(/\s*[–—-]\s*/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[،؛؟.,:;!?()\-–—]+|[،؛؟.,:;!?()\-–—]+$/g, ''))
    .filter(Boolean);
}
const normalizeText = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    /* Arabic diacritics (harakat) and tatweel never change the answer */
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u0300-\u036f]/g, '')
    /* Latin and Arabic punctuation alike */
    .replace(/[¿?¡!.,;:'"()،؛؟«»]/g, '')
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
  if (exercise.type === TYPES.AR_ORDER) {
    return normalizeText(answer) === normalizeText(exercise.answer);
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
















