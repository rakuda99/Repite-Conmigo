const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message.slice(0,140)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(600);
  for (let i=0;i<30;i++){
    const st = await p.evaluate(() => ({ res: /نتيجة الدرس/.test(document.body.innerText), btn: !!document.querySelector('[data-review-video-btn]') }));
    if (st.res) break;
    await p.evaluate(async () => {
      const cells = [...document.querySelectorAll('[data-match-key]')];
      if (cells.length) { const keys=[...new Set(cells.map(c=>c.dataset.matchKey))]; for (const k of keys) { const l=document.querySelector(`[data-match-key="${k}"][data-match-side="es"]`); const r=document.querySelector(`[data-match-key="${k}"][data-match-side="ar"]`); if (l&&r&&!l.disabled&&!r.disabled) { l.click(); await new Promise(z=>setTimeout(z,60)); r.click(); await new Promise(z=>setTimeout(z,120)); } } return; }
      const chips = document.querySelectorAll('.rc-word-chip:not([disabled])'); if (chips.length) { chips[0]?.click(); await new Promise(z=>setTimeout(z,60)); chips[1]?.click(); return; }
      const inp = document.querySelector('.rc-input[dir="ltr"]'); if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'qq'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[o.length-1].click();
    });
    await wait(300);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(220);
  }
  const st = await p.evaluate(() => ({ res: /نتيجة الدرس/.test(document.body.innerText), btn: document.querySelector('[data-review-video-btn]')?.innerText.trim() || null }));
  add('result reached', st.res);
  add('visual review button offered', !!st.btn, st.btn || '');
  if (st.btn) {
    await p.evaluate(() => document.querySelector('[data-review-video-btn]').click());
    await wait(900);
    const opened = await p.evaluate(() => ({
      dialog: !!document.querySelector('[data-review-video]'),
      caption: document.querySelector('[data-review-caption]')?.innerText || '',
      activeId: document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id'),
      marked: [...document.querySelectorAll('[data-target-word]')].map(e=>e.textContent),
      lines: document.querySelectorAll('[data-review-line]').length,
      placeholder: !!document.querySelector('[data-review-placeholder]')
    }));
    add('player opens with captions', opened.dialog && !!opened.caption, JSON.stringify(opened).slice(0,160));
    add('target words are highlighted', opened.marked.length > 0, opened.marked.join(','));
    add('all 11 lines listed', opened.lines === 11, String(opened.lines));
    await p.screenshot({path:'review-video-open.png'});
    await wait(4200);
    const moved = await p.evaluate(() => document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id'));
    add('captions advance with time', moved !== opened.activeId, `${opened.activeId} → ${moved}`);
    await p.evaluate(() => document.querySelector('[data-review-line="7"]').click());
    await wait(700);
    const jumped = await p.evaluate(() => document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id'));
    add('tapping a line replays it', jumped === '7', String(jumped));
    await p.evaluate(() => document.querySelector('[data-review-replay]').click());
    await wait(400);
    const replayed = await p.evaluate(() => document.querySelector('[data-review-caption]')?.getAttribute('data-review-active-id'));
    add('replay line stays on that line', replayed === '7', String(replayed));
    await p.evaluate(() => document.querySelector('[data-review-close]').click());
    await wait(400);
    const closed = await p.evaluate(() => ({ dialog: !!document.querySelector('[data-review-video]'), res: /نتيجة الدرس/.test(document.body.innerText) }));
    add('close returns to the result screen', !closed.dialog && closed.res, JSON.stringify(closed));
  }
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
