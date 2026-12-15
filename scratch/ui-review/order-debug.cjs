const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const cards = {};
    ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(900);

  // find the first ORDER or TYPING exercise
  let found = null;
  for (let i=0;i<10 && !found;i++){
    const st = await p.evaluate(() => {
      const chips = [...document.querySelectorAll('.rc-chip')].map(c=>c.textContent.trim()).join('|');
      const typing = !!document.querySelector('.rc-input[dir="ltr"]');
      const order = /رتّب/.test(document.body.innerText);
      return { typing, order, chips };
    });
    if (st.typing || st.order) { found = st; break; }
    await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click(); });
    await wait(700);
  }
  check('production exercise reached', !!found, JSON.stringify(found));

  if (found) {
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'zzz'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(2500);
    console.log('BODY:', await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,220)));
    const later = await p.evaluate(() => ({
      sameExercise: !!document.querySelector('.rc-input[dir="ltr"]') || /رتّب/.test(document.body.innerText),
      hasContinue: [...document.querySelectorAll('button')].some(b=>b.textContent.includes('متابعة')),
      sub: document.querySelector('.rc-topbar__sub')?.textContent
    }));
    check('correction persists after 2.5s (no auto-advance)', later.sameExercise, JSON.stringify(later));
    check('a «متابعة» button is offered', later.hasContinue);
    await p.screenshot({path:'order-feedback.png'});
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('متابعة'))?.click());
    await wait(900);
    const advanced = await p.evaluate(() => document.querySelector('.rc-topbar__sub')?.textContent);
    check('tapping متابعة advances', advanced !== later.sub, `${later.sub} → ${advanced}`);
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
