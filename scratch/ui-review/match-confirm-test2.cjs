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
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  let found=false;
  for (let i=0;i<10 && !found;i++){
    found = await p.evaluate(() => /اختر الزوج المطابق/.test(document.body.innerText));
    if (found) break;
    await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click(); });
    await wait(160);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(300);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(400);
  }
  const key = await p.evaluate(() => { const es = document.querySelector('[data-match-side="es"]'); es.click(); return es.dataset.matchKey; });
  await wait(250);
  const leftState = await p.evaluate((k) => {
    const el = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, border: cs.borderColor, selected: el.dataset.selected };
  }, key);
  check('picked cell gets a tint + brand ring', leftState.selected === 'true' && /47, 125, 102/.test(leftState.border), JSON.stringify(leftState));
  check('picked background is not near-white', leftState.bg !== 'rgb(255, 255, 255)', leftState.bg);
  await p.evaluate((k) => { document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]').click(); }, key);
  await wait(250);
  const ready = await p.evaluate(() => ({ disabled: document.querySelector('[data-match-check]')?.disabled, matched: document.querySelectorAll('[data-match-key][disabled]').length }));
  check('check enabled only after both picks', ready.disabled === false, JSON.stringify(ready));
  check('no auto-match before تحقق', ready.matched === 0);
  await p.screenshot({path:'match-selected.png'});
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
