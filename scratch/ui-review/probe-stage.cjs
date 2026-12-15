const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); });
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
  await wait(900);
  console.log(await p.evaluate(() => {
    const st = document.querySelector('[data-review-stage]');
    const r = st?.getBoundingClientRect();
    const cs = st ? getComputedStyle(st) : null;
    return {
      rect: r ? { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) } : null,
      height: cs?.height, aspect: cs?.aspectRatio, width: cs?.width, maxWidth: cs?.maxWidth, display: cs?.display,
      parent: st?.parentElement ? { w: Math.round(st.parentElement.getBoundingClientRect().width), display: getComputedStyle(st.parentElement).display, flexDir: getComputedStyle(st.parentElement).flexDirection, alignItems: getComputedStyle(st.parentElement).alignItems } : null
    };
  }));
  await b.close();
})();
