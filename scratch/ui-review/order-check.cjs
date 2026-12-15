const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('المسار الكامل'))?.click());
  await wait(600);
  const units = await p.evaluate(() => {
    const headers = [...document.querySelectorAll('.rc-eyebrow')].map(e=>e.textContent.trim()).filter(t=>/A1|A2/.test(t));
    const cards = [...document.querySelectorAll('.rc-card')].filter(c=>c.querySelector('.rc-deck__title'));
    return { headers, titles: cards.slice(0,26).map(c=>c.querySelector('.rc-deck__title').textContent.trim()) };
  });
  console.log('headers:', units.headers.join(' | '));
  console.log('order:', units.titles.slice(0,20).join(' → '));
  await b.close();
})();
