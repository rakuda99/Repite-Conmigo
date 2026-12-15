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
  check('match board reached', found);
  if (found) {
    const before = await p.evaluate(() => ({
      done: document.querySelectorAll('[data-match-key][disabled]').length,
      checkDisabled: document.querySelector('[data-match-check]')?.disabled
    }));
    check('nothing matched before confirming', before.done === 0, JSON.stringify(before));
    check('check button disabled until both sides are picked', before.checkDisabled === true);
    // pick one pair (both sides) and inspect the selected colour
    const sel = await p.evaluate(() => {
      const es = document.querySelector('[data-match-side="es"]');
      const key = es.dataset.matchKey;
      es.click();
      const ar = document.querySelector('[data-match-key="' + key + '"][data-match-side="ar"]');
      ar.click();
      const cs = getComputedStyle(es);
      return { bg: cs.backgroundColor, border: cs.borderColor, width: cs.borderWidth, selected: es.dataset.selected, checkDisabled: document.querySelector('[data-match-check]')?.disabled };
    });
    check('selected cell is tinted and ringed', sel.selected === 'true' && sel.width === '2px', JSON.stringify(sel));
    check('check button becomes enabled', sel.checkDisabled === false);
    // still unmatched until we press تحقق
    const mid = await p.evaluate(() => document.querySelectorAll('[data-match-key][disabled]').length);
    check('pair is not matched automatically', mid === 0, `matched=${mid}`);
    await p.screenshot({path:'match-selected.png'});
    await p.evaluate(() => document.querySelector('[data-match-check]').click());
    await wait(400);
    const after = await p.evaluate(() => document.querySelectorAll('[data-match-key][disabled]').length);
    check('pressing تحقق matches the pair', after === 2, `matched cells=${after}`);
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
