const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:360,height:800,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(1000);
  const top0 = await p.evaluate(() => Math.round(document.querySelector('.rc-topbar').getBoundingClientRect().top));
  await p.evaluate(() => window.scrollTo(0, 600));
  await wait(400);
  const after = await p.evaluate(() => ({
    top: Math.round(document.querySelector('.rc-topbar').getBoundingClientRect().top),
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
    fab: (() => { const f = document.querySelector('.rc-fab'); if (!f) return null; const r = f.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })()
  }));
  check('top bar stays sticky after scrolling', Math.abs(after.top) <= 1, `top=${after.top} (was ${top0})`);
  check('no overflow while scrolled', after.scroll <= after.inner, `${after.scroll}/${after.inner}`);
  if (after.fab) check('FAB is 54×54 again', after.fab.w === 54 && after.fab.h === 54, JSON.stringify(after.fab));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
