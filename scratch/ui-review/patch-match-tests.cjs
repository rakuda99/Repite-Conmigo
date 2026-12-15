const fs = require('fs');
const files = ['path-test.cjs','learn-test.cjs','checkpoint-test.cjs','typing-test.cjs','cloze-story-test.cjs','verdict-test.cjs','order-feedback-test.cjs'];
const snippet = `
    // solve a matching round if the board is on screen
    await p.evaluate(async () => {
      const cells = [...document.querySelectorAll('[data-match-key]')];
      if (!cells.length) return;
      const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];
      for (const k of keys) {
        const l = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
        const r = document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]');
        if (l && r && !l.disabled && !r.disabled) {
          l.click();
          r.click();
          await new Promise((res) => setTimeout(res, 60));
        }
      }
    });
    await wait(700);
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
    await wait(400);
`;
for (const f of files) {
  if (!fs.existsSync(f)) continue;
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('data-match-key')) { console.log('already', f); continue; }
  const before = s;
  s = s.replace(/(for \(let i = 0; i < \d+; i \+= 1\) \{\n)/, (m) => m + snippet);
  if (s !== before) { fs.writeFileSync(f, s, 'utf8'); console.log('patched', f); }
  else console.log('skipped', f);
}
