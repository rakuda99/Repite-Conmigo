const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  // answer everything wrong quickly
  for (let i=0;i<14;i++){
    if (await p.evaluate(() => /نسبة الدقة/.test(document.body.innerText))) break;
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'zzz'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[o.length-1].click();
    });
    await wait(180);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(450);
  }
  const failed = await p.evaluate(() => /يحتاج مراجعة|أعد هذا الدرس/.test(document.body.innerText));
  check('lesson failed and shows retry', failed);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/أعد هذا الدرس/.test(b.textContent))?.click());
  await wait(900);
  const reset = await p.evaluate(() => ({
    intro: [...document.querySelectorAll('.rc-btn--lg')].some(b=>/تعلّم|ابدأ/.test(b.textContent)),
    sub: document.querySelector('.rc-topbar__sub')?.textContent,
    examplesOpen: /أضف للمراجعة/.test(document.body.innerText)
  }));
  check('retry returns to the intro cleanly', reset.intro, JSON.stringify(reset));
  // start again and confirm state is fresh (exercise 1, no examples open)
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  const fresh = await p.evaluate(() => ({ sub: document.querySelector('.rc-topbar__sub')?.textContent, ex: /أضف للمراجعة/.test(document.body.innerText) }));
  check('fresh lesson starts at word 1 with examples closed', /1 من/.test(fresh.sub||'') && !fresh.ex, JSON.stringify(fresh));
  check('no page or console errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
