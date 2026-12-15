const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  for (const accent of ['sage','sand','indigo']) {
    const p = await b.newPage();
    await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await p.evaluateOnNewDocument((a) => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); localStorage.setItem('repite_accent_v1', a); }, accent);
    await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
    await p.waitForSelector('.rc-hero__btn', {timeout:25000});
    await wait(900);
    const val = await p.evaluate(() => ({ attr: document.documentElement.getAttribute('data-accent'), brand: getComputedStyle(document.documentElement).getPropertyValue('--brand').trim(), bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() }));
    console.log(accent, JSON.stringify(val));
    await p.screenshot({path:`accent-${accent}.png`});
    await p.close();
  }
  await b.close();
})();
