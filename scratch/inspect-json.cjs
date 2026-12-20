const fs=require('fs');
for (const p of ['app/src/main/assets/lessons.json','web-factory/src/lessons.json','web-app/src/data/curriculum.js']) {
  try {
    if (p.endsWith('.json')) {
      const j=JSON.parse(fs.readFileSync(p,'utf8'));
      const arr = Array.isArray(j) ? j : (j.lessons || j.units || Object.values(j));
      console.log('==',p,'top keys:',Array.isArray(j)?'array':Object.keys(j).join(','),'len',Array.isArray(j)?j.length:'');
      console.log(' sample keys:', JSON.stringify(arr[0]).slice(0,600));
    }
  } catch(e){ console.log(p,'ERR',e.message); }
}
