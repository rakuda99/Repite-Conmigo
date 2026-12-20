/**
 * validate-maps.cjs — dependency-free validator for the visual_map contract.
 *   node web-app/tools/maps/validate-maps.cjs [path-to-maps.json]
 * Exit code 1 + a list of problems when a map breaks the contract.
 */
const fs = require('fs');
const path = require('path');

const file = process.argv[2] || path.resolve(__dirname, '..', '..', 'src/data/maps/maps.json');
const maps = JSON.parse(fs.readFileSync(file, 'utf8'));
const REQUIRED = ['id', 'order', 'track', 'level', 'dialect', 'title', 'rule', 'examples', 'learner_trap', 'quick_tip_ar', 'practice_sentence', 'review', 'quiz'];
const LIMIT = { A1: [80, 100], A2: [100, 120], B1: [120, 140], B2: [100, 120], C1: [80, 100] };

const errors = [];
const ids = new Set();
for (const m of maps) {
  const err = (msg) => errors.push(`${m.id || '?'}: ${msg}`);
  for (const k of REQUIRED) if (m[k] === undefined || m[k] === null) err(`missing ${k}`);
  if (ids.has(m.id)) err('duplicate id');
  ids.add(m.id);
  if (!/^[a-z0-9_]+$/.test(String(m.id || ''))) err('bad id');
  if (!['grammar', 'vocab', 'survival'].includes(m.track)) err('bad track');
  if (!['A1', 'A2', 'B1', 'B2', 'C1'].includes(m.level)) err('bad level');
  if (!(m.title && m.title.es && m.title.ar)) err('title needs es+ar');
  if (!(m.rule && m.rule.summary_ar && m.rule.details_ar)) err('rule needs summary_ar+details_ar');
  if (!Array.isArray(m.examples) || m.examples.length < 3 || m.examples.length > 4) err('examples must be 3–4');
  for (const ex of m.examples || []) if (!ex.es || !ex.ar || !ex.tag) err('example needs es+ar+tag');
  if (!(m.learner_trap && m.learner_trap.wrong && m.learner_trap.correct && m.learner_trap.note_ar)) err('learner_trap needs wrong+correct+note_ar');
  if (!m.quick_tip_ar) err('quick_tip_ar missing');
  if (!(m.practice_sentence && m.practice_sentence.es && m.practice_sentence.ar && Array.isArray(m.practice_sentence.focus_words) && m.practice_sentence.focus_words.length)) err('practice_sentence needs es+ar+focus_words');
  const rev = m.review || {};
  if (!Array.isArray(rev.key_points_ar) || rev.key_points_ar.length < 1 || rev.key_points_ar.length > 3) err('review.key_points_ar must be 1–3');
  if (!Array.isArray(rev.recall_items) || rev.recall_items.length < 3 || rev.recall_items.length > 5) err('review.recall_items must be 3–5');
  const quiz = m.quiz || [];
  const types = new Set(quiz.map((q) => q.type));
  for (const t of ['mcq', 'trap_fix', 'speaking']) if (!types.has(t)) err(`quiz missing ${t}`);
  for (const q of quiz) {
    if (q.type === 'mcq') {
      if (!q.question_ar || !Array.isArray(q.options) || q.options.length < 2 || !q.answer || !q.explanation_ar) err('mcq needs question_ar/options/answer/explanation_ar');
      if (q.options && !q.options.includes(q.answer)) err('mcq answer not in options');
    }
    if (q.type === 'trap_fix' && (!q.error || !q.correct || !q.explanation_ar)) err('trap_fix needs error/correct/explanation_ar');
    if (q.type === 'speaking' && (!q.prompt_es || !(Number(q.min_score) >= 80))) err('speaking needs prompt_es and min_score >= 80');
    if (!['mcq', 'trap_fix', 'speaking'].includes(q.type)) err(`unknown quiz type ${q.type}`);
  }
}

const counts = {};
for (const m of maps) counts[m.level] = (counts[m.level] || 0) + 1;
const levelStatus = Object.fromEntries(Object.entries(LIMIT).map(([lv, [min, max]]) => {
  const n = counts[lv] || 0;
  return [lv, n === 0 ? `MISSING (0, target ${min}–${max})` : n < min ? `PARTIAL (${n}/${min}–${max})` : n <= max ? `OK (${n})` : `OVER (${n} > ${max})`];
}));

console.log('maps:', maps.length);
console.log('levels:', JSON.stringify(counts), '\n', levelStatus);
if (errors.length) {
  console.log(`\n${errors.length} contract problem(s):`);
  for (const e of errors.slice(0, 40)) console.log(' ✗', e);
  process.exit(1);
}
console.log('✓ every map satisfies the contract');

