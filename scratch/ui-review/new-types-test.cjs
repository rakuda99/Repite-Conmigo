const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const cards = {};
    ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto','no pasa nada','con permiso'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  let sawImage = false, sawMatch = false, imageTiles = 0;
  for (let i=0;i<14;i++){
    const st = await p.evaluate(() => ({
      image: /أي صورة تطابق الكلمة/.test(document.body.innerText),
      match: /اختر الزوج المطابق/.test(document.body.innerText),
      tiles: [...document.querySelectorAll('span[role="img"]')].filter(s=>/^\p{Extended_Pictographic}+$/u.test(s.textContent.trim())).length,
      done: /نسبة الدقة/.test(document.body.innerText)
    }));
    if (st.done) break;
    if (st.image) { sawImage = true; imageTiles = Math.max(imageTiles, st.tiles); }
    if (st.match) {
      sawMatch = true;
      // complete the matching board by pairing items with the same meaning
      const pairs = await p.evaluate(() => {
        const cols = [...document.querySelectorAll('.rc-card > div[style*="display: flex"]')];
        return cols.length;
      });
      // tap left then right repeatedly (order-insensitive): read labels
      for (let k=0;k<8;k++){
        await p.evaluate(() => {
          const btns = [...document.querySelectorAll('.rc-card button')].filter(x=>x.style.minHeight==='46px' && !x.disabled);
          if (btns.length >= 2) { btns[0].click(); btns[btns.length-1].click(); }
        });
        await wait(250);
      }
      await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('متابعة'))?.click());
      await wait(600);
      continue;
    }
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'zzz'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(180);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(450);
  }
  check('image exercise renders (emoji tiles)', sawImage, `tiles=${imageTiles}`);
  check('match exercise renders', sawMatch);
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await p.screenshot({path:'new-types.png'});
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
