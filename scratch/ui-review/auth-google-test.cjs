const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message.slice(0,120)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3500);

  // 1) Google button: capture the exact Firebase code instead of a generic message
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Google'))?.click());
  await wait(6000);
  const g = await p.evaluate(() => {
    const alert = document.querySelector('[role="alert"]');
    return { text: alert?.innerText.replace(/\s+/g,' ').trim() || '', code: alert?.getAttribute('data-auth-error') || '', hero: !!document.querySelector('.rc-hero__btn') };
  });
  add('Google failure is reported with its code', Boolean(g.code) || g.hero, JSON.stringify(g));

  // 2) sign-up with a fresh address shows the real error if any
  const fresh = `user${Date.now()}@example.com`;
  await p.evaluate((mail) => {
    [...document.querySelectorAll('button')].find(b=>b.textContent.includes('حساب جديد'))?.click();
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    const e = document.querySelector('#auth-email'); const pw = document.querySelector('#auth-password');
    set.call(e, mail); e.dispatchEvent(new Event('input',{bubbles:true}));
    set.call(pw, 'Test12345!'); pw.dispatchEvent(new Event('input',{bubbles:true}));
  }, fresh);
  await wait(300);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('إنشاء الحساب'))?.click());
  let hero = false;
  for (let i=0;i<15;i++){ await wait(1000); hero = await p.evaluate(() => !!document.querySelector('.rc-hero__btn')); if (hero) break; }
  const s = await p.evaluate(() => {
    const alert = document.querySelector('[role="alert"]');
    return { text: alert?.innerText.replace(/\s+/g,' ').trim() || '', code: alert?.getAttribute('data-auth-error') || '' };
  });
  add('fresh email sign-up works', hero, JSON.stringify(s));
  await p.screenshot({path:'auth-explained.png'});
  add('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
