const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const logs = [];
  p.on('console', m => { if (m.type()==='error'||m.type()==='warning') logs.push(m.type()+': '+m.text().slice(0,160)); });
  p.on('pageerror', e => logs.push('PAGEERROR: '+e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('repite_saved_custom_words', JSON.stringify([{es:'padre',ar:'أب'},{es:'madre',ar:'أم'}])); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:20000});
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-flash', {timeout:20000});
  const found = await p.evaluate(() => {
    const chips=[...document.querySelectorAll('.rc-chip')];
    const ex=chips.find(c=>c.textContent.includes('أمثلة'));
    if (ex) { ex.click(); return true; } return false;
  });
  await new Promise(r=>setTimeout(r,1200));
  const state = await p.evaluate(() => ({
    sheet: !!document.querySelector('.rc-sheet'),
    title: document.querySelector('.rc-sheet__title')?.textContent,
    body: document.querySelector('.rc-sheet')?.innerText?.replace(/\s+/g,' ').slice(0,120)
  }));
  console.log('clicked أمثلة:', found);
  console.log('sheet:', JSON.stringify(state));
  console.log('logs:', logs.slice(0,4).join('\n'));
  await p.screenshot({path:'examples-sheet.png'});
  await b.close();
})();
