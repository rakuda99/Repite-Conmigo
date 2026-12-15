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
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أمثلة'))?.click());
  await wait(7000);
  const ex = await p.evaluate(() => {
    const card = [...document.querySelectorAll('.rc-card--tint')].find(c => /أضف للمراجعة/.test(c.innerText));
    if (!card) return null;
    const moreBtn = [...card.querySelectorAll('button')].map(b=>b.textContent.trim()).find(t=>/مثال آخر/.test(t));
    const sentences = [...card.querySelectorAll('.rc-es')].map(e=>e.textContent.trim());
    return { sentences, more: moreBtn || null };
  });
  check('example panel has content', !!ex, JSON.stringify(ex)?.slice(0,120));
  if (ex) {
    check('multiple examples available', !!ex.more || ex.sentences.length > 1, `${ex.sentences.length} sentence(s), more="${ex.more}"`);
  }
  await p.screenshot({path:'examples-multi.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
})();

