const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERROR:', e.message.slice(0,200)));
  p.on('console', m => { if (m.text().startsWith('[lesson]')) console.log(m.text().slice(0,300)); });
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await wait(3000);
  console.log('body:', await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,160)));
  await b.close();
})();
