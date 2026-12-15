const fs = require('fs');
const base = 'D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/';
let all = '';
for (const f of ['curriculum.js','curriculum-extra.js','curriculum-extra2.js']) all += fs.readFileSync(base + f, 'utf8');
const textItems = [...all.matchAll(/I\('([^']*)',\s*'([^']*)'\)/g)].map(m => m[1]);
const sounds = { 'j': 0, 'rr': 0, 'ñ': 0, 'll': 0, 'h-': 0 };
textItems.forEach(w => { if (/j/.test(w)) sounds.j++; if (/rr/.test(w)) sounds.rr++; if (/ñ/.test(w)) sounds['ñ']++; if (/ll/.test(w)) sounds.ll++; if (/^h/.test(w)) sounds['h-']++; });
console.log('words containing tricky sounds:', JSON.stringify(sounds));
const stressExamples = textItems.filter(w => /[áéíóú]/.test(w));
console.log('words with written accents (stress training material):', stressExamples.length);
// does any unit explicitly cover pronunciation?
const hasPron = /pronunciaci|نطق|fonética|حروف العلة/i.test(all);
console.log('pronunciation unit present in data:', hasPron);
const arabicOnly = textItems.filter(w => /[\u0600-\u06FF]/.test(w));
console.log('items with Arabic in the Spanish field:', arabicOnly.length, JSON.stringify(arabicOnly.slice(0, 5)));
