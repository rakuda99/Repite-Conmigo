/* Video-lesson progress in localStorage.
   Same contract as the maps: lastScore, isCompleted, needsReview < 75%. */
import VIDEOS from '../data/videoStudy';
import LINKS from '../data/videoStudyLinks.json';

const KEY = 'repite_video_study_v1';
const EVENT = 'repite_video_study_updated';
let cache = null;

function readAll() {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    cache = raw && typeof raw === 'object' ? raw : {};
  } catch {
    cache = {};
  }
  return cache;
}

function writeAll(next) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent(EVENT));
  } catch {}
}

export const VIDEO_STUDY_EVENT = EVENT;
export const NEEDS_REVIEW_BELOW = 75;
export const allVideoLessons = () => VIDEOS;
export const getVideoStudyProgress = () => readAll();

export function recordVideoScore(videoId, score) {
  const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const prev = readAll()[videoId] || {};
  writeAll({
    ...readAll(),
    [videoId]: {
      isCompleted: true,
      lastScore: Math.max(prev.lastScore || 0, s),
      lastAttempt: s,
      needsReview: s < NEEDS_REVIEW_BELOW,
      attempts: (prev.attempts || 0) + 1,
      updatedAt: Date.now(),
    },
  });
}

export function videoStudyStats() {
  const p = readAll();
  const total = VIDEOS.length;
  const done = VIDEOS.filter((v) => p[v.id]?.isCompleted).length;
  const review = VIDEOS.filter((v) => p[v.id]?.needsReview).length;
  return { total, done, review };
}

/** Which video lesson follows a curriculum unit (links ranked per lesson index). */
const AFTER_KEY = 'repite_video_after_lesson_v1';
export function lessonVideoFor(unitId, lessonIndex) {
  const bare = String(unitId || '').replace(/^plan_/, '');
  const arr = LINKS[bare] || [];
  if (!arr.length) return null;
  const idx = Math.max(0, Number(lessonIndex) || 0);
  return VIDEOS.find((v) => v.id === (arr[idx] || arr[0])) || null;
}
export function getVideoAfterLesson() {
  try {
    const v = localStorage.getItem(AFTER_KEY);
    return v === 'auto' || v === 'off' || v === 'button' ? v : 'button';
  } catch {
    return 'button';
  }
}
export function setVideoAfterLesson(mode) {
  try {
    localStorage.setItem(AFTER_KEY, mode);
  } catch {}
}
