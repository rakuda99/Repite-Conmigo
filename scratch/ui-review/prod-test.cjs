const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('repite_saved_custom_words', JSON.stringify([{es:'padre',ar:'أب'}])); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-flash', {timeout:25000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-chip')].find(c=>c.textContent.includes('أمثلة')).click());
  await new Promise(r=>setTimeout(r,1500));
  const st = await p.evaluate(() => ({ sheet: !!document.querySelector('.rc-sheet'), title: document.querySelector('.rc-sheet__title')?.textContent, body: document.querySelector('.rc-sheet')?.innerText.replace(/\s+/g,' ').slice(0,90) }));
  console.log('PROD examples sheet:', JSON.stringify(st));
  await p.screenshot({path:'prod-examples.png'});
  // mic flow: click mic, wait, click stop
  await p.evaluate(() => document.querySelector('.mic-btn').click());
  await new Promise(r=>setTimeout(r,1200));
  await p.evaluate(() => document.querySelector('.mic-btn').click());
  await new Promise(r=>setTimeout(r,3000));
  const ev = await p.evaluate(() => { const t=document.body.innerText; return t.includes('تعذّر') || t.includes('تحليل النطق') ? 'inconclusive-shown' : (t.match(/\d+%/)?.[0] || 'none'); });
  console.log('PROD evaluation state:', ev);
  console.log('errors:', errs.length? errs.slice(0,2).join(' | '):'none');
  await b.close();
})();
