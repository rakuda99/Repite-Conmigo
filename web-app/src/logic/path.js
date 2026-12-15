/* =========================================================================
   path.js — the learning path: the authored A1 course first, then the
   learner's own decks as extra practice units.
   ========================================================================= */

import { readSrs, srsKey } from './srs';
import { CURRICULUM } from '../data/curriculum';

const KEY = 'repite_path_v1';
export const PATH_EVENT = 'repite_path_updated';

/** Drop the in-memory copy after another layer (cloud sync) rewrote storage. */
export function invalidatePathCache() {
  cache = null;
}

const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';
let cache = null;

const today = () => new Date().toISOString().slice(0, 10);

/* ---------------- card helpers ---------------- */
export function cardOf(item, deckId) {
  const es = (item?.es || item?.text || item?.translation || '').trim();
  const ar = (item?.ar || item?.translation || item?.text || '').trim();
  if (!es) return null;
  return { key: srsKey(es), es, ar, deckId };
}

export function usableCards(deck) {
  return (deck?.sentences || [])
    .map((s) => cardOf(s, deck?.id))
    .filter((c) => c && c.ar && c.key && /[a-záéíóúüñ]/i.test(c.es));
}

const deckTitle = (d) =>
  d?.title?.['ar-SA'] || d?.title?.['en-US'] || (typeof d?.title === 'string' ? d.title : '') || 'بدون عنوان';

/* ---------------- the authored course ---------------- */
const LEVEL_RANK = { 'A1.1': 0, 'A1.2': 1, 'A2.1': 2, 'A2.2': 3 };

/**
 * Official syllabus order (see docs/SYLLABUS.md).
 * Prerequisite-driven, not alphabetical and not by CEFR string alone:
 * articles before any noun unit, copulas + present tense before the units that
 * produce sentences, survival language in week 1, dialogues spread across levels.
 */
export const SYLLABUS_ORDER = [
  'greetings',
  'politeness',
  'articles',
  'numbers',
  'verbs',
  'family',
  'adjectives',
  'food',
  'cafe',
  'home',
  'places',
  'prepositions',
  'directions',
  'time',
  'weather',
  'questions',
  'routine',
  'past',
  'plans',
  'clothes',
  'health',
  'animals',
  'work',
  'travel',
  'hobbies',
];

const ORDER_INDEX = SYLLABUS_ORDER.reduce((acc, id, i) => {
  acc[id] = i;
  return acc;
}, {});

/** Curriculum ordered by the official syllabus, then by CEFR level for anything new. */
export function orderedCurriculum() {
  return CURRICULUM.map((u, i) => ({ u, i }))
    .sort((a, b) => {
      const ai = ORDER_INDEX[a.u.id];
      const bi = ORDER_INDEX[b.u.id];
      if (ai !== undefined && bi !== undefined) return ai - bi;
      if (ai !== undefined) return -1;
      if (bi !== undefined) return 1;
      return (LEVEL_RANK[a.u.level] ?? 9) - (LEVEL_RANK[b.u.level] ?? 9) || a.i - b.i;
    })
    .map((x) => x.u);
}

/** CEFR band implied by position in the syllabus (keeps the path monotonic). */
const levelForPosition = (i) => (i < 6 ? 'A1.1' : i < 13 ? 'A1.2' : i < 19 ? 'A2.1' : 'A2.2');

export function buildPlanUnits() {
  return orderedCurriculum().map((u, position) => {
    const lessons = u.lessons.map((lesson, idx) => ({
      index: idx,
      isReview: false,
      size: lesson.items.length,
      title: lesson.title,
      video: lesson.video,
      items: lesson.items,
    }));

    /* a unit that ships a dialogue gets a conversation lesson at the end */
    if (u.dialogue && Array.isArray(u.dialogue.turns) && u.dialogue.turns.length >= 4) {
      lessons.push({
        index: lessons.length,
        isReview: false,
        kind: 'dialogue',
        title: `محادثة: ${u.dialogue.context}`,
        size: u.dialogue.turns.filter((t) => t.speaker === 'B').length,
        items: [],
      });
    }

    const cards = lessons.flatMap((l) => (l.items || []).map((it) => cardOf(it, `plan_${u.id}`)).filter(Boolean));
    return {
      id: `plan_${u.id}`,
      title: u.title,
      emoji: u.emoji,
      level: levelForPosition(position),
      planTitle: u.title,
      objective: u.objective,
      grammar: u.grammar,
      dialogue: u.dialogue || null,
      cards,
      lessons,
      test: { size: Math.min(12, Math.max(6, cards.length)) },
      isPlan: true,
      deckIds: [],
      deckTitles: [],
    };
  });
}

