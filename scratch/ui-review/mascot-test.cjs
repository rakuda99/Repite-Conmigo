const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  const emojiShown = await p.evaluate(() => {
    const card = document.querySelector('.rc-slide-up');
    if (!card) return false;
    const spans = [...card.children].map(c=>c.textContent.trim());
    return spans.some(t => /\p{Extended_Pictographic}/u.test(t) && t.length <= 4);
  });
  check('word card shows an illustration', emojiShown);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أمثلة'))?.click());
  await wait(2500);
  const panel = await p.evaluate(() => {
    const card = [...document.querySelectorAll('.rc-card--tint')].find(c=>/استمع|لا يوجد مثال|جاري|مثال آخر/.test(c.innerText));
    return card ? card.innerText.replace(/\s+/g,' ').slice(0,110) : null;
  });
  check('examples no longer crash', !errs.some(e=>/RotateCw/.test(e)), errs.slice(0,2).join(' | ')||'no errors');
  check('examples panel renders', !!panel, panel);
  await p.screenshot({path:'learn-emoji.png'});
  check('no page errors at all', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
