const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  p.on('console', m => { const t = m.text(); if (/font|scale|error/i.test(t)) console.log('console:', t.slice(0,140)); });
  await p.setViewport({width:390,height:844,isMobile:true});
  await p.goto('http://localhost:5299/#/settings', {waitUntil:'networkidle2'});
  await wait(800);
  await p.evaluate(() => { localStorage.setItem('repite_font_scale_v1','xl'); });
  await p.reload({waitUntil:'networkidle2'});
  await wait(1500);
  console.log(await p.evaluate(() => ({
    stored: localStorage.getItem('repite_font_scale_v1'),
    fs: getComputedStyle(document.documentElement).fontSize,
    attr: document.documentElement.getAttribute('data-fs'),
    style: document.documentElement.getAttribute('style')
  })));
  await b.close();
})();
