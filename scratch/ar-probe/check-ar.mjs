import { buildLesson, isCorrect } from './lesson.mjs';
const items = ['¿me puede ayudar?','¿dónde está el baño?','¿cuánto cuesta?','no entiendo','¿puede repetir?','hablo un poco de español','¿habla árabe?','muchas gracias']
  .map((es, i) => ({ es, ar: `معنى ${i} هنا` }));
const unit = { id: 'probe', index: 1, cards: [], lessons: [{ title: 'x', items }] };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
let found = null;
for (let i = 0; i < 40 && !found; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  const idx = built.exercises.findIndex((e) => e.type === 'ar_order');
  if (idx >= 0) found = { lesson: i, ex: built.exercises[idx] };
}
if (!found) { console.log('NO ar_order generated'); process.exit(0); }
const ex = found.ex;
console.log('lesson', found.lesson, 'options', ex.options.length, 'answer', ex.answer);
console.log('correct submission accepted:', isCorrect(ex, ex.answer));
console.log('punctuated/harakat variant accepted:', isCorrect(ex, ex.answer.replace(/\s/g, '  ') + '،'));
const partial = ex.options.slice(0, Math.max(1, ex.options.length - 2)).join(' ');
console.log('partial (ignoring distractors) graded:', isCorrect(ex, partial));
console.log('wrong order rejected:', isCorrect(ex, ex.options.slice().reverse().join(' ')));
