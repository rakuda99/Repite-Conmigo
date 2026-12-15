import { buildLesson } from './lesson.mjs';
const words = ['casa','perro','gato','agua','pan','libro','silla','llave','ventana','cama'];
const items = words.map((es) => ({ es, ar: `x ${es}` }));
const unit = { id: 'plan_home', index: 0, cards: [], lessons: [{ title: 'x', items }] };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
const counts = {};
for (let i = 0; i < 10; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  built.exercises.forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
}
console.log(JSON.stringify(counts));
