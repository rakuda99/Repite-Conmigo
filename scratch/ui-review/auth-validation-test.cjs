const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120 Mobile Safari/537.36';

async function page(b) {
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.setUserAgent(UA);
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'domcontentloaded'});
  await p.waitForSelector('#auth-email', { timeout: 25000 });
  return p;
}

(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});

  // 1) empty submit → Arabic message, no native English bubble, field focused
  const p1 = await page(b);
  const noValidate = await p1.evaluate(() => document.querySelector('form')?.noValidate === true);
  add('form opts out of native validation', noValidate);
  await p1.evaluate(() => [...document.querySelectorAll('button')].find(x=>/تسجيل الدخول|إنشاء الحساب/.test(x.textContent))?.click());
  await wait(700);
  const s1 = await p1.evaluate(() => ({
    alert: document.querySelector('[role="alert"]')?.innerText.replace(/\s+/g,' ').trim() || '',
    code: document.querySelector('[role="alert"]')?.getAttribute('data-auth-error') || '',
    focused: document.activeElement?.id || ''
  }));
  add('empty email gets an Arabic explanation', /اكتب بريدك/.test(s1.alert), JSON.stringify(s1));
  add('focus moves to the email field', s1.focused === 'auth-email', s1.focused);
  await p1.screenshot({path:'auth-arabic-validation.png'});
  await p1.close();

  // 2) real sign-in with a fresh account still works
  const p2 = await page(b);
  const mail = `learner${Date.now()}@gmail.com`;
  await p2.evaluate((m) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const e = document.querySelector('#auth-email'); const pw = document.querySelector('#auth-password');
    set.call(e, m); e.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pw, 'Test12345!'); pw.dispatchEvent(new Event('input', { bubbles: true }));
  }, mail);
  await wait(250);
  await p2.evaluate(() => [...document.querySelectorAll('button')].find(x=>/تسجيل الدخول|إنشاء الحساب/.test(x.textContent))?.click());
  let hero = false;
  for (let i = 0; i < 15; i++) { await wait(1000); hero = await p2.evaluate(() => !!document.querySelector('.rc-hero__btn')); if (hero) break; }
  add('email + password signs in / creates the account', hero, mail);
  await p2.close();
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
