const fs = require('fs');
const base = 'D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/';
let all = '';
for (const f of ['curriculum.js','curriculum-extra.js','curriculum-extra2.js']) all += fs.readFileSync(base + f, 'utf8');
const blocks = all.split(/\n  \{\n/).slice(1);
blocks.forEach((b) => {
  const id = (b.match(/id: '([^']+)'/) || [])[1];
  const items = (b.match(/I\('/g) || []).length;
  const lessons = (b.match(/items: \[/g) || []).length;
  console.log(`${id}: ${lessons} lessons, ${items} items, ${(items / Math.max(lessons,1)).toFixed(1)} per lesson`);
});
