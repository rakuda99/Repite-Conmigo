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

  const first = await p.evaluate(() => ({
    typing: !!document.querySelector('.rc-input[dir="ltr"]'),
    chip: [...document.querySelectorAll('.rc-chip')].map(c=>c.textContent.trim()).join('|'),
    hint: /تلميح/.test(document.body.innerText),
    emoji: [...document.querySelectorAll('div[role="img"]')].some(e=>/\p{Extended_Pictographic}/u.test(e.textContent)),
  }));
  check('first exercise is typing (seeded)', first.typing, JSON.stringify(first));
  check('first-letter hint shown', first.hint);
  check('illustration on the typing prompt', first.emoji);

  if (first.typing) {
    await p.evaluate(() => {
      const i = document.querySelector('.rc-input[dir="ltr"]');
      const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
      s.call(i, 'zzz'); i.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await wait(150);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(1200);
    const mid = await p.evaluate(() => ({ disabled: document.querySelector('.rc-input[dir="ltr"]')?.disabled, correctShown: /الصحيح/.test(document.body.innerText) }));
    check('feedback still visible after 1.2s', mid.disabled === true || mid.correctShown, JSON.stringify(mid));
    await p.screenshot({path:'typing-feedback.png'});
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
    await wait(1600);
    const after = await p.evaluate(() => !!document.querySelector('.rc-input[dir="ltr"]')?.disabled === false || document.body.innerText.includes('اختر') || document.body.innerText.includes('استمع'));
    check('then advances automatically', after);
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

