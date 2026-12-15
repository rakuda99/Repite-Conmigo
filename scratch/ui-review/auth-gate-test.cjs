const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  // 1) signed out → gate
  const p1 = await b.newPage();
  await p1.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p1.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.clear(); localStorage.setItem('theme','light');
  });
  await p1.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3500);
  const gate = await p1.evaluate(() => ({
    gate: !!document.querySelector('#auth-email'),
    title: document.body.innerText.includes('أهلاً بك في Repite Conmigo'),
    google: document.body.innerText.includes('Google'),
    magic: document.body.innerText.includes('رابط دخول'),
    skip: document.body.innerText.includes('بدون حساب'),
    hero: !!document.querySelector('.rc-hero__btn')
  }));
  add('auth gate on first open', gate.gate && gate.title, JSON.stringify(gate));
  add('gate offers Google + magic link + offline', gate.google && gate.magic && gate.skip);
  add('path is not reachable behind the gate', !gate.hero);
  await p1.screenshot({path:'auth-gate.png'});

  // 2) offline skip → app opens, choice is remembered
  await p1.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('بدون حساب'))?.click());
  await wait(1200);
  const after = await p1.evaluate(() => ({ hero: !!document.querySelector('.rc-hero__btn'), flag: localStorage.getItem('repite_skip_auth_v1') }));
  add('offline continue opens the path', after.hero && after.flag === '1', JSON.stringify(after));
  await p1.reload({waitUntil:'networkidle2'});
  await wait(4000);
  const persisted = await p1.evaluate(() => !!document.querySelector('.rc-hero__btn'));
  add('skip survives reload (no gate again)', persisted);
  await p1.close();

  // 3) real sign-in with the test account → session persists
  const p2 = await b.newPage();
  await p2.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p2.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','light'); });
  await p2.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3000);
  await p2.evaluate(() => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const email = document.querySelector('#auth-email');
    const pass = document.querySelector('#auth-password');
    set.call(email, 'repite.sync.test@example.com'); email.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pass, 'Test12345!'); pass.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await wait(300);
  await p2.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('تسجيل الدخول'))?.click());
  await wait(10000);
  const signed = await p2.evaluate(() => ({ hero: !!document.querySelector('.rc-hero__btn'), err: document.querySelector('[role="alert"]')?.textContent || '' }));
  add('email/password sign-in reaches the app', signed.hero, JSON.stringify(signed));
  await p2.close();
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();



