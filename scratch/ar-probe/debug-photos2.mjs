import { buildLesson } from './lesson.mjs';
const words = ['casa','perro','gato','agua','pan','libro','silla','llave','ventana','cama'];
const items = words.map((es) => ({ es, ar: `x ${es}` }));
const unit = { id: 'plan_home', index: 0, cards: [], lessons: Array.from({ length: 12 }, () => ({ title: 'x', items })) };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
const counts = {};
const samples = [];
for (let i = 0; i < 12; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  built.exercises.forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
  built.exercises.filter((e) => e.type === 'image_mc').forEach((e) => {
    samples.push({ word: e.es, photo: String(e.answer).includes('/img/words/'), options: e.options.map(String) });
  });
}
console.log('types:', JSON.stringify(counts));
console.log('image questions:', samples.length);
samples.slice(0, 3).forEach((s) => console.log(JSON.stringify(s)));
