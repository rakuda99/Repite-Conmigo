/* =========================================================================
   path.js — the learning path: units derived from decks, lessons derived from
   cards. No authored curriculum, no network, fully deterministic.
   ========================================================================= */

import { readSrs, srsKey } from './srs';
import { unitIdForDeck, UNIT_BY_ID, SYLLABUS, LEVEL_ORDER } from '../data/syllabus';

const KEY = 'repite_path_v1';
export const PATH_EVENT = 'repite_path_updated';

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

/* ---------------- units ---------------- */
function avgBox(cards, srsCards) {
  if (!cards.length) return 0;
  const sum = cards.reduce((a, c) => a + ((srsCards[c.key] && srsCards[c.key].b) || 0), 0);
  return sum / cards.length;
}

function lessonCountFor(size) {
  return Math.min(6, Math.max(2, Math.ceil(size / 8)));
}

/**
 * Build the ordered unit list from the learner's decks.
 * Deterministic: same decks + same SRS → same path.
 */
export function buildUnits(decks, srs = readSrs()) {
  const srsCards = srs?.cards || {};

  const prepared = (decks || [])
    .map((d) => ({ deck: d, cards: usableCards(d) }))
    .filter((x) => x.cards.length > 0);

  /* merge tiny decks so every unit has at least 8 cards */
  const merged = [];
  let pending = [];
  const flush = () => {
    if (!pending.length) return;
    const cards = pending.flatMap((p) => p.cards);
    const lessonUnit = {
      id: `unit_${pending.map((p) => p.deck?.id || deckTitle(p.deck)).join('__')}`,
      title: pending.length === 1 ? deckTitle(pending[0].deck) : `${deckTitle(pending[0].deck)} +${pending.length - 1}`,
      emoji: pending[0].deck?.icon || '📘',
      deckIds: pending.map((p) => p.deck?.id),
      deckTitles: pending.map((p) => deckTitle(p.deck)),
      cards,
    };
    merged.push(lessonUnit);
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
      });
    } else {
      const wouldBe = pending.reduce((a, x) => a + x.cards.length, 0) + p.cards.length;
      if (pending.length >= 3 || wouldBe > 24) flush();
      pending.push(p);
      if (pending.reduce((a, x) => a + x.cards.length, 0) >= 8) flush();
    }
  });
  flush();

  /* easiest first: higher average box means already more familiar */
  merged.sort((a, b) => {
    const byBox = avgBox(b.cards, srsCards) - avgBox(a.cards, srsCards);
    if (Math.abs(byBox) > 0.01) return byBox;
    if (a.cards.length !== b.cards.length) return a.cards.length - b.cards.length;
    return String(a.id).localeCompare(String(b.id));
  });

  /* bind units to the study plan, then order: syllabus first, extras last */
  const withSyllabus = merged.map((u) => {
    const titles = [u.title, ...(u.deckTitles || [])];
    const syllabusId = titles.map((t) => unitIdForDeck(t)).find(Boolean) || null;
    const meta = syllabusId ? UNIT_BY_ID[syllabusId] : null;
    return {
      ...u,
      syllabusId,
      level: meta ? meta.level : 'EXTRA',
      planTitle: meta ? meta.title : null,
      objective: meta ? meta.objective : null,
      grammar: meta ? meta.grammar : null,
      planOrder: meta ? SYLLABUS.findIndex((s) => s.id === syllabusId) : 9999,
    };
  });

  withSyllabus.sort((a, b) => {
    const aPlan = a.planOrder !== 9999;
    const bPlan = b.planOrder !== 9999;
    if (aPlan !== bPlan) return aPlan ? -1 : 1;
    if (aPlan && bPlan && a.planOrder !== b.planOrder) return a.planOrder - b.planOrder;
    const aLvl = LEVEL_ORDER.indexOf(a.level);
    const bLvl = LEVEL_ORDER.indexOf(b.level);
    if (aLvl !== bLvl) return (aLvl < 0 ? 99 : aLvl) - (bLvl < 0 ? 99 : bLvl);
    return a.cards.length - b.cards.length;
  });

  return withSyllabus.map((u, i) => {
    const n = lessonCountFor(u.cards.length);
    const lessons = Array.from({ length: n }, (_, idx) => ({
      index: idx,
      isReview: idx === n - 1,
      size: Math.min(8, Math.ceil(u.cards.length / n)),
    }));
    return { ...u, index: i, lessons, test: { size: Math.min(12, Math.max(6, Math.round(u.cards.length * 0.5))) } };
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
  return state.units[unitId] || (state.units[unitId] = { lessons: {}, test: { passed: false, best: 0 } });
}

export function lessonRecord(unitId, lessonIndex) {
  const s = readPath();
  return (s.units[unitId]?.lessons?.[lessonIndex]) || null;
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
export function isUnitUnlocked(units, unitIdx, state = readPath()) {
  if (unitIdx <= 0) return true;
  const prev = units[unitIdx - 1];
  if (!prev) return true;
  return Boolean(state.units[prev.id]?.test?.passed);
}

export function isLessonUnlocked(unit, lessonIdx, units, state = readPath()) {
  if (!isUnitUnlocked(units, unit.index, state)) return false;
  if (lessonIdx === 0) return true;
  const rec = state.units[unit.id]?.lessons?.[lessonIdx - 1];
  return Boolean(rec && rec.done);
}

export function isTestUnlocked(unit, state = readPath()) {
  const lessons = unit.lessons || [];
  return lessons.every((l) => state.units[unit.id]?.lessons?.[l.index]?.done);
}

export function unitProgress(unit, state = readPath()) {
  const done = (unit.lessons || []).filter((l) => state.units[unit.id]?.lessons?.[l.index]?.done).length;
  const total = (unit.lessons || []).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, testPassed: Boolean(state.units[unit.id]?.test?.passed) };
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
  }
  /* everything done → offer a review unit at the end */
  return { unit: units[units.length - 1], lessonIndex: 'test', kind: 'reviewAll' };
}

export const PATH_KEY = KEY;
