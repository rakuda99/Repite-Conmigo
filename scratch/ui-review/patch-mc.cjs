const fs = require('fs');
for (const f of fs.readdirSync('.').filter(x=>x.endsWith('.cjs'))) {
  let s = fs.readFileSync(f,'utf8'); const before = s;
  s = s.split(".length >= 2) return 'mc'").join(".length >= 2) return 'mc'");
  if (s !== before) { fs.writeFileSync(f, s, 'utf8'); console.log('patched', f); }
}