/* ---------------- the learner's own decks (extra) ---------------- */
function buildDeckUnits(decks, srs) {
  const srsCards = srs?.cards || {};
  const prepared = (decks || [])
    .map((d) => ({ deck: d, cards: usableCards(d) }))
    .filter((x) => x.cards.length > 0);

  const merged = [];
  let pending = [];
  const flush = () => {
    if (!pending.length) return;
    merged.push({
      id: `unit_${pending.map((p) => p.deck?.id || deckTitle(p.deck)).join('__')}`,
      title: pending.length === 1 ? deckTitle(pending[0].deck) : `${deckTitle(pending[0].deck)} +${pending.length - 1}`,
      emoji: pending[0].deck?.icon || '📘',
      deckIds: pending.map((p) => p.deck?.id),
      deckTitles: pending.map((p) => deckTitle(p.deck)),
      cards: pending.flatMap((p) => p.cards),
      isPlan: false,
    });
    pending = [];
  };

  prepared.forEach((p) => {
    if (p.cards.length >= 8) {
      flush();
      merged.push({
        id: `unit_${p.deck?.id || deckTitle(p.deck)}`,
        title: deckTitle(p.deck),
        emoji: p.deck?.icon || '📘',
        deckIds: [p.deck?.id],
        deckTitles: [deckTitle(p.deck)],
        cards: p.cards,
        isPlan: false,
      });
    } else {
      const wouldBe = pending.reduce((a, x) => a + x.cards.length, 0) + p.cards.length;
      if (pending.length >= 3 || wouldBe > 24) flush();
      pending.push(p);
      if (pending.reduce((a, x) => a + x.cards.length, 0) >= 8) flush();
    }
  });
  flush();

  const avgBox = (cards) =>
    cards.length ? cards.reduce((a, c) => a + ((srsCards[c.key] && srsCards[c.key].b) || 0), 0) / cards.length : 0;

  merged.sort((a, b) => avgBox(b.cards) - avgBox(a.cards) || a.cards.length - b.cards.length);

  return merged.map((u) => ({ ...u, level: 'EXTRA', planTitle: null, objective: null, grammar: null }));
}

/* ---------------- assembly ---------------- */
const lessonCountFor = (size) => Math.min(6, Math.max(2, Math.ceil(size / 8)));

export function buildUnits(decks, srs = readSrs()) {
  const plan = buildPlanUnits();
  const extras = buildDeckUnits(decks, srs);

  return [...plan, ...extras].map((u, i) => {
    const lessons =
      u.lessons ||
      Array.from({ length: lessonCountFor(u.cards.length) }, (_, idx) => ({
        index: idx,
        isReview: false,
        size: Math.min(8, Math.ceil(u.cards.length / lessonCountFor(u.cards.length))),
      }));
    return { ...u, index: i, lessons };
  });
}

/* ---------------- persisted progress ---------------- */
const emptyState = () => ({ v: 1, units: {}, inProgress: null, freeze: { tokens: 1, lastUsed: null } });

export function readPath() {
  if (cache) return cache;
  if (!isBrowser) return (cache = emptyState());
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    cache = parsed && typeof parsed === 'object' ? { ...emptyState(), ...parsed } : emptyState();
  } catch (e) {
    cache = emptyState();
  }
  return cache;
}

export function savePath(next) {
  cache = next;
  if (!isBrowser) return next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {}
  try {
    window.dispatchEvent(new CustomEvent(PATH_EVENT));
  } catch (e) {}
  return next;
}

function unitState(state, unitId) {
  const u = state.units[unitId] || (state.units[unitId] = {});
  if (!u.lessons) u.lessons = {};
  if (!u.test) u.test = { passed: false, best: 0 };
  if (!u.checkpoint) u.checkpoint = { passed: false, best: 0 };
  return u;
}

export function lessonRecord(unitId, lessonIndex) {
  const s = readPath();
  return (s.units[unitId]?.lessons?.[lessonIndex]) || null;
}

/** Marks a lesson as opened, so the CTA can say «أكمل» instead of «ابدأ». */
export function markLessonStarted(unitId, lessonIndex) {
  if (!unitId || typeof lessonIndex !== 'number') return;
  const s = readPath();
  const u = unitState(s, unitId);
  const prev = u.lessons[lessonIndex] || {};
  if (prev.started) return;
  u.lessons[lessonIndex] = { ...prev, started: true, startedAt: today() };
  savePath(s);
}

