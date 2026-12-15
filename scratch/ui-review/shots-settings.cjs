const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('theme','light'); localStorage.setItem('repite_prefs_v1', JSON.stringify({v:1,translationVisible:true,speed:0.75,pauseMs:3000,readMode:'continuous',largeText:false})); });
  await p.goto('http://localhost:5199/?auto=1#/settings', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-seg__item', {timeout:25000});
  await new Promise(r=>setTimeout(r,600));
  await p.evaluate(() => { const el=[...document.querySelectorAll('.rc-eyebrow')].find(x=>x.textContent.includes('الصوت')); if(el) el.scrollIntoView({block:'start'}); });
  await new Promise(r=>setTimeout(r,400));
  await p.screenshot({path:'settings-audio.png'});
  await b.close();
})();
