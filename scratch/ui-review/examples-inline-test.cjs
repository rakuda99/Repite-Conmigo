const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('repite_saved_custom_words', JSON.stringify([{es:'padre',ar:'أب'}])); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-flash', {timeout:25000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-chip')].find(c=>c.textContent.includes('أمثلة')).click());
  await new Promise(r=>setTimeout(r,1500));
  const st = await p.evaluate(() => {
    const panel=[...document.querySelectorAll('div')].find(d=>d.textContent.startsWith('أمثلة واقعية') && d.querySelector('.rc-iconbtn'));
    return { open: !!panel, text: panel ? panel.innerText.replace(/\s+/g,' ').slice(0,140) : null, sheets: document.querySelectorAll('.rc-sheet').length };
  });
  console.log('examples panel:', JSON.stringify(st));
  console.log('errors:', errs.slice(0,2).join(' | ')||'none');
  await p.screenshot({path:'examples-inline.png'});
  await b.close();
})();
