const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark');
    const words = ['hola','adiós','hasta luego','buenos días','buenas tardes','buenas noches','por favor','gracias'];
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
  await wait(700);
  for (let i = 0; i < 10; i += 1) {
    const st = await p.evaluate(() => ({
      chip: document.querySelector('.rc-chip')?.textContent?.trim(),
      prompt: document.querySelector('.rc-es')?.textContent?.trim() || '',
      tiles: [...document.querySelectorAll('span[role="img"]')].map(s => s.textContent.trim()),
      opts: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length,
      result: /نتيجة الدرس/.test(document.body.innerText)
    }));
    console.log(i, JSON.stringify(st));
    if (st.result) break;
    if (st.tiles.length === 3) { await p.screenshot({path:'image-question.png'}); }
    await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click(); });
    await wait(250);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(450);
  }
  await b.close();
})();
