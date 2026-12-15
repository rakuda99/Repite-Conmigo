const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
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
  await wait(600);
  for (let i=0;i<24;i++){
    const done = await p.evaluate(() => /نتيجة الدرس/.test(document.body.innerText));
    if (done) break;
    await p.evaluate(() => {
      const chips = document.querySelectorAll('.rc-word-chip:not([disabled])');
      if (chips.length) { chips[0]?.click(); chips[1]?.click(); return; }
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'zz'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block');
      if (o.length) o[o.length-1].click();
    });
    await wait(220);
    await p.evaluate(() => {
      const pr = [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'));
      if (pr) pr.click();
    });
    await wait(320);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(420);
  }
  const st = await p.evaluate(() => ({
    result: /نتيجة الدرس/.test(document.body.innerText),
    reviewBtn: document.querySelector('[data-review-mistakes]')?.textContent?.trim() || null
  }));
  add('result reached', st.result);
  add('mistake-review button offered', !!st.reviewBtn, st.reviewBtn || '');
  if (st.reviewBtn) {
    await p.evaluate(() => document.querySelector('[data-review-mistakes]').click());
    await wait(900);
    const drill = await p.evaluate(() => ({
      label: document.querySelector('.rc-topbar')?.innerText.replace(/\s+/g,' ').slice(0,30),
      isRun: !!document.querySelector('.rc-chip') || /من \d+/.test(document.body.innerText),
      prompt: document.querySelector('.rc-es')?.textContent?.trim() || ''
    }));
    add('drill starts', drill.isRun, JSON.stringify(drill));
    await p.screenshot({path:'mistake-drill.png'});
  }
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
