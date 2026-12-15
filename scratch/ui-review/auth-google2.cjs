const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const navs = [];
  p.on('framenavigated', f => { if (f === p.mainFrame()) navs.push(f.url().slice(0, 60)); });
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3500);
  console.log('clean gate (no error on boot):', await p.evaluate(() => !document.querySelector('[role="alert"]')));
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Google'))?.click());
  await wait(9000);
  const st = await p.evaluate(() => {
    const a = document.querySelector('[role="alert"]');
    return { text: a?.innerText.replace(/\s+/g,' ').trim() || '', code: a?.getAttribute('data-auth-error') || '', hero: !!document.querySelector('.rc-hero__btn') };
  });
  console.log('after Google:', JSON.stringify(st));
  console.log('navigations:', JSON.stringify(navs.slice(-3)));
  await b.close();
})();
