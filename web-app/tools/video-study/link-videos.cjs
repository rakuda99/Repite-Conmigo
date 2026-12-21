/**
 * link-videos.cjs — links each curriculum unit (and its lessons) to the best
 * matching video lessons (from src/data/videoStudy) by topic category + shared
 * vocabulary. Writes src/data/videoStudyLinks.json:
 *   { "<unitId>": ["<videoId>", ...], ... }  (ranked; first = lesson 0, second = lesson 1)
 *
 *   node web-app/tools/video-study/link-videos.cjs
 */
const fs = require('fs');
const path = require('path');

const WEB = path.resolve(__dirname, '..', '..');
const ROOT = path.resolve(WEB, '..');
const OUT = path.join(WEB, 'src/data/videoStudyLinks.json');
const VIDEOS_DIR = path.join(WEB, 'src/data/videoStudy');

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/[¿?¡!.,;:"'()،؛]/g, ' ').replace(/\s+/g, ' ').trim();

/* unit id -> video categories that fit it (category bonus) */
const AFFINITY = {
  greetings: ['greetings', 'politeness'],
  politeness: ['politeness', 'greetings'],
  articles: ['home', 'food', 'clothes'],
  numbers: ['time'],
  verbs: ['routine', 'feelings', 'other'],
  adjectives: ['feelings', 'weather', 'animals'],
  food: ['food', 'cafe'],
  places: ['travel', 'home'],
  prepositions: ['home', 'travel', 'routine'],
  time: ['time', 'routine'],
  questions: ['politeness', 'feelings'],
  plans: ['travel', 'work', 'other'],
  past: ['feelings', 'other'],
  directions: ['travel', 'home'],
  weather: ['weather', 'clothes'],
  clothes: ['clothes', 'weather'],
  health: ['health'],
  animals: ['animals'],
  work: ['work'],
  travel: ['travel', 'food'],
  home: ['home', 'family'],
  family: ['home', 'feelings'],
  routine: ['routine', 'time'],
  hobbies: ['feelings', 'weather'],
  cafe: ['food', 'cafe'],
};

function loadUnits() {
  let src = '';
  for (const f of ['curriculum.js', 'curriculum-extra.js', 'curriculum-extra2.js']) {
    src += fs.readFileSync(path.join(WEB, 'src/data', f), 'utf8') + '\n';
  }
  const orderSrc = fs.readFileSync(path.join(WEB, 'src/logic/path.js'), 'utf8');
  const ORDER = [...orderSrc.match(/SYLLABUS_ORDER\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  const units = {};
  const re = /id:\s*'([^']+)',\s*\n\s*title:\s*'([^']+)'/g;
  const starts = [];
  let m;
  while ((m = re.exec(src))) starts.push({ id: m[1], title: m[2], at: m.index });
  for (let k = 0; k < starts.length; k += 1) {
    const id = starts[k].id;
    if (!ORDER.includes(id)) continue;
    const block = src.slice(starts[k].at, k + 1 < starts.length ? starts[k + 1].at : src.length);
    const items = [...block.matchAll(/I\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\)/g)].map((x) => x[1].replace(/\\'/g, "'"));
    units[id] = { id, title: starts[k].title, items: [...new Set(items.map(norm).filter(Boolean))] };
  }
  return ORDER.map((id) => units[id]).filter(Boolean);
}

const videos = fs.readdirSync(VIDEOS_DIR)
  .filter((f) => f.endsWith('.json') && f !== 'index.js')
  .map((f) => JSON.parse(fs.readFileSync(path.join(VIDEOS_DIR, f), 'utf8')))
  .filter((v) => v && v.id);

const vText = (v) => {
  const words = (v.vocabulary || []).map((x) => `${x.word || ''} ${x.ar || ''}`).join(' ');
  const lines = (v.subtitles || []).map((s) => `${s.es || ''} ${s.ar || ''}`).join(' ');
  return { words: norm(words), all: norm(`${v.title_ar || ''} ${v.title_es || ''} ${words} ${lines}`) };
};

const units = loadUnits();
const links = {};
let linkedUnits = 0;
for (const u of units) {
  const cats = AFFINITY[u.id] || [];
  const scored = [];
  for (const v of videos) {
    const t = vText(v);
    let score = 0;
    if (cats.includes(v.category)) score += 7;
    // shared vocabulary: the unit's words (or their Arabic meanings) occur in the video
    let shared = 0;
    for (const w of u.items) {
      if (w.length >= 3 && t.all.includes(w)) shared += 1;
    }
    if (shared) score += Math.min(shared, 6) * 2;
    // video vocabulary words occurring in the unit text (reverse)
    const unitAll = u.items.join(' ');
    for (const vw of (v.vocabulary || []).map((x) => norm(x.word)).filter((w) => w.length >= 3)) {
      if (unitAll.includes(vw)) score += 1.5;
    }
    if (score > 0) scored.push({ id: v.id, score, category: v.category });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3);
  links[u.id] = top.map((s) => s.id);
  if (top.length) linkedUnits += 1;
  console.log(u.id.padEnd(14), top.map((s) => `${s.id.slice(-6)}(${s.score}${s.category ? ',' + s.category : ''})`).join('  ').slice(0, 90));
}
fs.writeFileSync(OUT, JSON.stringify(links, null, 1));
console.log('\nunits linked:', linkedUnits, '/', units.length, '→', OUT);
