const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear();
    localStorage.setItem('repite_skip_auth_v1','1');
    localStorage.setItem('theme','dark');
    const done = { done: true, attempts: 1, bestAcc: 100, stars: 3, xp: 20 };
    localStorage.setItem('repite_path_v1', JSON.stringify({ units: { plan_greetings: { lessons: { 0: done, 1: done } } } }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(600);
  console.log('home:', await p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,220)));
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(800);
  console.log('after hero:', await p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,260)));
  await b.close();
})();
