const fs = require('fs');
const files = ['curriculum.js','curriculum-extra.js','curriculum-extra2.js'];
let out = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  // split on unit objects by "id: '...'"
  const unitRe = /id:\s*'([a-z0-9_]+)',\s*\n\s*title:\s*'([^']+)',\s*\n\s*level:\s*'([^']+)'/g;
  let m; const units = [];
  while ((m = unitRe.exec(src))) units.push({ id: m[1], title: m[2], level: m[3], at: m.index });
  units.forEach((u, i) => {
    const end = i + 1 < units.length ? units[i+1].at : src.length;
    const slice = src.slice(u.at, end);
    const lessons = [...slice.matchAll(/title:\s*'([^']+)',\s*\n\s*items:\s*\[([\s\S]*?)\]/g)].map(x => ({ title: x[1], items: (x[2].match(/\bI\(/g)||[]).length }));
    const hasDialogue = /dialogue:\s*\{/.test(slice);
    const turns = hasDialogue ? (slice.match(/speaker:/g)||[]).length : 0;
    out.push({ file: f, ...u, lessons, hasDialogue, turns });
    delete out[out.length-1].at;
  });
}
const totalItems = out.reduce((a,u)=>a+u.lessons.reduce((b,l)=>b+l.items,0),0);
const totalLessons = out.reduce((a,u)=>a+u.lessons.length,0);
const dialogues = out.filter(u=>u.hasDialogue);
console.log(JSON.stringify({units: out.length, totalLessons, totalItems, dialogues: dialogues.length}, null, 0));
out.forEach((u,i)=>console.log(`${String(i+1).padStart(2)} | ${u.level} | ${u.title} | ${u.lessons.map(l=>`${l.title}(${l.items})`).join(' + ')} | ${u.hasDialogue?`dialogue:${u.turns/2} turns`:'-'}`));
