const fs=require('fs'),path=require('path');
const map=JSON.parse(fs.readFileSync('mapping.json','utf8'));
const all=fs.readdirSync(path.join(__dirname,'transcripts')).map(f=>f.replace('.json',''));
const used=new Set(Object.values(map));
console.log('distinct clips in use:',used.size);
console.log('unassigned:', all.filter(i=>!used.has(i)).join(' '));
const vocab=JSON.parse(fs.readFileSync('clip-vocab.json','utf8'));
console.log('vocab:',Object.keys(vocab).length, 'missing:', all.filter(i=>!vocab[i]).join(' '));
