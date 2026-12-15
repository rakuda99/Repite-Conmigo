const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'domcontentloaded'});
  await p.waitForSelector('#auth-email', { timeout: 25000 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/التشخيص/.test(b.textContent))?.click());
  await wait(400);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/اختبر الاتصال/.test(b.textContent))?.click());
  await wait(3500);
  const diag = await p.evaluate(() => document.querySelector('[data-auth-diag]')?.innerText.replace(/\n+/g,' | ') || null);
  console.log('diag:', diag);
  await p.screenshot({path:'auth-diagnostics.png'});
  await b.close();
})();
