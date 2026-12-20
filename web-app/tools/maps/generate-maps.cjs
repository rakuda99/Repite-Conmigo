/**
 * generate-maps.cjs — converts the authored A1/A2 curriculum into Visual Maps
 * that satisfy docs/schemas/visual_map.schema.json, and asks Groq for the
 * fields that cannot be derived mechanically (learner_trap, quick_tip_ar,
 * quiz). Writes web-app/src/data/maps/maps.sample.json (dev batch).
 *
 *   node web-app/tools/maps/generate-maps.cjs
 */
const fs = require('fs');
const path = require('path');

const WEB = path.resolve(__dirname, '..', '..');
const ROOT = path.resolve(WEB, '..');
const GROQ = (fs.readFileSync(path.join(WEB, '.env'), 'utf8').match(/^VITE_GROQ_KEY=(.+)$/m) || [])[1]?.trim();
const MODEL = 'openai/gpt-oss-20b';
const OUT = path.join(WEB, 'src/data/maps/maps.json');
const CACHE = path.join(__dirname, 'map-ai-cache.json');

function parseUnits() {
  let src = '';
  for (const f of ['curriculum.js', 'curriculum-extra.js', 'curriculum-extra2.js']) {
    src += fs.readFileSync(path.join(WEB, 'src/data', f), 'utf8') + '\n';
  }
  const orderSrc = fs.readFileSync(path.join(WEB, 'src/logic/path.js'), 'utf8');
  const ORDER = [...orderSrc.match(/SYLLABUS_ORDER\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  const units = {};
  const re = /id:\s*'([^']+)',\s*\n\s*title:\s*'([^']+)'/g;
  let m;
  const starts = [];
  while ((m = re.exec(src))) starts.push({ id: m[1], title: m[2], at: m.index });
  const sliceBrackets = (s, openIdx) => {
    let depth = 0;
    for (let i = openIdx; i < s.length; i += 1) {
      if (s[i] === '[') depth += 1;
      else if (s[i] === ']') {
        depth -= 1;
        if (depth === 0) return s.slice(openIdx, i + 1);
      }
    }
    return '';
  };
  for (let k = 0; k < starts.length; k += 1) {
    const block = src.slice(starts[k].at, k + 1 < starts.length ? starts[k + 1].at : src.length);
    const id = starts[k].id;
    const level = (block.match(/level:\s*'([^']+)'/) || [])[1] || 'A1.1';
    const gIdx = block.indexOf('grammar: {');
    let grammar = { title: '', rules: [], examples: [] };
    if (gIdx >= 0) {
      const g = block.slice(gIdx);
      grammar.title = (g.match(/title:\s*'([^']*)'/) || [])[1] || '';
      const r = (g.match(/rules:\s*\[([\s\S]*?)\]/) || [])[1] || '';
      grammar.rules = [...r.matchAll(/'([^']*)'/g)].map((x) => x[1]);
      const ex = (g.match(/examples:\s*\[([\s\S]*?)\]/) || [])[1] || '';
      grammar.examples = [...ex.matchAll(/\{\s*es:\s*'([^']*)',\s*ar:\s*'([^']*)'\s*\}/g)].map((x) => ({ es: x[1], ar: x[2] }));
    }
    const lIdx = block.indexOf('lessons: [');
    const lessons = [];
    if (lIdx >= 0) {
      const arr = sliceBrackets(block, lIdx + 'lessons: '.length);
      for (const chunk of arr.split(/\{\s*title:/).slice(1)) {
        const lt = (chunk.match(/^\s*'([^']*)'/) || [])[1] || '';
        const items = [...chunk.matchAll(/I\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\)/g)].map((x) => ({ es: x[1].replace(/\\'/g, "'"), ar: x[2].replace(/\\'/g, "'") }));
        if (items.length) lessons.push({ title: lt, items });
      }
    }
    if (id && ORDER.includes(id)) units[id] = { id, title: starts[k].title, level, grammar, lessons };
  }
  return ORDER.map((id) => units[id]).filter(Boolean);
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:"']/g, ' ').replace(/\s+/g, ' ').trim();

function mechanical(unit, lessonIndex, part, items, mapId) {
  const isGrammar = items === null;
  const first = isGrammar ? unit.grammar.examples[0] || unit.lessons[0]?.items?.[0] || { es: '', ar: '' } : items[0];
  const examples = isGrammar
    ? [...unit.grammar.examples, ...(unit.lessons[0]?.items || [])].slice(0, 4).map((x, i) => ({ es: x.es, ar: x.ar, tag: i < unit.grammar.examples.length ? 'grammar' : 'vocab' }))
    : items.map((x) => ({ es: x.es, ar: x.ar, tag: 'vocab' }));
  return {
    id: mapId,
    order: 0,
    track: isGrammar ? 'grammar' : 'vocab',
    level: unit.level.slice(0, 2),
    dialect: 'general',
    title: {
      es: isGrammar ? unit.grammar.title : items.map((x) => x.es).slice(0, 2).join(' · '),
      ar: isGrammar ? unit.grammar.title : `كلمات: ${unit.lessons[lessonIndex]?.title || unit.title}`,
    },
    rule: {
      summary_ar: isGrammar ? unit.grammar.title : `كلمات وعبارات «${unit.lessons[lessonIndex]?.title || unit.title}»`,
      details_ar: isGrammar ? unit.grammar.rules.join(' · ') : items.map((x) => `${x.es} = ${x.ar}`).join('، '),
    },
    examples,
    learner_trap: { wrong: first?.es || '', correct: first?.es || '', note_ar: 'انتبه للنطق والكتابة.' },
    quick_tip_ar: isGrammar ? unit.grammar.rules[0] || 'اقرأ القاعدة ثم طبّقها.' : 'استمع مرة، ردّد مرتين، ثم اكتب الكلمة.',
    practice_sentence: { es: first?.es || '', ar: first?.ar || '', focus_words: items ? items.slice(0, 2).map((x) => x.es) : String(first?.es || '').split(/\\s+/).filter(Boolean).slice(0, 2) },
    review: {
      key_points_ar: isGrammar ? unit.grammar.rules.slice(0, 3) : items.slice(0, 3).map((x) => `${x.es} = ${x.ar}`),
      recall_items: (isGrammar ? unit.lessons[0]?.items || [] : items).slice(0, 5).map((x) => x.es),
    },
    quiz: [
      {
        type: 'mcq',
        question_ar: `ما معنى «${first?.es || ''}»؟`,
        options: [first?.ar || '', ...(unit.lessons[0]?.items || []).filter((x) => x.es !== first?.es).slice(0, 2).map((x) => x.ar)],
        answer: first?.ar || '',
        explanation_ar: `«${first?.es}» تعني «${first?.ar}».`,
      },
      {
        type: 'trap_fix',
        error: first?.es || '',
        question_ar: 'صحّح الجملة',
        correct: first?.es || '',
        explanation_ar: 'راجع الإملاء والنطق.',
      },
      { type: 'speaking', prompt_es: first?.es || '', min_score: 80, explanation_ar: 'انطق العبارة بوضوح.' },
    ],
  };
}

const promptFor = (maps) => `You are a Spanish A1/A2 curriculum designer for Arabic-speaking adults.
For each map below return AI fields. Reply ONLY JSON: {"maps":[{"id":"...","learner_trap":{"wrong":"...","correct":"...","note_ar":"..."},"quick_tip_ar":"...","practice_sentence":{"es":"...","ar":"...","focus_words":["..."]},"quiz":[{"type":"mcq","question_ar":"...","options":["...","...","..."],"answer":"...","explanation_ar":"..."},{"type":"trap_fix","error":"...","question_ar":"صحّح","correct":"...","explanation_ar":"..."},{"type":"speaking","prompt_es":"...","min_score":80,"explanation_ar":"..."}]}]}
Rules: write real mistakes an Arabic-speaking learner makes (articles, gender, ser/estar, pronunciation). The trap_fix error must be a short wrong Spanish string with its correct form. One mcq + one trap_fix + one speaking per map. Speaking prompt_es is a natural short sentence using the map's words. min_score exactly 80. Arabic without diacritics.
MAPS:
${maps.map((m) => JSON.stringify({ id: m.id, level: m.level, title: m.title, rule: m.rule, examples: m.examples, words: m.review.recall_items })).join('\n')}`;

async function aiFor(unitMaps) {
  const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  const todo = unitMaps.filter((m) => !cache[m.id]);
  if (todo.length) {
    for (let attempt = 1; attempt <= 4 && todo.some((m) => !cache[m.id]); attempt += 1) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ}` },
          body: JSON.stringify({ model: MODEL, messages: [{ role: 'user', content: promptFor(unitMaps) }], temperature: 0.3, max_tokens: 3500 }),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        const txt = (j.choices?.[0]?.message?.content || '').replace(/^```json/i, '').replace(/```$/, '').trim();
        const parsed = JSON.parse(txt.match(/\{[\s\S]*\}/)[0]);
        for (const m of parsed.maps || []) {
          if (m.id && m.quiz && m.learner_trap && m.quick_tip_ar && m.practice_sentence) cache[m.id] = m;
        }
        fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1));
      } catch (e) {
        console.log('ai retry', attempt, String(e.message).slice(0, 80));
        await new Promise((r) => setTimeout(r, 4000 * attempt));
      }
    }
  }
  return unitMaps.map((m) => {
    const ai = cache[m.id];
    return ai ? { ...m, learner_trap: ai.learner_trap, quick_tip_ar: ai.quick_tip_ar, practice_sentence: ai.practice_sentence, quiz: ai.quiz } : m;
  });
}

(async () => {
  const units = parseUnits();
  const all = [];
  const perLevelOrder = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
  for (const unit of units) {
    const lvl = unit.level.slice(0, 2);
    const maps = [];
    unit.lessons.forEach((lesson, li) => {
      const half = Math.ceil(lesson.items.length / 2);
      [lesson.items.slice(0, half), lesson.items.slice(half)].forEach((items, pi) => {
        if (!items.length) return;
        const id = `${lvl.toLowerCase()}_${unit.id}_l${li + 1}_${pi + 1}`;
        maps.push(mechanical(unit, li, pi, items, id));
      });
    });
    const gid = `${lvl.toLowerCase()}_${unit.id}_g1`;
    maps.push(mechanical(unit, 0, null, null, gid));
    const withAi = await aiFor(maps);
    for (const m of withAi) {
      perLevelOrder[m.level] += 1;
      m.order = perLevelOrder[m.level];
    }
    all.push(...withAi);
    console.log('unit', unit.id, maps.length, 'maps · total', all.length);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(all, null, 1));
  console.log('written', OUT, all.length, 'maps');
})();

