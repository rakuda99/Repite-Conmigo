const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const cards = {};
    ['hola','adiós','gracias','por favor','buenos días','hasta luego','me llamo','bien'].forEach(w=>{
      cards[w] = { b: 4, due: '2020-01-01', ok: 9, bad: 0, seen: 9 };
    });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v:1, cards, days:{}, streak:{c:1,last:'',best:1}, goal:20, totals:{r:0} }));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  for (let i=0;i<10;i++){
    const info = await p.evaluate(() => {
      const chip = [...document.querySelectorAll('.rc-chip')].map(c=>c.textContent.trim()).find(t=>/اكتب|اختر|استمع|رتّب|أكمل/.test(t));
      return { chip, typing: !!document.querySelector('.rc-input[dir="ltr"]'), opts: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length, check: [...document.querySelectorAll('button')].some(b=>b.textContent.includes('تحقق')) };
    });
    console.log(i, JSON.stringify(info));
    if (info.typing) { console.log('TYPING FOUND at', i); break; }
    await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click(); });
    await wait(250);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(1500);
  }
  await b.close();
})();
