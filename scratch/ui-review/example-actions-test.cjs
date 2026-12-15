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
  await wait(700);
  // open examples on the teaching card
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أمثلة'))?.click());
  await wait(2500);
  const ex = await p.evaluate(() => {
    const card = [...document.querySelectorAll('.rc-card--tint')].find(c=>/أضف للمراجعة/.test(c.innerText));
    return card ? {
      text: card.innerText.replace(/\s+/g,' ').slice(0,120),
      mic: /تدرّب على النطق/.test(card.innerText),
      add: /أضف للمراجعة/.test(card.innerText)
    } : null;
  });
  check('example has pronunciation practice', !!ex && ex.mic, ex ? ex.text : 'not found');
  check('example can be saved for review', !!ex && ex.add);
  if (ex && ex.add) {
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أضف للمراجعة'))?.click());
    await wait(600);
    const saved = await p.evaluate(() => {
      const raw = localStorage.getItem('repite_custom_decks');
      return raw && /جمل للمراجعة/.test(raw) ? JSON.parse(raw) : null;
    });
    check('sentence stored in «جمل للمراجعة»', Array.isArray(saved) ? saved.length > 0 : Boolean(saved), saved ? 'deck saved' : 'missing');
  }
  await p.screenshot({path:'example-actions.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
