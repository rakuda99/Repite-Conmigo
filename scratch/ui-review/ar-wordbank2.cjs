const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const today = new Date().toISOString().slice(0,10);
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{
      plan_greetings:{ lessons:{0:{done:true,at:today},1:{done:true,at:today},2:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} },
      plan_politeness:{ lessons:{0:{done:true,at:today}}, test:{passed:false,best:0}, checkpoint:{passed:false,best:0} }
    }, inProgress:null }));
    const words = ['¿me puede ayudar?','¿dónde está el baño?','¿cuánto cuesta?','no entiendo','¿puede repetir?','hablo un poco de español','¿habla árabe?','muchas gracias'];
    const cards = {}; words.forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 0, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 30 } }));
  });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  const hero = await p.evaluate(() => document.querySelector('.rc-hero').innerText.replace(/\s+/g,' ').slice(0,80));
  console.log('hero:', hero);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(600);
  let found=false, labels=[];
  for (let i=0;i<12 && !found;i++){
    const st = await p.evaluate(() => ({
      arOrder: /رتّب الترجمة العربية/.test(document.body.innerText),
      chips: [...document.querySelectorAll('.rc-word-chip')].map(c=>c.textContent.trim()),
      body: document.body.innerText.replace(/\s+/g,' ').slice(0,50)
    }));
    if (st.arOrder) { found=true; labels=st.chips; break; }
    await p.evaluate(() => {
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[1].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(400);
  }
  check('Arabic word-bank exercise appears', found, labels.join(' · '));
  if (found) await p.screenshot({path:'ar-wordbank.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
})();

