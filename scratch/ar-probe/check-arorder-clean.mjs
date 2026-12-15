import { buildLesson, isCorrect } from './lesson.mjs';
const items = [
  { es: 'buenas tardes', ar: 'مساء الخير (بعد الظهر)' },
  { es: 'buenos días', ar: 'صباح الخير' },
  { es: 'buenos noches', ar: 'مساء الخير / ليلة سعيدة' },
  { es: '¿me puede ayudar?', ar: 'هل يمكنك مساعدتي؟' },
  { es: 'muchas gracias', ar: 'شكرًا جزيلًا' },
  { es: 'hasta luego', ar: 'إلى اللقاء' },
];
const unit = { id: 'plan_greetings', index: 0, cards: [], lessons: Array.from({ length: 6 }, () => ({ title: 'x', items })) };
const srs = { cards: Object.fromEntries(items.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
let found = null;
for (let i = 0; i < 6 && !found; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  const ex = built.exercises.find((e) => e.type === 'ar_order' && e.es === 'buenas tardes');
  if (ex) found = ex;
}
if (!found) { console.log('no buenas tardes AR_ORDER generated'); process.exit(0); }
console.log('options:', JSON.stringify(found.options));
console.log('answer :', found.answer);
console.log('chips for the correct translation:', JSON.stringify(found.words));
console.log('graded correct:', isCorrect(found, found.words.join(' ')));
console.log('with parentheses included (old behaviour):', isCorrect(found, 'مساء الخير (بعد الظهر)'));
console.log('bracketed words still in the bank?', found.options.some((o) => /[()]/.test(o)));
