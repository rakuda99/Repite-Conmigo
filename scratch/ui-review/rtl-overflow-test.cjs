const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const routes = ['/', '/words', '/sentences', '/stories', '/more', '/settings'];
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  for (const mode of ['light','dark']) {
    const p = await b.newPage();
    await p.setViewport({width:360,height:800,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await p.evaluateOnNewDocument((m) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
      localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1');
      localStorage.setItem('theme', m);
      // 3-digit XP in today's counters to reproduce the squeeze
      localStorage.setItem('repite_xp_v1', JSON.stringify({ v: 1, total: 3497, bestCombo: 3, days: { [new Date().toISOString().slice(0,10)]: { xp: 479, ex: 32, ok: 30 } } }));
      const cards = {}; ['hola','adiós','gracias','por favor','buenos días','hasta luego'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
      localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 3, last: new Date().toISOString().slice(0,10), best: 5 }, goal: 20, totals: { r: 40 } }));
    }, mode);
    for (const r of routes) {
      await p.goto(`http://localhost:5299/#${r}`, {waitUntil:'networkidle2'});
      await wait(900);
      const m = await p.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
        bodyScroll: document.body.scrollWidth,
        heroLeft: (() => { const h = document.querySelector('.rc-hero'); if (!h) return null; const b = h.getBoundingClientRect(); return { left: Math.round(b.left), right: Math.round(b.right) }; })(),
        heroPos: (() => { const h = document.querySelector('.rc-hero'); return h ? getComputedStyle(h).position : null; })()
      }));
      check(`${mode} ${r}: no horizontal overflow`, m.scroll <= m.inner && m.bodyScroll <= m.inner, `scroll=${m.scroll} inner=${m.inner}`);
      if (r === '/') check(`${mode} /: hero is centred`, m.heroLeft && m.heroLeft.left >= 8 && Math.abs((m.inner - m.heroLeft.right) - m.heroLeft.left) <= 3, JSON.stringify(m.heroLeft));
    }
    await p.close();
  }
  // lesson screen
  const p = await b.newPage();
  await p.setViewport({width:360,height:800,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  const lesson = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  check('lesson: no horizontal overflow', lesson.scroll <= lesson.inner, `scroll=${lesson.scroll} inner=${lesson.inner}`);
  await p.screenshot({path:'rtl-360-lesson.png'});
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(900);
  await p.screenshot({path:'rtl-360-home.png'});
  await b.close();
  console.log(results.join('\n'));
  const fails = results.filter(r=>r.startsWith('FAIL')).length;
  console.log(`\n${results.length - fails}/${results.length} passed`);
})();
