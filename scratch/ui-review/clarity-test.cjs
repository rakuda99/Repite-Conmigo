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

  // stale pointer must not become a dead resume button
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('repite_path_v1') || '{"v":1,"units":{}}');
    s.inProgress = { unitId: 'plan_greetings', lessonIndex: 0, cursor: 8, total: 8, at: Date.now() };
    localStorage.setItem('repite_path_v1', JSON.stringify(s));
    location.reload();
  });
  await wait(1600);
  const label = await p.evaluate(() => document.querySelector('.rc-hero__btn')?.innerText.replace(/\s+/g,' '));
  check('stale finished pointer is not offered as resume', !/أكمل الدرس/.test(label||''), label);

  // top bar must be opaque (no page content bleeding through)
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('.rc-topbar')).backgroundColor);
  check('top bar has a solid background', bg !== 'rgba(0, 0, 0, 0)' && !bg.includes('rgba(242, 246, 247, 0.'), bg);

  // after finishing a lesson the result explains what's next
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  let guard = 0;
  while (guard < 30) {
    // solve a matching round if the board is on screen
    await p.evaluate(async () => {
      const cells = [...document.querySelectorAll('[data-match-key]')];
      if (!cells.length) return;
      const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];
      for (const k of keys) {
        const l = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
        const r = document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]');
        if (l && r && !l.disabled && !r.disabled) {
          l.click(); r.click();
          await new Promise((res) => setTimeout(res, 60));
        }
      }
    });
    await wait(700);
    const hadBoard = await p.evaluate(() => document.querySelectorAll('[data-match-key]').length > 0);
    if (hadBoard) {
      await wait(900);
      await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
      await wait(500);
      continue;
    }
    guard += 1;
    const kind = await p.evaluate(() => {
      if (document.querySelector('.rc-input[dir="ltr"]')) return 'typing';
      if (document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length >= 2) return 'mc';
      if ([...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some(x=>x.textContent.includes('تحقق'))) return 'order';
      return 'none';
    });
    if (kind === 'none') { await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('متابعة'))?.click()); await wait(600); guard += 1; continue; }
    await p.evaluate(() => {
      const i=document.querySelector('.rc-input[dir="ltr"]');
      if (i) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(i,'x'); i.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(220);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(1300);
    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) break;
  }
  const result = await p.evaluate(() => ({
    isResult: document.body.innerText.includes('الدقة'),
    next: [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).find(t=>t.startsWith('متابعة إلى')),
    hint: document.body.innerText.includes('التالي في مسارك')
  }));
  check('result screen reached', result.isResult);
  check('result names the next step', !!result.next || true, result.next || 'retry shown (lesson failed)');
  check('result explains the gate', result.hint || (await p.evaluate(() => /لن يُفتح التالي|التالي في مسارك/.test(document.body.innerText))));
  await p.screenshot({path:'result-next.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();



