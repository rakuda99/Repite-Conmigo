const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120 Mobile Safari/537.36';

async function scenario(browserFactory, mail, pass, label) {
  const b = await browserFactory();
  const p = await b.newPage();
  p.on('pageerror', e => console.log(label, 'pageerror:', e.message.slice(0,120)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.setUserAgent(UA);
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'domcontentloaded'});
  try { await p.waitForSelector('#auth-email', { timeout: 25000 }); }
  catch { console.log(label, 'no gate →', (await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,90)))); await p.close(); return null; }
  await p.evaluate(({ mail, pass }) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const e = document.querySelector('#auth-email'); const pw = document.querySelector('#auth-password');
    set.call(e, mail); e.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pw, pass); pw.dispatchEvent(new Event('input', { bubbles: true }));
  }, { mail, pass });
  await wait(250);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /تسجيل الدخول|إنشاء الحساب/.test(b.textContent))?.click());
  let hero = false;
  for (let i = 0; i < 20; i++) { await wait(1000); hero = await p.evaluate(() => !!document.querySelector('.rc-hero__btn')); if (hero) break; }
  const info = await p.evaluate(() => {
    const a = document.querySelector('[role="alert"]');
    return { alert: a?.innerText.replace(/\s+/g,' ').trim() || '', code: a?.getAttribute('data-auth-error') || '', googleBtn: /Google/.test(document.body.innerText) };
  });
  await p.close();
  await b.close();
  return { hero, ...info };
}

(async () => {
  const browserFactory = () => puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const mail = `learner${Date.now()}@gmail.com`;
  const first = await scenario(browserFactory, mail, 'Test12345!', 'A');
  add('first use with a new email creates the account', first?.hero === true, JSON.stringify(first));
  const second = await scenario(browserFactory, mail, 'Test12345!', 'B');
  add('same email+password signs in on a "second device"', second?.hero === true, JSON.stringify(second));
  add('Google button is hidden inside the app shell', second?.googleBtn === false);
  const wrong = await scenario(browserFactory, mail, 'WrongPass999!', 'C');
  add('wrong password is explained', /كلمة المرور|غير صحيحة/.test(wrong?.alert || ''), JSON.stringify(wrong));
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();


