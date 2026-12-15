const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  p.on('console', m => console.log('console:', m.text().slice(0,160)));
  p.on('pageerror', e => console.log('pageerror:', e.message.slice(0,160)));
  p.on('requestfailed', r => console.log('reqfail:', r.url().slice(0,90), r.failure()?.errorText));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(4000);
  console.log('gate:', await p.evaluate(() => !!document.querySelector('#auth-email')));
  await p.evaluate(() => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const email = document.querySelector('#auth-email');
    const pass = document.querySelector('#auth-password');
    set.call(email, 'repite.sync.test@example.com'); email.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pass, 'Test12345!'); pass.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await wait(300);
  const btn = await p.evaluate(() => [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).slice(0,8));
  console.log('buttons:', JSON.stringify(btn));
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('تسجيل الدخول'))?.click());
  for (const t of [2000, 4000, 8000, 12000]) {
    await wait(t);
    const st = await p.evaluate(() => ({
      hero: !!document.querySelector('.rc-hero__btn'),
      alert: document.querySelector('[role="alert"]')?.textContent?.trim() || '',
      notice: document.querySelector('[role="status"]')?.textContent?.trim() || '',
      busy: [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/جارٍ/.test(t))
    }));
    console.log(t, JSON.stringify(st));
    if (st.hero) break;
  }
  await b.close();
})();

