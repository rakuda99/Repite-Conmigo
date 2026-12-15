const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);

async function boot(b, ua) {
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  if (ua) await p.setUserAgent(ua);
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3500);
  return p;
}
async function type(p, mail, pass) {
  await p.waitForSelector('#auth-email', { timeout: 20000 });
  await p.evaluate(({ mail, pass }) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const e = document.querySelector('#auth-email');
    const pw = document.querySelector('#auth-password');
    set.call(e, mail); e.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pw, pass); pw.dispatchEvent(new Event('input', { bubbles: true }));
  }, { mail, pass });
  await wait(200);
}
async function press(p) {
  await p.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find(b => /تسجيل الدخول|إنشاء الحساب/.test(b.textContent));
    btn?.click();
  });
  for (let i = 0; i < 15; i++) {
    await wait(1000);
    if (await p.evaluate(() => !!document.querySelector('.rc-hero__btn'))) return true;
  }
  return false;
}

(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120 Mobile Safari/537.36';

  // A) first-time visitor types an email → account is created automatically
  const p1 = await boot(b, UA_ANDROID);
  const fresh = `learner${Date.now()}@gmail.com`;
  await type(p1, fresh, 'Test12345!');
  add('sign-in button creates the account on first use', await press(p1), fresh);
  await p1.close();

  // B) same address on a second device with the SAME password → plain sign-in
  const p2 = await boot(b, UA_ANDROID);
  await type(p2, fresh, 'Test12345!');
  add('second device signs in with the same email/password', await press(p2));
  const strip = await p2.evaluate(() => document.body.innerText.includes('Google'));
  add('Google button is hidden inside the app shell', !strip);
  await p2.screenshot({path:'auth-one-button.png'});
  await p2.close();

  // C) wrong password is explained, not silent
  const p3 = await boot(b, UA_ANDROID);
  await type(p3, fresh, 'WrongPass999!');
  await press(p3);
  const err = await p3.evaluate(() => {
    const a = document.querySelector('[role="alert"]');
    return { text: a?.innerText.replace(/\s+/g,' ').trim() || '', code: a?.getAttribute('data-auth-error') || '' };
  });
  add('wrong password shows a clear message', /كلمة المرور|غير صحيحة/.test(err.text), JSON.stringify(err));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

