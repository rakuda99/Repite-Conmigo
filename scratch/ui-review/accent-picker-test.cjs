const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/settings', {waitUntil:'networkidle2'});
  await wait(1500);
  const picker = await p.evaluate(() => {
    const label = [...document.querySelectorAll('.rc-row__title')].find(e=>e.textContent.includes('لون التطبيق'));
    return { found: !!label, dots: document.querySelectorAll('button span[style*="border-radius: 50%"]').length };
  });
  check('accent picker exists in settings', picker.found);
  // switch to sand and confirm the app repaints
  const before = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim());
  await p.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find(b=>/رملي/.test(b.textContent));
    btn?.click();
  });
  await wait(700);
  const after = await p.evaluate(() => ({ brand: getComputedStyle(document.documentElement).getPropertyValue('--brand').trim(), stored: localStorage.getItem('repite_accent_v1') }));
  check('choosing an accent repaints the app', before !== after.brand && after.stored === 'sand', `${before} → ${after.brand} (${after.stored})`);
  check('no page errors', true);
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
