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
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  for (let i=0;i<2;i++){
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(1300);
  }
  console.log('inProgress:', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('repite_path_v1')||'{}').inProgress)));
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--plain')].find(b=>b.textContent.includes('إنهاء'))?.click());
  await wait(700);
  console.log('after exit, hero:', await p.evaluate(() => document.querySelector('.rc-hero__btn')?.innerText.replace(/\s+/g,' ')));
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(900);
  console.log('after click sub:', await p.evaluate(() => document.querySelector('.rc-topbar__sub')?.textContent));
  console.log('inProgress now:', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('repite_path_v1')||'{}').inProgress)));
  console.log('errors:', errs.slice(0,2).join(' | ')||'none');
  await b.close();
})();
