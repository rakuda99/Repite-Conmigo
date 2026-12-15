const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.clear(); localStorage.setItem('theme','light');
  });
  await p.goto('http://localhost:5299/#/settings', {waitUntil:'networkidle2'});
  await wait(1200);
  const base = await p.evaluate(() => ({ fs: getComputedStyle(document.documentElement).fontSize, body: getComputedStyle(document.body).fontSize }));
  add('default scale is 16px root', base.fs === '16px', JSON.stringify(base));
  const controls = await p.evaluate(() => [...document.querySelectorAll('[data-font-scale]')].map(b => b.dataset.fontScale));
  add('four size options in Settings', controls.length === 4, controls.join(','));
  await p.evaluate(() => document.querySelector('[data-font-scale="xl"]')?.click());
  await wait(500);
  const xl = await p.evaluate(() => ({ fs: getComputedStyle(document.documentElement).fontSize, body: getComputedStyle(document.body).fontSize, stored: localStorage.getItem('repite_font_scale_v1'), scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  add('xl scales the root and body', parseFloat(xl.fs) > 16 && parseFloat(xl.body) > 15, JSON.stringify(xl));
  add('xl persists', xl.stored === 'xl', xl.stored || '');
  add('xl keeps 390px width (no overflow)', xl.scroll <= xl.inner, `${xl.scroll}/${xl.inner}`);
  await p.screenshot({path:'font-xl.png'});
  await p.reload({waitUntil:'networkidle2'});
  await wait(1600);
  const after = await p.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  add('scale survives a reload', parseFloat(after) > 16, after);
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();


