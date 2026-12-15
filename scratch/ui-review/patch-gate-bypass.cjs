const fs = require('fs');
let changed = 0;
for (const f of fs.readdirSync('.').filter((x) => x.endsWith('.cjs'))) {
  let s = fs.readFileSync(f, 'utf8');
  if (!s.includes('.rc-hero__btn') || s.includes('repite_skip_auth_v1')) continue;
  const before = s;
  s = s.split('localStorage.clear();').join("localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1');");
  if (s !== before) { fs.writeFileSync(f, s); changed += 1; console.log('patched', f); }
}
console.log('files patched:', changed);
