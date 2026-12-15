const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  p.on('console', m => { if (/error|Error/.test(m.text())) console.log('console:', m.text().slice(0,160)); });
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(800);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(900);
  const has = await p.evaluate(() => [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/أمثلة/.test(t)));
  console.log('example buttons:', JSON.stringify(has));
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أمثلة'))?.click());
  for (const ms of [1500, 3000, 6000]) {
    await wait(ms === 1500 ? 1500 : 1500);
    const st = await p.evaluate(() => ({
      loading: /جاري جلب مثال/.test(document.body.innerText),
      text: (() => { const c = [...document.querySelectorAll('.rc-card--tint')].find(x=>/مثال|استمع/.test(x.innerText)); return c ? c.innerText.replace(/\s+/g,' ').slice(0,90) : null; })(),
      store: (() => { const raw = localStorage.getItem('repite_example_cache_v1'); if (!raw) return null; try { const o = JSON.parse(raw); const k = Object.keys(o)[0]; return { k, n: Array.isArray(o[k]) ? o[k].length : 1 }; } catch { return 'parse-error'; } })()
    }));
    console.log(ms, JSON.stringify(st));
  }
  await b.close();
})();
