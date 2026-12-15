const fs = require('fs');
for (const f of fs.readdirSync('.').filter(x=>x.endsWith('.cjs'))) {
  let s = fs.readFileSync(f,'utf8');
  const before = s;
  s = s.replace(/http:\/\/localhost:5199\/#\//g, 'http://localhost:5199/?auto=1#/')
       .replace(/http:\/\/localhost:5299\/#\//g, 'http://localhost:5299/?auto=1#/');
  if (s !== before) { fs.writeFileSync(f, s, 'utf8'); console.log('patched', f); }
}
