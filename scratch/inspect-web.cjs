const fs=require('fs');
let s=''; for (const f of ['curriculum.js','curriculum-extra.js','curriculum-extra2.js']) s+=fs.readFileSync('data/'+f,'utf8');
const lv=[...s.matchAll(/level:\s*'([^']+)'/g)].map(m=>m[1]);
const c={}; lv.forEach(x=>c[x]=(c[x]||0)+1); console.log('web levels:', c);
const units=[...s.matchAll(/\n    id:\s*'([^']+)'/g)].length; console.log('unit-ish ids:', units);
