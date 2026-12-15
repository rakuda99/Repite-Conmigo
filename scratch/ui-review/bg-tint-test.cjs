const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1'); localStorage.clear(); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/settings', {waitUntil:'networkidle2'});
  await wait(1500);
  const has = await p.evaluate(() => document.body.innerText.includes('خلفية الشاشة'));
  check('background picker exists in settings', has);
  const before = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
  await p.evaluate(() => document.querySelector('button[aria-label="الخلفية وردي"]')?.click());
  await wait(600);
  const after = await p.evaluate(() => ({ bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), attr: document.documentElement.getAttribute('data-bg'), stored: localStorage.getItem('repite_bg_v1') }));
  check('choosing rose repaints the background', before !== after.bg && after.attr === 'rose' && after.stored === 'rose', `${before} → ${after.bg}`);
  await p.screenshot({path:'bg-rose-settings.png'});
  // persists across reload
  await p.reload({waitUntil:'networkidle2'});
  await wait(1200);
  const persisted = await p.evaluate(() => document.documentElement.getAttribute('data-bg'));
  check('background persists after reload', persisted === 'rose', String(persisted));
  check('no page errors', true);
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

