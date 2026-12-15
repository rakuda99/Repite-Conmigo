const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark');
    const words = ['casa','perro','gato','agua','pan','libro','silla','llave','ventana','cama'];
    const cards = {}; words.forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 0, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 30 } }));
  });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(600);
  let captured = false;
  for (let i = 0; i < 20 && !captured; i += 1) {
    const st = await p.evaluate(() => ({
      isImage: /أي صورة تطابق الكلمة/.test(document.body.innerText),
      imgs: [...document.querySelectorAll('.rc-card img')].map(im => ({ src: im.getAttribute('src'), ok: im.naturalWidth > 0 })),
      done: /نتيجة الدرس/.test(document.body.innerText)
    }));
    if (st.done) break;
    if (st.isImage) {
      console.log('IMAGE question:', JSON.stringify(st.imgs));
      await p.screenshot({ path: 'image-photo-question.png' });
      captured = true;
      break;
    }
    // solve whatever is on screen
    await p.evaluate(() => {
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) {
        const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        set.call(inp, 'zzz');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      const chips = document.querySelectorAll('.rc-word-chip:not([disabled])');
      if (chips.length) { chips[0].click(); chips[1]?.click(); return; }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block');
      if (o.length) o[0].click();
    });
    await wait(280);
    await p.evaluate(() => {
      const primary = [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x => x.textContent.includes('تحقق'));
      if (primary) primary.click();
    });
    await wait(380);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x => x.textContent.includes('متابعة'))?.click());
    await wait(500);
  }
  console.log('captured:', captured);
  await b.close();
})();
