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
  await wait(700);
  const r = await p.evaluate(() => {
    const units = [...document.querySelectorAll('.rc-card')].filter(c=>c.querySelector('.rc-deck__title'));
    const withShield = units.filter(c=>c.querySelector('button[aria-label="المراجعة التراكمية"]')).length;
    const planUnits = units.slice(0,25);
    const planShields = planUnits.filter(c=>c.querySelector('button[aria-label="المراجعة التراكمية"]')).length;
    return { units: units.length, withShield, planShields };
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
