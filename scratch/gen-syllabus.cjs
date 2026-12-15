const fs = require('fs');
const path = 'D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data';
const files = ['curriculum.js','curriculum-extra.js','curriculum-extra2.js'];
const ORDER = ['greetings','politeness','articles','numbers','verbs','family','adjectives','food','cafe','home','places','prepositions','directions','time','weather','questions','routine','past','plans','clothes','health','animals','work','travel','hobbies'];
const LEVELS = [['A1.1',6],['A1.2',7],['A2.1',6],['A2.2',7]];

let units = [];
for (const f of files) {
  const src = fs.readFileSync(`${path}/${f}`, 'utf8');
  const re = /id:\s*'([a-z0-9_]+)',\s*\n\s*title:\s*'([^']+)',\s*\n\s*level:\s*'([^']+)',\s*\n\s*emoji:\s*'([^']*)',\s*\n\s*objective:\s*'([^']*)'/g;
  let m; const found = [];
  while ((m = re.exec(src))) found.push({ id:m[1], title:m[2], level:m[3], emoji:m[4], objective:m[5], at:m.index });
  found.forEach((u,i) => {
    const end = i+1<found.length ? found[i+1].at : src.length;
    const slice = src.slice(u.at, end);
    const g = slice.match(/grammar:\s*\{\s*\n\s*title:\s*'([^']+)',\s*\n\s*rules:\s*\[([\s\S]*?)\],\s*\n\s*examples:/);
    const gramTitle = g ? g[1] : '';
    const lessons = [];
    const lre = /title:\s*'([^']+)',\s*\n\s*items:\s*\[([\s\S]*?)\n\s*\],/g;
    let lm; let last = 0;
    while ((lm = lre.exec(slice))) {
      const items = [...lm[2].matchAll(/I\('([^']*)',\s*'([^']*)'\)/g)].map(x=>({es:x[1],ar:x[2]}));
      lessons.push({ title: lm[1], items });
      last = lm.index;
    }
    const dlg = slice.match(/dialogue:\s*\{\s*\n\s*context:\s*'([^']*)',\s*\n\s*turns:\s*\[([\s\S]*?)\n\s*\],\s*\n\s*\},/);
    let dialogue = null;
    if (dlg) {
      const turns = [...dlg[2].matchAll(/speaker:\s*'([AB])',\s*es:\s*'([^']*)',\s*ar:\s*'([^']*)'/g)].map(x=>({s:x[1],es:x[2],ar:x[3]}));
      dialogue = { context: dlg[1], turns };
    }
    units.push({ ...u, gramTitle, lessons, dialogue });
  });
}
const byId = Object.fromEntries(units.map(u=>[u.id,u]));
const ordered = ORDER.map(id=>byId[id]).filter(Boolean);
const totalItems = ordered.reduce((a,u)=>a+u.lessons.reduce((b,l)=>b+l.items.length,0),0);

let md = '';
md += `# Spanish Syllabus — Repite Conmigo A1 → A2\n\n`;
md += `**Status:** official course order. The app reads the same order from \`SYLLABUS_ORDER\` in \`src/logic/path.js\`.\n`;
md += `**Scope:** ${ordered.length} units · ${ordered.reduce((a,u)=>a+u.lessons.length,0)} lessons · ${totalItems} items · ${ordered.filter(u=>u.dialogue).length} dialogues.\n`;
md += `**Audience:** Arabic-speaking adults, absolute beginner → basic independence.\n\n`;
md += `## How to use this document\n\n`;
md += `1. Each unit is 2 lessons of 8 items + an optional dialogue lesson, taught in the order listed here.\n`;
md += `2. A unit is passed at 70%; a lesson at 60%. Every third unit closes with a cumulative checkpoint.\n`;
md += `3. Planned pace: 3–4 units per week (≈ 30 min/day) → the full course in 6–7 weeks.\n\n`;
md += `## Sequence rationale (prerequisites)\n\n`;
md += `- **articles before any noun unit** — gender is the frame every noun needs;\n`;
md += `- **verbs (ser/estar/tener/ir/querer + present) before the units that produce sentences**;\n`;
md += `- **politeness in week 1** — survival repair phrases;\n`;
md += `- **places → prepositions → directions** as a chain;\n`;
md += `- **numbers before prices** (food, cafe, clothes, travel);\n`;
md += `- dialogues spread across levels instead of clustered at the end.\n\n`;

md += `## Syllabus at a glance\n\n`;
md += `| # | Level | Unit | Objective | Grammar | Lessons | Dialogue |\n|---|---|---|---|---|---|---|\n`;
let band = 0, pos = 0;
const levelAt = (i) => (i<6?'A1.1':i<13?'A1.2':i<19?'A2.1':'A2.2');
ordered.forEach((u,i) => {
  md += `| ${i+1} | ${levelAt(i)} | ${u.emoji} ${u.title} | ${u.objective} | ${u.gramTitle} | ${u.lessons.map(l=>l.title).join(' · ')}${u.dialogue?' · 💬 '+u.dialogue.context:''} | ${u.dialogue?u.dialogue.turns.length+' turns':'—'} |\n`;
});

md += `\n---\n\n## Units in detail\n\n`;
ordered.forEach((u,i) => {
  md += `### ${i+1}. ${u.emoji} ${u.title} — ${levelAt(i)}\n`;
  md += `**Objective:** ${u.objective}\n`;
  md += `**Grammar:** ${u.gramTitle}\n\n`;
  u.lessons.forEach((l,li) => {
    md += `**Lesson ${li+1} — ${l.title}** (${l.items.length} items)\n\n`;
    md += `| Spanish | Arabic |\n|---|---|\n`;
    l.items.forEach(it => { md += `| ${it.es} | ${it.ar} |\n`; });
    md += `\n`;
  });
  if (u.dialogue) {
    md += `**Dialogue — ${u.dialogue.context}** (${u.dialogue.turns.length} turns)\n\n`;
    u.dialogue.turns.forEach(t => { md += `- ${t.s === 'A' ? '🅰️' : '🅱️'} ${t.es} — ${t.ar}\n`; });
    md += `\n`;
  }
  md += `---\n\n`;
});

md += `## Assessment map\n\n`;
md += `| After unit | Checkpoint | Covers |\n|---|---|---|\n`;
[3,6,9,12,15,18,21,24].forEach(n => { md += `| ${n} | ✅ cumulative | units 1–${n} |\n`; });

md += `\n## Can-do statements (exit level)\n\n`;
md += `By the end of the course the learner can:\n\n`;
md += `- greet, introduce themselves and repair a conversation (\`no entiendo\`, \`¿puede repetir?\`);\n`;
md += `- name and describe family, food, home, clothes, animals, colours;\n`;
md += `- use \`el/la\`, \`un/una\`, agreement and possessives correctly;\n`;
md += `- conjugate the present of regular verbs and use \`ser/estar/tener/ir/querer\`;\n`;
md += `- order in a café, shop for clothes, book a ticket, ask for directions, describe symptoms;\n`;
md += `- narrate the past (pretérito) and future plans (\`ir a\` + inf);\n`;
md += `- hold a 2–3 minute transactional conversation with a patient native speaker.\n`;

fs.writeFileSync('D:/MY DATA/MY APP/Repite Conmigo/docs/SYLLABUS.md', md, 'utf8');
console.log('written', md.length, 'chars;', ordered.length, 'units;', totalItems, 'items');
