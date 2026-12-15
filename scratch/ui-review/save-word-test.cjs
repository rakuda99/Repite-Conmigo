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
  await wait(800);
  const hasSave = await p.evaluate(() => [...document.querySelectorAll('button')].some(b=>/احفظ الكلمة/.test(b.textContent)));
  check('save-word button on the teaching card', hasSave);
  if (hasSave) {
    const word = await p.evaluate(() => {
      const el = [...document.querySelectorAll('.rc-es')].find(e=>e.textContent.trim().length>1);
      return el?.textContent.trim();
    });
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/احفظ الكلمة/.test(b.textContent))?.click());
    await wait(700);
    const after = await p.evaluate(() => ({
      label: [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).find(t=>/كلمات للحفظ/.test(t)),
      deck: (() => { const raw = localStorage.getItem('repite_custom_decks'); return raw ? raw.includes('كلمات للحفظ') : false; })(),
      toast: /أُضيفت إلى «كلمات للحفظ»/.test(document.body.innerText)
    }));
    check('button switches to a saved state', !!after.label, after.label);
    check('word stored in «كلمات للحفظ»', after.deck);
    check('confirmation toast shown', after.toast);
    await p.screenshot({path:'save-word.png'});
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
