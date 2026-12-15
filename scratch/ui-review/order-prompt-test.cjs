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
    ['hola','buenos días','buenas tardes','buenas noches','adiós','hasta luego','por favor','gracias','me llamo','cómo estás','bien','mal','sí','no','perdón','mucho gusto','no pasa nada','con permiso','lo siento','de nada','muchas gracias'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
    const today = new Date().toISOString().slice(0,10);
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{ plan_greetings:{ lessons:{0:{done:true,at:today},1:{done:true,at:today},2:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} } }, inProgress:null }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(900);

  let found = false;
  for (let i=0;i<12 && !found;i++){
    const st = await p.evaluate(() => {
      const isOrder = /رتّب الجملة/.test(document.body.innerText);
      if (!isOrder) return { isOrder };
      const card = document.querySelector('.rc-card');
      const promptEl = card?.children?.[1];
      return { isOrder, prompt: promptEl?.textContent?.trim() || '', dir: promptEl ? getComputedStyle(promptEl).direction : '' };
    });
    if (st.isOrder) {
      found = true;
      const isArabic = /[\u0600-\u06FF]/.test(st.prompt);
      check('order prompt is the Arabic meaning', isArabic, st.prompt);
      check('order prompt is RTL', st.dir === 'rtl', st.dir);
      await p.screenshot({path:'order-prompt.png'});
      // arrange correctly and submit
      await p.evaluate(() => {
        const chips = [...document.querySelectorAll('button')].filter(x=>x.className.includes('rc-btn--ghost') && x.offsetParent);
        // click chips in the order that forms the sentence is unknown here; just click all
        chips.slice(0,4).forEach(c=>c.click());
      });
      await wait(300);
      await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
      await wait(700);
      const fb = await p.evaluate(() => /إجابة صحيحة|إجابة غير صحيحة|قريب جدًا/.test(document.body.innerText));
      check('order feedback banner appears', fb);
      break;
    }
    const handled = await p.evaluate(() => {
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) {
        const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        s.call(inp, 'zzz'); inp.dispatchEvent(new Event('input', { bubbles: true }));
        return 'typing';
      }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block');
      if (o.length) { o[0].click(); return 'mc'; }
      return 'none';
    });
    await wait(250);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(500);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(700);
  }
  check('order exercise reached', found);
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();


