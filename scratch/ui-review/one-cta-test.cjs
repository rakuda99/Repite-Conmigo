const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    // simulate the user's state: a lesson started but only 1 exercise in (cursor 0 = started, nothing answered)
    const today = new Date().toISOString().slice(0,10);
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{}, inProgress:{ unitId:'plan_politeness', lessonIndex:0, cursor:0, total:8, at:Date.now() } }));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  const state = await p.evaluate(() => ({
    eyebrow: document.querySelector('.rc-eyebrow')?.textContent?.trim(),
    buttons: [...document.querySelectorAll('button')].filter(b=>/ابدأ|أكمل|تابع/.test(b.textContent)).map(b=>b.textContent.replace(/\s+/g,' ').trim()),
    resumeBanner: document.body.innerText.includes('درس غير مكتمل')
  }));
  check('no competing resume banner at exercise 1', state.resumeBanner === false);
  check('exactly one start/continue CTA', state.buttons.length === 1, state.buttons.join(' | '));
  check('screen states where to start', /ابدأ من هنا|الخطوة التالية|تابع/.test(state.eyebrow||''), state.eyebrow);
  await p.screenshot({path:'one-cta.png'});

  // with real progress (cursor 3) the banner appears only if it is a different lesson
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('repite_path_v1'));
    s.inProgress = { unitId:'plan_politeness', lessonIndex:0, cursor:3, total:8, at:Date.now() };
    localStorage.setItem('repite_path_v1', JSON.stringify(s));
    location.reload();
  });
  await wait(1600);
  const again = await p.evaluate(() => ({
    buttons: [...document.querySelectorAll('button')].filter(b=>/ابدأ|أكمل|تابع/.test(b.textContent)).map(b=>b.textContent.replace(/\s+/g,' ').trim()),
    eyebrow: document.querySelector('.rc-eyebrow')?.textContent?.trim()
  }));
  check('real progress shows one clear continue action', again.buttons.length === 1, again.buttons.join(' | '));
  check('eyebrow acknowledges unfinished work', /غير مكتمل|تابع/.test(again.eyebrow||''), again.eyebrow);
  await p.screenshot({path:'resume-single.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

