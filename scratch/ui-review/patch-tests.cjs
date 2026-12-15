const fs = require('fs');
const files = ['path-test.cjs','flow-test.cjs','checkpoint-test.cjs','learn-test.cjs','guided-test.cjs','resume-test.cjs','clarity-test.cjs','clarity2-test.cjs'];
const tap = `    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());\n`;
for (const f of files) {
  if (!fs.existsSync(f)) { console.log('missing', f); continue; }
  let src = fs.readFileSync(f, 'utf8');
  if (src.includes('tapContinue inline')) { console.log('already', f); continue; }
  // after each "تحقق" click line, insert a continue tap
  const marker = /(await p\.evaluate\(\(\) => \[\.\.\.document\.querySelectorAll\('\.rc-btn--primary\.rc-btn--block'\)\]\.find\(\(x\) => x\.textContent\.includes\('تحقق'\)\)\?\.click\(\)\);\n)/g;
  let count = 0;
  src = src.replace(marker, (m) => { count += 1; return m + tap.replace('متابعة', 'متابعة'); });
  // also after option clicks (MC) so the loop can advance
  fs.writeFileSync(f, src, 'utf8');
  console.log(f, 'patched', count);
}
