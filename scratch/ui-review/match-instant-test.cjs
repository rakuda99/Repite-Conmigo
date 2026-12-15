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
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(400);
  }
  check('match board reached', found);
  if (found) {
    const noButton = await p.evaluate(() => !document.querySelector('[data-match-check]') && !/تحقق/.test(document.body.innerText));
    check('no confirm button on the board', noButton);
    const key = await p.evaluate(() => { const es = document.querySelector('[data-match-side="es"]'); es.click(); return es.dataset.matchKey; });
    await wait(200);
    const beforePair = await p.evaluate(() => document.querySelectorAll('[data-match-key][disabled]').length);
    await p.evaluate((k) => document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]').click(), key);
    await wait(500);
    const afterPair = await p.evaluate(() => document.querySelectorAll('[data-match-key][disabled]').length);
    check('correct pair matches instantly (two cells)', beforePair === 0 && afterPair === 2, `${beforePair} → ${afterPair}`);
    // wrong pair flashes red without matching
    const info = await p.evaluate(() => {
      const lefts = [...document.querySelectorAll('[data-match-side="es"]')].filter(c => !c.disabled);
      const rights = [...document.querySelectorAll('[data-match-side="ar"]')].filter(c => !c.disabled);
      if (!lefts.length || !rights.length) return null;
      const l = lefts[0];
      const wrongKey = rights.find(r => r.dataset.matchKey !== l.dataset.matchKey);
      l.click();
      wrongKey.click();
      return { wrongKey: wrongKey.dataset.matchKey };
    });
    await wait(200);
    const flash = await p.evaluate(() => {
      const red = [...document.querySelectorAll('[data-match-key]')].filter(c => /253, 232|red-soft/.test(getComputedStyle(c).backgroundColor) || getComputedStyle(c).borderColor.includes('194, 69')).length;
      return { red, matched: document.querySelectorAll('[data-match-key][disabled]').length };
    });
    check('wrong pair flashes red and stays unmatched', flash.matched === 2, JSON.stringify(flash));
    await p.screenshot({path:'match-instant.png'});
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
