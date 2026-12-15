const fs = require('fs');
const files = ['path-test.cjs','learn-test.cjs','checkpoint-test.cjs','cloze-story-test.cjs','verdict-test.cjs','order-feedback-test.cjs'];
const snippet = [
'    // solve a matching round if the board is on screen',
'    await p.evaluate(async () => {',
'      const cells = [...document.querySelectorAll(\'[data-match-key]\')];',
'      if (!cells.length) return;',
'      const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];',
'      for (const k of keys) {',
'        const l = document.querySelector(\'[data-match-key="\' + k + \'"][data-match-side="es"]\');',
'        const r = document.querySelector(\'[data-match-key="\' + k + \'"][data-match-side="ar"]\');',
'        if (l && r && !l.disabled && !r.disabled) {',
'          l.click();',
'          r.click();',
'          await new Promise((res) => setTimeout(res, 60));',
'        }',
'      }',
'    });',
'    await wait(700);',
'    await p.evaluate(() => [...document.querySelectorAll(\'button\')].find((b) => b.textContent.includes(\'متابعة\'))?.click());',
'    await wait(400);',
];
for (const f of files) {
  if (!fs.existsSync(f)) continue;
  const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
  if (lines.some((l) => l.includes('data-match-key'))) { console.log('already', f); continue; }
  const idx = lines.findIndex((l) => l.includes('for (let i = 0; i <'));
  if (idx < 0) { console.log('no loop', f); continue; }
  lines.splice(idx + 1, 0, ...snippet);
  fs.writeFileSync(f, lines.join('\n'), 'utf8');
  console.log('patched', f, 'at', idx + 1);
}
