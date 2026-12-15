const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(1200);
  console.log('url:', p.url());
  console.log('text:', (await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,120))));
  console.log('buttons:', await p.evaluate(() => [...document.querySelectorAll('button')].map(b=>b.className+'|'+b.textContent.trim().slice(0,18)).slice(0,8)));
  console.log('errors:', errs.slice(0,2));
  await b.close();
})();
