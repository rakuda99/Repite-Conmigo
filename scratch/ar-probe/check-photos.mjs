import { buildLesson } from './lesson.mjs';
const words = ['casa','perro','gato','agua','pan','libro','silla','llave','ventana','cama'];
const items = words.map((es) => ({ es, ar: `x ${es}` }));
const unit = { id: 'plan_home', index: 0, cards: [], lessons: [{ title: 'x', items }] };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
let photos = 0, emoji = 0, sample = null;
for (let i = 0; i < 30; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  built.exercises.filter((e) => e.type === 'image_mc').forEach((e) => {
    if (e.options.every((o) => String(o).includes('/img/words/'))) { photos += 1; if (!sample) sample = { word: e.es, options: e.options, answer: e.answer }; }
    else emoji += 1;
  });
}
console.log(JSON.stringify({ photoQuestions: photos, emojiQuestions: emoji }, null, 0));
if (sample) console.log('sample:', sample.word, JSON.stringify(sample.options), 'answer:', sample.answer);
