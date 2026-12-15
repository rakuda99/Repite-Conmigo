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
    // seed SRS so the lesson contains typing exercises
    const cards = {};
    const words = ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto'];
    words.forEach((w,i)=>{ cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v:2, cards, days:{}, streak:{c:1,last:'',best:1}, goal:20, totals:{r:0} }));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);

  let found = false, stayed = 0, hasHint = false, hasEmoji = false;
  for (let i=0;i<20 && !found;i++){
    const st = await p.evaluate(() => ({
      typing: !!document.querySelector('.rc-input[dir="ltr"]'),
      hint: /تلميح/.test(document.body.innerText),
      emoji: (() => { const els=[...document.querySelectorAll('div[role="img"]')]; return els.some(e=>e.textContent.trim().length<=3 && /\p{Extended_Pictographic}/u.test(e.textContent)); })()
    }));
    if (st.typing) {
      found = true; hasHint = st.hint; hasEmoji = st.emoji;
      await p.evaluate(() => {
        const i=document.querySelector('.rc-input[dir="ltr"]');
        const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
        s.call(i,'zzz'); i.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await wait(150);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
      const t0 = Date.now();
      // feedback must stay long enough to read
      await wait(900);
      const stillThere = await p.evaluate(() => document.querySelector('.rc-input[dir="ltr"]')?.disabled === true || /الصحيح|قريب/.test(document.body.innerText));
      stayed = Date.now() - t0;
      check('typing feedback still visible after 0.9s', stillThere, `${stayed}ms`);
      break;
    }
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) return;
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.includes('تحقق'))?.click());
    await wait(1400);
  }
  check('typing exercise reached', found);
  check('typing prompt shows an illustration', hasEmoji);
  check('typing shows a first-letter hint', hasHint);
  await p.screenshot({path:'typing-feedback.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

