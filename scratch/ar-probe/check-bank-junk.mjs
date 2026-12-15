import { buildLesson, isCorrect } from './lesson.mjs';
const cases = [
  { es: 'buenas noches', ar: 'مساء الخير / ليلة سعيدة' },
  { es: 'el', ar: 'الـ (مذكر)' },
  { es: 'la mesa', ar: 'الطاولة' },
  { es: 'el camarero', ar: 'النادل (الخادم)' },
  { es: 'la cuenta', ar: 'الحساب' },
  { es: '¿cuánto cuesta?', ar: 'كم السعر؟' },
];
const unit = { id: 'plan_cafe', index: 0, cards: [], lessons: Array.from({ length: 8 }, () => ({ title: 'x', items: cases })) };
const srs = { cards: Object.fromEntries(cases.map((it) => [it.es, { b: 3, n: 5, due: '2020-01-01', bad: 0 }])) };
let bad = 0, seen = 0;
for (let i = 0; i < 8; i += 1) {
  const built = buildLesson(unit, i, srs, 10, { items: 6, exercises: 8 });
  built.exercises.filter((e) => e.type === 'ar_order').forEach((e) => {
    seen += 1;
    const ok = isCorrect(e, e.words.join(' '));
    const junk = e.options.some((o) => /[()[\]/|]/.test(o) || o.length < 2);
    if (!ok || junk) { bad += 1; console.log('BAD', e.es, JSON.stringify(e.options), '→', ok, junk); }
  });
}
console.log(JSON.stringify({ arOrderSeen: seen, problems: bad }));
