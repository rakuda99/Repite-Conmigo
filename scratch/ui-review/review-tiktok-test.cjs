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
  const v = await p.evaluate(() => {
    const v = document.querySelector('[data-review-video] video');
    const cap = document.querySelector('[data-review-caption]');
    return { w: v?.videoWidth, h: v?.videoHeight, dur: v?.duration, t: v?.currentTime, muted: v?.muted, title: document.querySelector('[data-review-video]')?.innerText.replace(/\s+/g,' ').slice(0,50), caption: cap?.innerText, id: cap?.getAttribute('data-review-active-id'), dir: cap?.getAttribute('dir') };
  });
  add('real cartoon clip loads (720x1280, 39s)', v.w===720 && Math.abs(v.h-1280)<=2 && Math.round(v.dur||0)===39, JSON.stringify(v));
  add('clip is playing', v.t > 0.3, String(v.t));
  add('Arabic caption only (burned ES in the clip)', /[\u0600-\u06FF]/.test(v.caption||'') && v.dir==='rtl', JSON.stringify({caption:v.caption, dir:v.dir}));
  add('audio track is muted by default (autoplay policy)', v.muted === true);
  await wait(4000);
  const v2 = await p.evaluate(() => { const c=document.querySelector('[data-review-caption]'); return { id: c?.getAttribute('data-review-active-id'), caption: c?.innerText }; });
  add('captions follow the clip', v2.id !== v.id, `${v.id} → ${v2.id} · ${v2.caption}`);
  await p.screenshot({path:'review-tiktok.png'});
  await p.evaluate(() => document.querySelector('[data-review-line="6"]')?.click());
  await wait(800);
  const v3 = await p.evaluate(() => { const c=document.querySelector('[data-review-caption]'); const v=document.querySelector('[data-review-video] video'); return { id: c?.getAttribute('data-review-active-id'), t: v?.currentTime }; });
  add('tapping line 6 seeks the clip', v3.id === '6', JSON.stringify(v3));
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

