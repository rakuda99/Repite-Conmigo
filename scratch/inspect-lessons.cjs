const fs=require('fs');
const j=JSON.parse(fs.readFileSync('app/src/main/assets/lessons.json','utf8'));
let total=0;
for (const [k,v] of Object.entries(j)) {
  const lessons=v.length; let sents=0; const fields=new Set();
  for (const l of v) { sents+=(l.sentences||[]).length; for (const f of Object.keys(l)) fields.add(f); }
  total+=sents;
  console.log(`${k} | lessons ${lessons} | sentences ${sents} | lesson fields: ${[...fields].join(',')}`);
}
console.log('TOTAL sentences', total);
const all=Object.values(j).flat();
console.log('fields across all lessons:', [...new Set(all.flatMap(l=>Object.keys(l)))].join(', '));
console.log('sentence fields:', [...new Set(all.flatMap(l=>(l.sentences||[]).flatMap(s=>Object.keys(s))))].join(', '));
console.log('has level?:', all.filter(l=>l.level).length, ' has order?:', all.filter(l=>l.order!==undefined).length, ' has quiz?:', all.filter(l=>l.quiz).length, ' has review?:', all.filter(l=>l.review).length);
