const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_prefs_v1', JSON.stringify({v:1,translationVisible:true,speed:0.75,pauseMs:3000,readMode:'continuous',largeText:false})); });
  await p.goto('http://localhost:5199/?auto=1#/settings', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,900));
  await p.evaluate(() => window.scrollTo(0, 620));
  await new Promise(r=>setTimeout(r,400));
  await p.screenshot({path:'settings-audio.png'});
  await p.goto('http://localhost:5199/?auto=1#/stories', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-deck', {timeout:20000});
  await p.evaluate(() => document.querySelector('.rc-deck').click());
  await p.waitForSelector('[data-story-slide]', {timeout:20000});
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({path:'story-final.png'});
  await b.close();
})();
