/* =========================================================================
   progressMerge.js — pure merge rules for cross-device progress.

   No Firebase, no DOM: this module is the single place that decides which side
   wins when the phone and the laptop both moved forward. It is unit-testable
   from plain node (scratch/progress-merge.test.mjs).

   Data shape (identical to the localStorage payloads):
     path : { units: { [unitId]: { lessons:{[i]:{done,at,accuracy,stars}}, test:{}, checkpoint:{} } },
              inProgress: { unitId, lessonIndex, cursor, at, total } | null }
     srs  : { v, cards: { [key]: { b, due, n, ok, bad } }, days, streak:{c,last,best}, goal, totals }
     xp   : { v, total, bestCombo, days: { 'YYYY-MM-DD': {xp, ex, ok} } }
   ========================================================================= */

const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const dayKey = (at) => (at ? new Date(at).toISOString().slice(0, 10) : '');

/** Later timestamp wins; missing timestamps lose. */
export function newer(a, b) {
  const ta = a?.at ? new Date(a.at).getTime() : 0;
  const tb = b?.at ? new Date(b.at).getTime() : 0;
  return ta >= tb ? a : b;
}

/** Per-lesson record: keep the best accuracy, the newest completion time. */
function mergeLesson(localRec, cloudRec) {
  if (!localRec && !cloudRec) return null;
  if (!localRec) return cloudRec;
  if (!cloudRec) return localRec;
  const best = Math.max(num(localRec.accuracy), num(cloudRec.accuracy));
  const newestAt = newer(localRec, cloudRec)?.at || localRec.at || cloudRec.at;
  const stars = Math.max(num(localRec.stars), num(cloudRec.stars));
  return {
    ...cloudRec,
    ...localRec,
    accuracy: best,
    stars: stars || localRec.stars || cloudRec.stars,
    done: Boolean(localRec.done || cloudRec.done),
    at: newestAt,
  };
}

function mergeUnit(localUnit = {}, cloudUnit = {}) {
  const out = { ...cloudUnit, ...localUnit };
  const lessons = {};
  const lessonKeys = new Set([
    ...Object.keys(localUnit.lessons || {}),
    ...Object.keys(cloudUnit.lessons || {}),
  ]);
  for (const k of lessonKeys) {
    const merged = mergeLesson(localUnit.lessons?.[k], cloudUnit.lessons?.[k]);
    if (merged) lessons[k] = merged;
  }
  out.lessons = lessons;
  out.test = mergeLesson(localUnit.test, cloudUnit.test);
  out.checkpoint = mergeLesson(localUnit.checkpoint, cloudUnit.checkpoint);
  return out;
}

/** The resume pointer follows whichever device tapped last. */
function mergeInProgress(localP, cloudP) {
  if (!localP && !cloudP) return null;
  if (!localP) return cloudP;
  if (!cloudP) return localP;
  return newer(localP, cloudP);
}

export function mergePath(local = {}, cloud = {}) {
  const units = {};
  const ids = new Set([...Object.keys(local.units || {}), ...Object.keys(cloud.units || {})]);
  for (const id of ids) units[id] = mergeUnit(local.units?.[id], cloud.units?.[id]);
  return {
    ...cloud,
    ...local,
    units,
    inProgress: mergeInProgress(local.inProgress, cloud.inProgress),
  };
}

/** A card keeps the review count that got further, then the later due date. */
function mergeCard(localCard, cloudCard) {
  if (!localCard) return cloudCard;
  if (!cloudCard) return localCard;
  const ln = num(localCard.n);
  const cn = num(cloudCard.n);
  if (ln !== cn) return ln > cn ? localCard : cloudCard;
  const ld = String(localCard.due || '');
  const cd = String(cloudCard.due || '');
  if (ld !== cd) return ld > cd ? localCard : cloudCard;
  return localCard;
}

export function mergeSrs(local = {}, cloud = {}) {
  const cards = {};
  const keys = new Set([...Object.keys(local.cards || {}), ...Object.keys(cloud.cards || {})]);
  for (const k of keys) cards[k] = mergeCard(local.cards?.[k], cloud.cards?.[k]);

  const days = { ...(cloud.days || {}) };
  for (const [d, v] of Object.entries(local.days || {})) {
    days[d] = { ...(days[d] || {}), ...v };
  }

  const streakLocal = local.streak || {};
  const streakCloud = cloud.streak || {};
  const newerStreak =
    String(streakLocal.last || '') >= String(streakCloud.last || '') ? streakLocal : streakCloud;

  return {
    ...cloud,
    ...local,
    cards,
    days,
    streak: { ...streakCloud, ...newerStreak, best: Math.max(num(streakLocal.best), num(streakCloud.best)) },
    goal: num(local.goal, num(cloud.goal, 20)),
    totals: {
      ...(cloud.totals || {}),
      ...(local.totals || {}),
      r: Math.max(num(local.totals?.r), num(cloud.totals?.r)),
    },
  };
}

/** XP never sums across devices (that would double-count); it takes the max. */
export function mergeXp(local = {}, cloud = {}) {
  const days = { ...(cloud.days || {}) };
  for (const [d, v] of Object.entries(local.days || {})) {
    const a = days[d] || {};
    days[d] = {
      xp: Math.max(num(a.xp), num(v.xp)),
      ex: Math.max(num(a.ex), num(v.ex)),
      ok: Math.max(num(a.ok), num(v.ok)),
    };
  }
  return {
    ...cloud,
    ...local,
    total: Math.max(num(local.total), num(cloud.total)),
    bestCombo: Math.max(num(local.bestCombo), num(cloud.bestCombo)),
    days,
  };
}

/** Whole-device snapshot used by the sync layer. */
export function mergeSnapshot(local, cloud) {
  if (!cloud) return local;
  if (!local) return cloud;
  return {
    path: mergePath(local.path, cloud.path),
    srs: mergeSrs(local.srs, cloud.srs),
    xp: mergeXp(local.xp, cloud.xp),
  };
}

/** True when the learner was mid-lesson and it is worth offering a resume. */
export function resumable(progress) {
  const p = progress?.path?.inProgress;
  if (!p || !p.unitId) return null;
  if (typeof p.cursor !== 'number' || p.cursor <= 0) return null;
  if (p.total && p.cursor >= p.total) return null;
  return { ...p, day: dayKey(p.at) };
}
