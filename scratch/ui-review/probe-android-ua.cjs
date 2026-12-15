const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  p.on('pageerror', e => console.log('pageerror:', e.message.slice(0,160)));
  p.on('console', m => { const t=m.text(); if (/error|Error/.test(t)) console.log('console:', t.slice(0,160)); });
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120 Mobile Safari/537.36');
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(4000);
  console.log('text:', (await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,160))));
  console.log('has email field:', await p.evaluate(() => !!document.querySelector('#auth-email')));
  await b.close();
})();
