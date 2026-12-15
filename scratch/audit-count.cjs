const fs = require('fs');
const files = ['curriculum.js','curriculum-extra.js','curriculum-extra2.js'];
const base = 'D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/';
let units = [];
for (const f of files) {
  const src = fs.readFileSync(base + f, 'utf8');
  // crude parse: count I('es','ar') items and lesson titles
  const items = [...src.matchAll(/I\('([^']*)',\s*'([^']*)'\)/g)].map(m => ({ es: m[1], ar: m[2] }));
  const lessons = [...src.matchAll(/title:\s*'([^']+)',\s*\n\s*items:/g)].map(m => m[1]);
  const unitBlocks = src.split(/\n  \{\n/).slice(1);
  units.push({ file: f, items: items.length, lessons: lessons.length, unitBlocks: unitBlocks.length, sampleItems: items.slice(0, 3) });
}
console.log(JSON.stringify(units, null, 1));
