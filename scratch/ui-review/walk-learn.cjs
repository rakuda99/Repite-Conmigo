const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.setRequestInterception(true);
  p.on('request', (r) => { if (/groq\.com|tatoeba|translated\.net/.test(r.url())) r.abort(); else r.continue(); });
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(800);
  for (let i = 1; i <= 6; i++) {
    const word = await p.evaluate(() => document.querySelector('.rc-es')?.textContent?.trim() || '');
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أمثلة'))?.click());
    await wait(1400);
    const panel = await p.evaluate(() => {
      const c = [...document.querySelectorAll('.rc-card--tint')].find(x => /أضف للمراجعة|مثال/.test(x.innerText));
      return c ? c.innerText.replace(/\s+/g,' ').slice(0,90) : null;
    });
    console.log(i, JSON.stringify(word), '→', panel);
    // advance to the next teaching card
    await p.evaluate(() => {
      const next = [...document.querySelectorAll('button')].find(b => /التالي|›|→/.test(b.textContent) && !b.disabled);
      if (next) next.click();
    });
    await wait(600);
  }
  await b.close();
})();
