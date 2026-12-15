const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  console.log('brand:', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand')));
  console.log('bg:', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg')));
  await p.screenshot({path:'calm-home.png'});
  // dark
  await p.evaluate(() => { localStorage.setItem('theme','dark'); location.reload(); });
  await wait(2000);
  await p.screenshot({path:'calm-home-dark.png'});
  await b.close();
})();
