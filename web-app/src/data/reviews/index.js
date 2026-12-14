import lesson01 from './lesson_01.json';

/** Which lesson owns a review clip. Add new entries as scripts are produced. */
const REVIEWS = {
  'greetings:0': lesson01,
};

/** PathPage prefixes unit ids with `plan_`; the review map uses the bare id. */
export const reviewFor = (unitId, lessonIndex) => {
  const bare = String(unitId || '').replace(/^plan_/, '');
  const idx = Number(lessonIndex);
  if (!bare || !Number.isFinite(idx)) return null;
  return REVIEWS[`${bare}:${idx}`] || null;
};

export default REVIEWS;
