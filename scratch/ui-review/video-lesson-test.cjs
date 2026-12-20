const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
async function finishLesson(p) {
  for (let i=0;i<40;i++){
    if (await p.evaluate(() => /نتيجة الدرس/.test(document.body.innerText))) return true;
    await p.evaluate(async () => {
      const cells=[...document.querySelectorAll('[data-match-key]')];
      if (cells.length) { const keys=[...new Set(cells.map(c=>c.dataset.matchKey))]; for (const k of keys) { const l=document.querySelector(`[data-match-key="${k}"][data-match-side="es"]`); const r=document.querySelector(`[data-match-key="${k}"][data-match-side="ar"]`); if (l&&r&&!l.disabled&&!r.disabled) { l.click(); await new Promise(z=>setTimeout(z,60)); r.click(); await new Promise(z=>setTimeout(z,120)); } } return; }
      const chips=document.querySelectorAll('.rc-word-chip:not([disabled])'); if (chips.length) { chips[0]?.click(); await new Promise(z=>setTimeout(z,60)); chips[1]?.click(); return; }
      const inp=document.querySelector('.rc-input[dir="ltr"]'); if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'def'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[o.length-1].click();
      const opt=document.querySelector('.rc-opt:not([disabled])'); opt?.click();
    });
    await wait(260);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(180);
  }
  return false;
}
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message.slice(0,140)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(500);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(400);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(400);
  let ok = await finishLesson(p);
  add('lesson 1 finished', ok);
  for (let k=2;k<=2;k++) {
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>/الدرس التالي/.test(x.textContent))?.click());
    await wait(700);
    // lesson intro: start, then skip the teaching cards
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
    await wait(500);
    const skipped = await p.evaluate(() => { const w=[...document.querySelectorAll('button')].find(x=>/انتقل مباشرة/.test(x.textContent)); if (w) { w.click(); return true; } return false; });
    await wait(500);
    await p.evaluate(async () => {
      for (const sel of ['.rc-word-chip:not([disabled])']) {}
      const cards=[...document.querySelectorAll('.rc-card')];
    });
    const done = await finishLesson(p);
    add(`lesson ${k} finished`, done, `skipIntro=${skipped}`);
  }
  const title = await p.evaluate(() => document.body.innerText.split('\n').find(x=>/فيديو:/.test(x)) || '');
  console.log('RESULT TEXT:', await p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,300)));
  const btn = await p.evaluate(() => document.querySelector('[data-review-video-btn]')?.innerText.trim() || null);
  add('video lesson result offers its review', !!btn, `${btn} · ${title}`);
  if (btn) {
    await p.evaluate(() => document.querySelector('[data-review-video-btn]').click());
    await wait(2200);
    const v = await p.evaluate(() => { const v=document.querySelector('[data-review-video] video'); return { w: v?.videoWidth, t: v?.currentTime, cap: document.querySelector('[data-review-caption]')?.innerText }; });
    add('clip plays from the video lesson', v.w===720 && v.t>0.3, JSON.stringify(v));
    await p.screenshot({path:'video-lesson-result.png'});
  }
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();



