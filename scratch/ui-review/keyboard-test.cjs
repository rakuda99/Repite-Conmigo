const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(600);
  await p.keyboard.press('Tab');
  await wait(200);
  const first = await p.evaluate(() => {
    const el = document.activeElement;
    const cs = el ? getComputedStyle(el) : null;
    return { tag: el?.tagName, text: el?.textContent?.trim().slice(0, 20), top: cs ? cs.top : null, ring: cs ? cs.boxShadow : null };
  });
  console.log('first tab stop:', JSON.stringify(first));
  await p.keyboard.press('Tab');
  await wait(150);
  const second = await p.evaluate(() => { const el = document.activeElement; const cs = el ? getComputedStyle(el) : null; return { tag: el?.tagName, ring: cs ? cs.boxShadow.slice(0, 40) : null }; });
  console.log('second tab stop:', JSON.stringify(second));
  await b.close();
})();
