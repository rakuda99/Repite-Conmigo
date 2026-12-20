/* Visual-map progress: localStorage, per map.
   contract: lastScore, isCompleted, needsReview (auto-flag when score < 75). */
import MAPS from '../data/maps';

const KEY = 'repite_map_progress_v1';
const EVENT = 'repite_maps_updated';
let cache = null;

function readAll() {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    cache = raw && typeof raw === 'object' ? raw : {};
  } catch (e) {
    cache = {};
  }
  return cache;
}

function writeAll(next) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {}
  try {
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch (e) {}
}

export const MAPS_EVENT = EVENT;
export const NEEDS_REVIEW_BELOW = 75;

export const allMaps = () => MAPS;

export function getMapsProgress() {
  return readAll();
}

export function recordMapScore(mapId, score) {
  const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const prev = readAll()[mapId] || {};
  writeAll({
    ...readAll(),
    [mapId]: {
      isCompleted: true,
      lastScore: Math.max(prev.lastScore || 0, s),
      lastAttempt: s,
      needsReview: s < NEEDS_REVIEW_BELOW,
      attempts: (prev.attempts || 0) + 1,
      updatedAt: Date.now(),
    },
  });
}

export function needsReviewMaps() {
  const p = readAll();
  return MAPS.filter((m) => p[m.id]?.needsReview);
}

export function mapStats() {
  const p = readAll();
  const byLevel = {};
  let done = 0;
  for (const m of MAPS) {
    const st = p[m.id] || {};
    const lv = (byLevel[m.level] ||= { total: 0, done: 0, review: 0 });
    lv.total += 1;
    if (st.isCompleted) {
      lv.done += 1;
      done += 1;
    }
    if (st.needsReview) lv.review += 1;
  }
  return { total: MAPS.length, done, byLevel, review: needsReviewMaps().length };
}
