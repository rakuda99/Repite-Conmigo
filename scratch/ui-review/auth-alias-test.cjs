const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'domcontentloaded'});
  await p.waitForSelector('#auth-email', { timeout: 25000 });

  // reuse the existing test account with a wrong password → needsReset appears
  await p.evaluate(() => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const e = document.querySelector('#auth-email'); const pw = document.querySelector('#auth-password');
    set.call(e, 'repite.sync.test@example.com'); e.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pw, 'WrongPass999!'); pw.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await wait(200);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/تسجيل الدخول/.test(b.textContent))?.click());
  await wait(6000);
  const st = await p.evaluate(() => ({
    reset: !!document.querySelector('[data-reset-password]'),
    alias: !!document.querySelector('[data-use-alias]'),
    code: document.querySelector('[role="alert"]')?.getAttribute('data-auth-error') || ''
  }));
  add('reset + alias shortcuts offered on a wrong password', st.reset && st.alias, JSON.stringify(st));

  await p.evaluate(() => document.querySelector('[data-use-alias]')?.click());
  await wait(400);
  const alias = await p.evaluate(() => ({
    email: document.querySelector('#auth-email')?.value,
    notice: document.querySelector('[role="status"]')?.innerText.replace(/\s+/g,' ').slice(0,60) || ''
  }));
  add('alias button rewrites the address', alias.email === 'repite.sync.test+repite@example.com', JSON.stringify(alias));

  // the alias must create a fresh account on the spot
  await p.evaluate(() => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const pw = document.querySelector('#auth-password');
    set.call(pw, 'NewPass12345!'); pw.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await wait(150);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/تسجيل الدخول/.test(b.textContent))?.click());
  let hero = false;
  for (let i=0;i<15;i++){ await wait(1000); hero = await p.evaluate(() => !!document.querySelector('.rc-hero__btn')); if (hero) break; }
  add('alias account signs in immediately', hero);
  await p.screenshot({path:'auth-alias.png'});
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
