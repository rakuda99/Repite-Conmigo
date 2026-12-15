const fs = require('fs');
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
'          l.click(); r.click();',
'          await new Promise((res) => setTimeout(res, 60));',
'        }',
'      }',
'    });',
'    await wait(700);',
];
const lines = fs.readFileSync('clarity-test.cjs','utf8').split(/\r?\n/);
if (lines.some(l => l.includes('data-match-key'))) console.log('already');
else {
  const idx = lines.findIndex(l => l.includes('while (guard < 14) {'));
  lines.splice(idx + 1, 0, ...snippet);
  fs.writeFileSync('clarity-test.cjs', lines.join('\n'), 'utf8');
  console.log('patched at', idx+1);
}
