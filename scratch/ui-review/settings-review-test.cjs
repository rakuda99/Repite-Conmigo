const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/settings', {waitUntil:'networkidle2'});
  await wait(1500);
  const btn = await p.evaluate(() => { const el = document.querySelector('[data-review-preview-btn]'); if (!el) return null; el.scrollIntoView({block:'center'}); return el.innerText.replace(/\s+/g,' ').trim(); });
  console.log('button:', btn);
  await p.evaluate(() => document.querySelector('[data-review-preview-btn]')?.click());
  await wait(2500);
  const st = await p.evaluate(() => { const v = document.querySelector('[data-review-video] video'); return { dialog: !!document.querySelector('[data-review-video]'), w: v?.videoWidth, h: v?.videoHeight, t: v?.currentTime, cap: document.querySelector('[data-review-caption]')?.innerText }; });
  console.log('preview:', JSON.stringify(st));
  await p.screenshot({path:'settings-review-preview.png'});
  await b.close();
})();
