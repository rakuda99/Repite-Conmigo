const fs = require('fs');
const base = 'D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/';
let all = '';
for (const f of ['curriculum.js','curriculum-extra.js','curriculum-extra2.js']) all += fs.readFileSync(base + f, 'utf8');
const blocks = [...all.matchAll(/grammar:\s*\{([\s\S]*?)\n      \},\n      examples|grammar:\s*\{([\s\S]*?)\n    \},\n    cards/g)];
const found = [...all.matchAll(/grammar:\s*\{[\s\S]*?\n\s{4}\},/g)].map(m => m[0]);
found.forEach((b, i) => console.log('---', i + 1, '---\n' + b.replace(/\s+/g, ' ').slice(0, 400)));
console.log('blocks found:', found.length);
