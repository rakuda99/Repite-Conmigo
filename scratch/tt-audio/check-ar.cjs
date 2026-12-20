const fs=require('fs');
let bad=0,total=0;
for (const f of fs.readdirSync('.').filter(f=>f.endsWith('.json'))) {
  const j=JSON.parse(fs.readFileSync(f,'utf8'));
  for (const s of j.subtitles) { total++; if (!s.ar) bad++; }
}
console.log('lines', total, 'missing ar', bad);
