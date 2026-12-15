const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
async function run(vp) {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:vp.w,height:vp.h,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(600);
  for (let i=0;i<25;i++){
    const title = await p.evaluate(() => document.querySelector('.rc-topbar')?.innerText.replace(/\s+/g,' ').slice(0,20) || '');
    if (/نتيجة/.test(title)) break;
    const hasBoard = await p.evaluate(() => document.querySelectorAll('[data-match-key]').length > 0);
    if (hasBoard) {
      await p.evaluate(async () => {
        const cells = [...document.querySelectorAll('[data-match-key]')];
        const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];
        for (const k of keys) {
          const l = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
          const r = document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]');
          if (l && r && !l.disabled && !r.disabled) {
            l.click(); await new Promise(x=>setTimeout(x,60));
            r.click(); await new Promise(x=>setTimeout(x,60));
            document.querySelector('[data-match-check]')?.click();
            await new Promise(x=>setTimeout(x,120));
          }
        }
      });
      await wait(800);
      await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('متابعة'))?.click());
      await wait(600);
      continue;
    }
    await p.evaluate(() => {
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[o.length-1].click();
    });
    await wait(900);
  }
  await wait(500);
  const m = await p.evaluate(() => ({
    title: document.querySelector('.rc-topbar')?.innerText.replace(/\s+/g,' ').slice(0,20),
    docH: document.documentElement.scrollHeight,
    innerH: window.innerHeight,
    cardH: (() => { const c = document.querySelector('.rc-card'); return c ? Math.round(c.getBoundingClientRect().height) : null; })(),
    actions: [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/متابعة|العودة|الخروج|أعد هذا/.test(t))
  }));
  check(`${vp.w}x${vp.h}: reached result`, /نتيجة/.test(m.title||''), m.title);
  check(`${vp.w}x${vp.h}: fits one screen`, m.docH <= m.innerH + 2, `docH=${m.docH} innerH=${m.innerH} card=${m.cardH}`);
  check(`${vp.w}x${vp.h}: two actions`, m.actions.length >= 2, m.actions.join(' | '));
  if (vp.w === 390) await p.screenshot({path:'result-one-screen.png'});
  check(`${vp.w}x${vp.h}: no errors`, errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
}
(async () => {
  await run({w:390,h:844});
  await run({w:360,h:800});
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();


