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

  const label0 = await p.evaluate(() => document.querySelector('.rc-hero__btn').innerText.replace(/\s+/g,' '));
  check('first run says ابدأ الدرس الأول', /ابدأ الدرس الأول/.test(label0), label0);

  // open the lesson and leave immediately (no answers)
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => document.querySelector('.rc-iconbtn[aria-label="رجوع"]')?.click());
  await wait(900);
  const label1 = await p.evaluate(() => document.querySelector('.rc-hero__btn').innerText.replace(/\s+/g,' '));
  check('after opening it becomes أكمل الدرس الأول', /أكمل الدرس الأول/.test(label1), label1);
  const eyebrow = await p.evaluate(() => document.querySelector('.rc-eyebrow')?.textContent?.trim());
  check('eyebrow says أكمل درسك', /أكمل درسك/.test(eyebrow||''), eyebrow);

  // answer one exercise, leave, expect the position to be shown
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  await p.evaluate(() => {
    const inp=document.querySelector('.rc-input[dir="ltr"]');
    if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
    const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
  });
  await wait(250);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
  await wait(1400);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--plain')].find(b=>b.textContent.includes('إنهاء'))?.click());
  await wait(900);
  const label2 = await p.evaluate(() => document.querySelector('.rc-hero__btn').innerText.replace(/\s+/g,' '));
  check('with progress it shows the exercise number', /أكمل الدرس الأول · التمرين \d/.test(label2), label2);
  await p.screenshot({path:'cta-started.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
