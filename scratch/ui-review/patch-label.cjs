const fs = require('fs');
for (const f of fs.readdirSync('.').filter(x=>x.endsWith('.cjs'))) {
  let s = fs.readFileSync(f,'utf8'); const before = s;
  s = s.split(".includes('الدقة')").join(".includes('الدقة')");
  if (s !== before) { fs.writeFileSync(f, s, 'utf8'); console.log('patched', f); }
}
