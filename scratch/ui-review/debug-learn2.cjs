const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم/.test(x.textContent)).click());
  await wait(500);
  const clicked = await p.evaluate(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة')); if(b){b.click(); return true;} return false; });
  await wait(800);
  const state = await p.evaluate(() => ({
    sub: document.querySelector('.rc-topbar__sub')?.textContent,
    ghosts: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length,
    hasInput: !!document.querySelector('.rc-input'),
    body: document.body.innerText.replace(/\s+/g,' ').slice(0,120)
  }));
  console.log('clicked direct:', clicked);
  console.log('state:', JSON.stringify(state));
  console.log('errors:', errs.slice(0,3).join(' | ')||'none');
  await b.close();
})();
