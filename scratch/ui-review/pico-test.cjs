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
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  const idle = await p.evaluate(() => ({ bubble: document.querySelector('.rc-bubble')?.textContent?.trim(), pico: !!document.querySelector('.rc-pico-row .rc-mascot') }));
  check('Pico + bubble show while solving', idle.pico && /فكّر/.test(idle.bubble||''), JSON.stringify(idle));
  await p.screenshot({path:'pico-idle.png'});
  // answer wrongly on purpose (pick the last option)
  await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[o.length-1].click(); });
  await wait(700);
  const after = await p.evaluate(() => ({
    bubble: document.querySelector('.rc-bubble')?.textContent?.trim(),
    cls: document.querySelector('.rc-bubble')?.className,
    mood: document.querySelector('.rc-pico-row .rc-mascot')?.getAttribute('aria-label')
  }));
  check('bubble changes after answering', !!after.bubble && !/فكّر/.test(after.bubble), JSON.stringify(after));
  await p.screenshot({path:'pico-answer.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
