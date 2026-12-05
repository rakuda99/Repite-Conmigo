/* =========================================================================
   quests.js — three daily quests derived from real activity (no new tracking
   beyond the day counters we already write).
   ========================================================================= */

import { readSrs } from './srs';
import { todayStats } from './xp';
import { readPath } from './path';

const today = () => new Date().toISOString().slice(0, 10);

/** Average SRS box across seen cards → learner band. */
export function learnerBand(srs = readSrs()) {
  const cards = Object.values(srs?.cards || {}).filter((c) => c && c.n > 0);
  if (!cards.length) return 'beginner';
  const avg = cards.reduce((a, c) => a + (c.b || 1), 0) / cards.length;
  if (avg < 1.8) return 'beginner';
  if (avg <= 3.2) return 'intermediate';
  return 'advanced';
}

export function lessonsDoneToday(path = readPath()) {
  const d = today();
  let count = 0;
  Object.values(path.units || {}).forEach((u) => {
    Object.values(u.lessons || {}).forEach((l) => {
      if (l && l.at === d && l.done) count += 1;
    });
  });
  return count;
}

const CATALOG = {
  beginner: [
    { id: 'b_lesson', label: 'أكمل درسًا واحدًا', target: 1, reward: 40, metric: 'lessons' },
    { id: 'b_exercises', label: 'راجع 20 تمرينًا', target: 20, reward: 60, metric: 'exercises' },
    { id: 'b_new', label: 'تعلّم 5 كلمات جديدة', target: 5, reward: 50, metric: 'newWords' },
  ],
  intermediate: [
    { id: 'i_lessons', label: 'أكمل درسين', target: 2, reward: 70, metric: 'lessons' },
    { id: 'i_reviews', label: 'راجع 25 تمرينًا', target: 25, reward: 80, metric: 'exercises' },
    { id: 'i_accuracy', label: 'دقة 85% في 25 تمرينًا', target: 85, reward: 90, metric: 'accuracy' },
  ],
  advanced: [
    { id: 'a_lessons', label: 'أكمل 3 دروس', target: 3, reward: 90, metric: 'lessons' },
    { id: 'a_exercises', label: 'راجع 40 تمرينًا', target: 40, reward: 100, metric: 'exercises' },
    { id: 'a_accuracy', label: 'دقة 90% اليوم', target: 90, reward: 110, metric: 'accuracy' },
  ],
};

export function buildQuests() {
  const band = learnerBand();
  const srs = readSrs();
  const d = today();
  const dayEntry = (srs.days && srs.days[d]) || { r: 0, w: 0 };
  const stats = todayStats();

  const values = {
    lessons: lessonsDoneToday(),
    exercises: stats.exercises,
    newWords: dayEntry.w || 0,
    accuracy: stats.accuracy,
  };

  const quests = (CATALOG[band] || CATALOG.beginner).map((q) => {
    const current = Math.min(q.target, values[q.metric] || 0);
    return {
      ...q,
      current,
      done: (values[q.metric] || 0) >= q.target,
      pct: Math.min(100, Math.round(((values[q.metric] || 0) / q.target) * 100)),
    };
  });

  return { band, quests, allDone: quests.every((q) => q.done) };
}

export const QUEST_CATALOG = CATALOG;
