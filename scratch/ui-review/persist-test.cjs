const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const cards = {};
    ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(900);
  for (let i=0;i<8;i++){
    const typing = await p.evaluate(() => !!document.querySelector('.rc-input[dir="ltr"]'));
    if (typing) {
      await p.evaluate(() => {
        const inp = document.querySelector('.rc-input[dir="ltr"]');
        const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
        s.call(inp, 'zzz'); inp.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await wait(200);
      await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
      for (const ms of [600, 1500, 3000, 6000, 10000]) {
        await wait(ms === 600 ? 600 : ms - 0);
        const still = await p.evaluate(() => ({
          banner: /إجابة غير صحيحة|إجابة صحيحة|قريب جدًا/.test(document.body.innerText),
          sub: document.querySelector('.rc-topbar__sub')?.textContent
        }));
        console.log(`t=${ms}ms banner=${still.banner} sub=${still.sub}`);
      }
      break;
    }
    await p.evaluate(() => {
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) return;
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[0].click();
    });
    await wait(900);
  }
  await b.close();
})();
