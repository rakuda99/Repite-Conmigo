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

  // lesson 1 should be short (8 exercises)
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  const learnSub = await p.evaluate(() => document.querySelector('.rc-topbar__sub')?.textContent);
  check('first lesson uses 6 teaching cards', /من 6/.test(learnSub||''), learnSub);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  const sub = await p.evaluate(() => document.querySelector('.rc-topbar__sub')?.textContent);
  check('first lesson has 8 exercises', /من 8/.test(sub||''), sub);

  // answer two, then leave
  for (let i=0;i<2;i++){
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(1300);
  }
  const beforeExit = await p.evaluate(() => JSON.parse(localStorage.getItem('repite_path_v1')||'{}').inProgress);
  check('in-progress saved', !!beforeExit && beforeExit.cursor >= 2, beforeExit ? `cursor=${beforeExit.cursor}` : 'none');
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--plain')].find(b=>b.textContent.includes('إنهاء'))?.click());
  await wait(900);
  const resumeLabel = await p.evaluate(() => document.querySelector('.rc-hero__btn')?.innerText.replace(/\s+/g,' '));
  check('home offers resume', /أكمل/.test(resumeLabel||''), resumeLabel);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(900);
  const resumed = await p.evaluate(() => ({
    sub: document.querySelector('.rc-topbar__sub')?.textContent,
    intro: [...document.querySelectorAll('.rc-btn--lg')].length,
  }));
  check('resume jumps straight into the lesson', resumed.intro === 0, `sub=${resumed.sub}`);
  await p.screenshot({path:'resume.png'});

  // checkpoint only every third unit
  await p.evaluate(() => { window.location.hash = '#/'; });
  await wait(900);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('المسار الكامل'))?.click());
  await wait(600);
  const shields = await p.evaluate(() => document.querySelectorAll('button[aria-label="المراجعة التراكمية"]').length);
  const units = await p.evaluate(() => document.querySelectorAll('.rc-deck__title').length);
  check('checkpoint only on every third unit', shields === Math.floor(units/3), `shields=${shields} units=${units}`);
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

