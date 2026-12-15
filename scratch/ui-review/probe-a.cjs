const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  p.on('pageerror', e => console.log('pageerror:', e.message.slice(0,200)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120 Mobile Safari/537.36');
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  for (const t of [1000, 2000, 3000, 5000, 8000]) {
    await wait(t === 1000 ? 1000 : 1000);
    const st = await p.evaluate(() => ({ gate: !!document.querySelector('#auth-email'), hero: !!document.querySelector('.rc-hero__btn'), text: document.body.innerText.replace(/\s+/g,' ').slice(0,60) }));
    console.log(t, JSON.stringify(st));
    if (st.gate || st.hero) break;
  }
  await b.close();
})();
