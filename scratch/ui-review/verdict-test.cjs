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
    ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(900);

  // reach an ORDER exercise (or typing)
  let kind = null;
  for (let i=0;i<10 && !kind;i++){
    const st = await p.evaluate(() => ({
      order: /رتّب الجملة/.test(document.body.innerText),
      typing: !!document.querySelector('.rc-input[dir="ltr"]')
    }));
    if (st.order) kind='order';
    else if (st.typing) kind='typing';
    else {
      await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click(); });
      await wait(700);
    }
  }
  check('production exercise reached', !!kind, kind);

  if (kind === 'order') {
    await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); o.forEach(x=>x.click()); });
  } else if (kind === 'typing') {
    await p.evaluate(() => {
      const i = document.querySelector('.rc-input[dir="ltr"]');
      const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
      s.call(i,'zzz'); i.dispatchEvent(new Event('input',{bubbles:true}));
    });
  }
  await wait(300);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(x=>x.textContent.trim()==='تحقق')?.click());
  await wait(2200);

  const state = await p.evaluate(() => {
    const body = document.body.innerText;
    return {
      banner: /إجابة صحيحة|إجابة غير صحيحة|قريب جدًا/.test(body),
      answerLine: /الإجابة:/.test(body),
      checkHidden: ![...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='تحقق'),
      hasContinue: [...document.querySelectorAll('button')].some(b=>b.textContent.includes('متابعة')),
    };
  });
  check('verdict banner is shown', state.banner);
  check('the correct answer is printed', state.answerLine);
  check('the check button is hidden after answering', state.checkHidden);
  check('continue button offered', state.hasContinue);
  await p.screenshot({path:'verdict-banner.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
