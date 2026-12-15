const fs=require('fs'), path=require('path');
for (const id of ['7710295362967276814','7707689521525165325','7709585730279918862']) {
  const j=JSON.parse(fs.readFileSync(path.join(__dirname,'transcripts',id+'.json'),'utf8'));
  console.log('==', id, j.duration);
  j.segments.forEach(s=>console.log(`[${s.start.toFixed(1)}-${s.end.toFixed(1)}] ${s.text.trim()}`));
}
