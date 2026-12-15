const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(900);
  const fill = await p.evaluate(() => {
    const f = document.querySelector('.rc-fill');
    const dots = document.querySelectorAll('.rc-dot').length;
    const mascot = !!document.querySelector('.rc-pico-row .rc-mascot');
    const tipEl = f ? f.querySelector('.rc-sub') : null;
    const bar = document.querySelector('.rc-actionbar');
    const btn = bar ? bar.querySelector('button') : null;
    return {
      found: !!f,
      dots,
      mascot,
      tip: tipEl?.textContent?.trim() || '',
      fillH: f ? Math.round(f.getBoundingClientRect().height) : 0,
      btnVisible: btn ? (() => { const r = btn.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; })() : false
    };
  });
  check('empty area filled with a helper block', fill.found && fill.fillH > 60, JSON.stringify(fill).slice(0,140));
  check('mascot + tip + progress dots present', fill.mascot && fill.dots === 8 && fill.tip.length > 10, `dots=${fill.dots} tip=${fill.tip.slice(0,40)}`);
  check('action button still visible', fill.btnVisible);
  await p.screenshot({path:'filled-space.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();


