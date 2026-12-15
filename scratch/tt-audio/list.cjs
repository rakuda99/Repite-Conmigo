const fs=require('fs'), path=require('path');
const dir=path.join(__dirname,'transcripts');
for (const f of fs.readdirSync(dir).sort()) {
  const j=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  console.log(f.replace('.json',''), '|', j.duration ? Math.round(j.duration)+'s' : '?', '|', (j.text||'').replace(/\s+/g,' ').slice(0,110));
}
