const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'domcontentloaded'});
  await p.waitForSelector('#auth-email', { timeout: 25000 });
  const st = await p.evaluate(() => ({
    build: document.querySelector('[data-auth-build]')?.getAttribute('data-auth-build'),
    google: !!document.querySelector('[data-google-signin]'),
    label: document.querySelector('[data-google-signin]')?.innerText.trim(),
    svg: !!document.querySelector('[data-google-signin] svg'),
    order: [...document.querySelectorAll('.rc-wrap button')].map(b => b.innerText.replace(/\s+/g,' ').trim().slice(0, 28))
  }));
  console.log(JSON.stringify(st, null, 1));
  await p.screenshot({path:'auth-google-button.png'});
  await b.close();
})();
