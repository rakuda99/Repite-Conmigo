const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const logs = [];
  p.on('console', m => logs.push(m.type()+': '+m.text().slice(0,140)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1');
    localStorage.setItem('repite_saved_custom_words', JSON.stringify([{es:'padre',ar:'أب'}]));
    window.__pops = 0;
    window.addEventListener('popstate', () => { window.__pops++; });
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:20000});
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-flash', {timeout:20000});
  const r = await p.evaluate(() => {
    const chip=[...document.querySelectorAll('.rc-chip')].find(c=>c.textContent.includes('أمثلة'));
    const before = { pops: window.__pops, state: JSON.stringify(history.state), hlen: history.length };
    chip.click();
    return before;
  });
  await new Promise(r=>setTimeout(r,150));
  const mid = await p.evaluate(() => ({ scrims: document.querySelectorAll('.rc-scrim').length, pops: window.__pops, state: JSON.stringify(history.state), hlen: history.length }));
  await new Promise(r=>setTimeout(r,900));
  const after = await p.evaluate(() => ({ scrims: document.querySelectorAll('.rc-scrim').length, pops: window.__pops, state: JSON.stringify(history.state), hlen: history.length, body: document.body.innerText.slice(0,60) }));
  console.log('before', JSON.stringify(r));
  console.log('mid   ', JSON.stringify(mid));
  console.log('after ', JSON.stringify(after));
  console.log('logs', logs.slice(0,3).join(' | '));
  await b.close();
})();
