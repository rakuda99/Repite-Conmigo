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
    const today = new Date().toISOString().slice(0,10);
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{ plan_greetings:{ lessons:{0:{done:true,at:today},1:{done:true,at:today},2:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} } }, inProgress:null }));
    const cards = {};
    ['no pasa nada','con permiso','lo siento','de nada','muchas gracias','perdón','vale','claro','por favor','gracias'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(900);

  let clozeSeen = false, clozeOptions = 0, clozePrompt = '';
  for (let i=0;i<14;i++){
    const st = await p.evaluate(() => ({
      cloze: /أكمل الفراغ/.test(document.body.innerText),
      opts: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length,
      prompt: [...document.querySelectorAll('.rc-card div')].map(d=>d.textContent.trim()).find(t=>t.includes('____')) || '',
      done: /نسبة الدقة/.test(document.body.innerText)
    }));
    if (st.done) break;
    if (st.cloze && !clozeSeen) { clozeSeen = true; clozeOptions = st.opts; clozePrompt = st.prompt; }
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(500);
  }
  check('a fill-in-the-blank exercise appears', clozeSeen, clozePrompt);
  check('cloze offers word choices', clozeOptions >= 3, `options=${clozeOptions}`);

  const hasStoryBtn = await p.evaluate(() => [...document.querySelectorAll('button')].some(b=>/قصة قصيرة/.test(b.textContent)));
  check('story button on the result screen', hasStoryBtn);
  if (hasStoryBtn) {
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/قصة قصيرة/.test(b.textContent))?.click());
    await wait(9000);
    console.log('BODY:', await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,400)));
    const story = await p.evaluate(() => {
      const card = [...document.querySelectorAll('.rc-card--tint')].find(c=>/قصة/.test(c.innerText));
      return card ? card.innerText.replace(/\s+/g,' ').slice(0,160) : null;
    });
    check('story renders with lines', !!story && story.split('.').length >= 2, story);
  }
  await p.screenshot({path:'story-result.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
