const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message.slice(0,120)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(600);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(400);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(500);
  for (let i=0;i<30;i++){
    if (await p.evaluate(() => /نتيجة الدرس/.test(document.body.innerText))) break;
    await p.evaluate(async () => {
      const cells=[...document.querySelectorAll('[data-match-key]')];
      if (cells.length) { const keys=[...new Set(cells.map(c=>c.dataset.matchKey))]; for (const k of keys) { const l=document.querySelector(`[data-match-key="${k}"][data-match-side="es"]`); const r=document.querySelector(`[data-match-key="${k}"][data-match-side="ar"]`); if (l&&r&&!l.disabled&&!r.disabled) { l.click(); await new Promise(z=>setTimeout(z,60)); r.click(); await new Promise(z=>setTimeout(z,120)); } } return; }
      const chips=document.querySelectorAll('.rc-word-chip:not([disabled])'); if (chips.length) { chips[0]?.click(); await new Promise(z=>setTimeout(z,60)); chips[1]?.click(); return; }
      const inp=document.querySelector('.rc-input[dir="ltr"]'); if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'qq'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[o.length-1].click();
    });
    await wait(280);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(200);
  }
  await p.evaluate(() => document.querySelector('[data-review-video-btn]')?.click());
  await wait(2500);
  const v1 = await p.evaluate(() => {
    const v = document.querySelector('[data-review-video] video');
    return { w: v?.videoWidth, h: v?.videoHeight, dur: v?.duration, time: v?.currentTime, paused: v?.paused, placeholder: !!document.querySelector('[data-review-placeholder]'), cap: document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id') };
  });
  add('mp4 loads in the player', v1.w === 720 && v1.h === 1280, JSON.stringify(v1));
  add('clip plays (currentTime advances)', v1.time > 0.5, String(v1.time));
  add('no placeholder when the clip exists', !v1.placeholder);
  await wait(4500);
  const v2 = await p.evaluate(() => {
    const v = document.querySelector('[data-review-video] video');
    return { time: v?.currentTime, cap: document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id') };
  });
  add('captions follow the real video time', v2.cap !== v1.cap && v2.time > v1.time, JSON.stringify({ from: v1.cap, to: v2.cap, t: v2.time }));
  await p.evaluate(() => document.querySelector('[data-review-line="9"]')?.click());
  await wait(900);
  const v3 = await p.evaluate(() => {
    const v = document.querySelector('[data-review-video] video');
    return { time: v?.currentTime, cap: document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id') };
  });
  add('tapping line 9 seeks the video', v3.cap === '9' && v3.time >= 27.4, JSON.stringify(v3));
  await p.screenshot({path:'review-video-real.png'});
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
