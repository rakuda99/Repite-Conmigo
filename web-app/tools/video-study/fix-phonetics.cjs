/**
 * fix-phonetics.cjs — the AI sometimes puts the Arabic meaning in phonetic_ar;
 * replace any missing/duplicated guide with a simple Spanish→Arabic
 * transliteration (for the Arabic-speaking learner).
 *   node web-app/tools/video-study/fix-phonetics.cjs
 */
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', '..', 'src/data/videoStudy');

function translit(word) {
  let s = String(word || '').toLowerCase().trim();
  const out = [];
  const push = (x) => out.push(x);
  let i = 0;
  const V = { a: 'ا', e: 'ي', i: 'ي', o: 'و', u: 'و', á: 'ا', é: 'ي', í: 'ي', ó: 'و', ú: 'و', ü: 'و' };
  while (i < s.length) {
    const c = s[i];
    const d = s[i + 1] || '';
    // multi-letter units
    if (c === 'c' && d === 'h') { push('تش'); i += 2; continue; }
    if (c === 'l' && d === 'l') { push('ي'); i += 2; continue; }
    if (c === 'r' && d === 'r') { push('ر'); i += 2; continue; }
    if (c === 'q' && d === 'u') { push('ك'); i += 2; continue; }
    if (c === 'g' && d === 'u' && /[eiéí]/.test(s[i + 2] || '')) { push('غ'); i += 3; continue; }
    if (c === 'g' && /[eiéí]/.test(d)) { push('خ'); i += 1; continue; }
    if (c === 'c' && /[eiéí]/.test(d)) { push('س'); i += 1; continue; }
    if (c === 'c') { push('ك'); i += 1; continue; }
    if (c === 'z') { push('س'); i += 1; continue; }
    if (c === 'j') { push('خ'); i += 1; continue; }
    if (c === 'g') { push('غ'); i += 1; continue; }
    if (c === 'ñ') { push('ني'); i += 1; continue; }
    if (c === 'h') { i += 1; continue; }
    if (c === 'v' || c === 'b') { push('ب'); i += 1; continue; }
    if (c === 'w') { push('و'); i += 1; continue; }
    if (c === 'x') { push('كس'); i += 1; continue; }
    if (c === 'y') { push('ي'); i += 1; continue; }
    if (c === 'u' && /[gq]/.test(s[i - 1] || '') && /[aeiouáéíóú]/.test(d)) { i += 1; continue; }
    if (V[c]) { push(V[c]); i += 1; continue; }
    if (/[a-z]/.test(c)) {
      const map = { d: 'د', f: 'ف', k: 'ك', m: 'م', n: 'ن', p: 'ب', r: 'ر', s: 'س', t: 'ت', l: 'ل' };
      push(map[c] || '');
    }
    i += 1;
  }
  // collapse triple vowels (e.g., "بينتtana" stays readable) and trim
  return out.join('').replace(/اا+/g, 'ا').replace(/يي+/g, 'ي').replace(/وو+/g, 'و');
}

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.js');
let fixed = 0;
for (const f of files) {
  const p = path.join(DIR, f);
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  let changed = false;
  for (const v of j.vocabulary || []) {
    const ph = String(v.phonetic_ar || '').trim();
    const ar = String(v.ar || '').trim();
    if (!ph || ph === ar) {
      const t = translit(v.word);
      if (t) { v.phonetic_ar = t; changed = true; }
    }
  }
  if (changed) { fs.writeFileSync(p, JSON.stringify(j, null, 1)); fixed += 1; }
}
console.log('fixed phonetics in', fixed, 'of', files.length, 'lessons');
