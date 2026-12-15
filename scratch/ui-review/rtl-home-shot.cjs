const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:360,height:800,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear(); localStorage.setItem('theme','light');
    localStorage.setItem('repite_xp_v1', JSON.stringify({ v: 1, total: 3497, bestCombo: 3, days: { [new Date().toISOString().slice(0,10)]: { xp: 479, ex: 32, ok: 30 } } }));
    const cards = {}; ['hola','adiós','gracias','por favor','buenos días','hasta luego'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 3, last: new Date().toISOString().slice(0,10), best: 5 }, goal: 20, totals: { r: 40 } }));
  });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(1200);
  console.log(await p.evaluate(() => {
    const card = [...document.querySelectorAll('.rc-card')].find(c => c.textContent.includes('هدف اليوم'));
    const r = card?.getBoundingClientRect();
    return JSON.stringify({ text: card?.innerText.replace(/\s+/g,' ').slice(0,80), width: r ? Math.round(r.width) : null, left: r ? Math.round(r.left) : null, right: r ? Math.round(r.right) : null });
  }));
  await p.screenshot({path:'rtl-360-home-2.png'});
  await b.close();
})();
