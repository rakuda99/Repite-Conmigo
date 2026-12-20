const fs=require('fs'), path=require('path');
const dir=path.join(__dirname,'transcripts');
const units=JSON.parse(fs.readFileSync('review-report.json','utf8'));
for (const f of fs.readdirSync(dir).sort()) {
  const j=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  console.log(f.replace('.json','').slice(-6), '|', Math.round(j.duration)+'s |', (j.text||'').replace(/\s+/g,' ').slice(0,90));
}
