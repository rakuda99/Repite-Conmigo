const fs=require('fs'), path=require('path');
const words=['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias'];
const dir=path.join(__dirname,'transcripts');
const rows=[];
for (const f of fs.readdirSync(dir)) {
  const j=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  const t=(j.text||'').toLowerCase();
  const hits=words.filter(w=>t.includes(w));
  if (hits.length) rows.push({ id:f.replace('.json',''), hits, dur:Math.round(j.duration||0), text:(j.text||'').slice(0,80) });
}
rows.sort((a,b)=>b.hits.length-a.hits.length);
rows.forEach(r=>console.log(`${r.id} | ${r.dur}s | hits=${r.hits.join(', ')} | ${r.text}`));
