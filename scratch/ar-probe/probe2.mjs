import { buildLesson } from './lesson.mjs';
const items = ['¿me puede ayudar?','¿dónde está el baño?','¿cuánto cuesta?','no entiendo','¿puede repetir?','hablo un poco de español','¿habla árabe?','muchas gracias']
  .map((es, i) => ({ es, ar: `معنى ${i} هنا` }));
const unit = { id: 'probe', index: 1, cards: [], lessons: [{ title: 'x', items }] };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
for (let i = 0; i < 30; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  const idx = built.exercises.findIndex((e) => e.type === 'ar_order');
  if (idx >= 0) console.log('lesson', i, 'position', idx, JSON.stringify(built.exercises[idx].options));
}
