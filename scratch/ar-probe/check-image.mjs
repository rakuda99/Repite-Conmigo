import { buildLesson } from './lesson.mjs';
import { emojiFor } from './wordEmoji.mjs';
const words = ['hola','adiós','hasta luego','buenos días','buenas tardes','buenas noches','por favor','gracias','perdón','vale'];
const items = words.map((es) => ({ es, ar: `x ${es}` }));
const unit = { id: 'plan_greetings', index: 0, cards: [], lessons: [{ title: 'x', items }] };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
let images = 0, ambiguous = 0, total = 0;
for (let i = 0; i < 40; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  built.exercises.filter((e) => e.type === 'image_mc').forEach((e) => {
    images += 1;
    const answerEmoji = e.answer;
    const others = items.filter((it) => it.es !== e.es).map((it) => emojiFor(it.es, 'plan_greetings'));
    if (others.includes(answerEmoji)) ambiguous += 1;
    if (e.options.length !== 3) console.log('WRONG OPTION COUNT', e.es, e.options.length);
  });
  total += built.exercises.length;
}
console.log(JSON.stringify({ totalExercises: total, imageExercises: images, ambiguousAnswers: ambiguous }));
