const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const words=['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto'];
    const cards={}; words.forEach(w=>{cards[w]={b:3,due:'2026-12-01',n:5,ok:4,bad:1,es:w,ar:'x'};});
    localStorage.setItem('repite_srs_v1', JSON.stringify({v:1,cards,days:{},streak:{c:0,last:'',best:0},goal:20,totals:{r:5}}));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(800);
  for (let i=0;i<10;i++){
    const st = await p.evaluate(() => ({
      badge: document.querySelector('.rc-card .rc-chip')?.textContent?.trim(),
      sub: document.querySelector('.rc-topbar__sub')?.textContent,
      typing: !!document.querySelector('.rc-input[dir="ltr"]'),
      opts: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length
    }));
    console.log(i, JSON.stringify(st));
    await p.evaluate(() => {
      const t=document.querySelector('.rc-input[dir="ltr"]');
      if (t) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(t,'x'); t.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block');
      if (o.length) o[0].click();
    });
    await wait(300);
    await p.evaluate(() => { const b=[...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق')); if(b) b.click(); });
    await wait(1300);
    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) { console.log('result reached at', i+1); break; }
  }
  console.log('errors:', errs.slice(0,2).join(' | ')||'none');
  await b.close();
})();
