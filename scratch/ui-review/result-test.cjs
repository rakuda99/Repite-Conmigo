const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  for (let i=0;i<14;i++){
    if (await p.evaluate(() => document.body.innerText.includes('نتيجة الدرس') || document.body.innerText.includes('دقة'))) break;
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'zzz'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(500);
  }
  const res = await p.evaluate(() => ({
    isResult: /دقة/.test(document.body.innerText),
    buttons: [...document.querySelectorAll('button')].map(b=>b.textContent.replace(/\s+/g,' ').trim()).filter(Boolean),
    hints: [...document.querySelectorAll('.rc-sub')].map(e=>e.textContent.trim()).filter(t=>/يبدأ الدرس|تحفظ/.test(t)),
    mascotTop: (() => { const m=document.querySelector('.rc-mascot'); const r=m?.getBoundingClientRect(); return r ? Math.round(r.top) : null; })(),
    cardTop: (() => { const c=document.querySelector('.rc-card'); const r=c?.getBoundingClientRect(); return r ? Math.round(r.top) : null; })()
  }));
  check('reached the result screen', res.isResult);
  check('retry button names exactly what happens', res.buttons.some(t=>/أعد هذا الدرس/.test(t)), res.buttons.join(' | ').slice(0,120));
  check('each button has an explanation', res.hints.length >= 2, res.hints.join(' / '));
  check('mascot is not clipped by the header', res.mascotTop !== null && res.mascotTop > 70, `mascotTop=${res.mascotTop} cardTop=${res.cardTop}`);
  await p.screenshot({path:'result-clarified.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