export function isLessonStarted(unitId, lessonIndex, state = readPath()) {
  return Boolean(state.units?.[unitId]?.lessons?.[lessonIndex]?.started);
}

export function recordLesson(unitId, lessonIndex, { accuracy, xp = 0, stars = 0 }) {
  const s = readPath();
  const u = unitState(s, unitId);
  const prev = u.lessons[lessonIndex] || { attempts: 0, bestAcc: 0, stars: 0, done: false, xp: 0 };
  const passed = accuracy >= 60;
  u.lessons[lessonIndex] = {
    ...prev,
    attempts: (prev.attempts || 0) + 1,
    bestAcc: Math.max(prev.bestAcc || 0, accuracy),
    stars: Math.max(prev.stars || 0, stars),
    xp: (prev.xp || 0) + xp,
    done: prev.done || passed,
    at: today(),
  };
  s.inProgress = null;
  savePath(s);
  return u.lessons[lessonIndex];
}

export function recordTest(unitId, { accuracy }) {
  const s = readPath();
  const u = unitState(s, unitId);
  const best = Math.max(u.test?.best || 0, accuracy);
  u.test = { passed: (u.test?.passed || false) || accuracy >= 70, best, at: today() };
  savePath(s);
  return u.test;
}

/** Cumulative review between units — must be passed to advance. */
export function recordCheckpoint(unitId, { accuracy }) {
  const s = readPath();
  const u = unitState(s, unitId);
  const best = Math.max(u.checkpoint?.best || 0, accuracy);
  u.checkpoint = { passed: (u.checkpoint?.passed || false) || accuracy >= 70, best, at: today() };
  savePath(s);
  return u.checkpoint;
}

export function saveInProgress(payload) {
  const s = readPath();
  s.inProgress = payload;
  savePath(s);
}

export function clearInProgress() {
  const s = readPath();
  s.inProgress = null;
  savePath(s);
}

/* ---------------- unlock rules ---------------- */
/** A cumulative checkpoint closes every third authored unit (3, 6, 9 …). */
export const needsCheckpoint = (unitIndex) => (Number(unitIndex) + 1) % 3 === 0;

export function isUnitUnlocked(units, unitIdx, state = readPath()) {
  if (unitIdx <= 0) return true;
  const prev = units[unitIdx - 1];
  if (!prev) return true;
  const st = state.units[prev.id] || {};
  if (!st.test?.passed) return false;
  /* only units 3, 6, 9… require the cumulative checkpoint */
  if (prev.isPlan && needsCheckpoint(prev.index)) return Boolean(st.checkpoint?.passed);
  return true;
}

export function isLessonUnlocked(unit, lessonIdx, units, state = readPath()) {
  if (!isUnitUnlocked(units, unit.index, state)) return false;
  if (lessonIdx === 0) return true;
  const rec = state.units[unit.id]?.lessons?.[lessonIdx - 1];
  return Boolean(rec && rec.done);
}

export function isTestUnlocked(unit, state = readPath()) {
  return (unit.lessons || []).every((l) => state.units[unit.id]?.lessons?.[l.index]?.done);
}

export function unitProgress(unit, state = readPath()) {
  const done = (unit.lessons || []).filter((l) => state.units[unit.id]?.lessons?.[l.index]?.done).length;
  const total = (unit.lessons || []).length;
  return {
    done,
    total,
    pct: total ? Math.round((done / total) * 100) : 0,
    testPassed: Boolean(state.units[unit.id]?.test?.passed),
    checkpointPassed: Boolean(state.units[unit.id]?.checkpoint?.passed),
  };
}

/** The single "do this now" step for the home CTA. */
export function nextStep(units, state = readPath()) {
  if (!units.length) return null;
  for (const unit of units) {
    if (!isUnitUnlocked(units, unit.index, state)) continue;
    for (const lesson of unit.lessons) {
      if (!state.units[unit.id]?.lessons?.[lesson.index]?.done) {
        return { unit, lessonIndex: lesson.index, kind: 'lesson' };
      }
    }
    if (!state.units[unit.id]?.test?.passed) {
      return { unit, lessonIndex: 'test', kind: 'test' };
    }
    if (unit.isPlan && needsCheckpoint(unit.index) && !state.units[unit.id]?.checkpoint?.passed) {
      return { unit, lessonIndex: 'checkpoint', kind: 'checkpoint' };
    }
  }
  return { unit: units[units.length - 1], lessonIndex: 'test', kind: 'reviewAll' };
}

export const PATH_KEY = KEY;


