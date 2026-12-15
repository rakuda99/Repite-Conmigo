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
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{ plan_greetings:{ lessons:{0:{done:true,at:today},1:{done:true,at:today},2:{done:true,at:today}}, test:{passed:false,best:0}, checkpoint:{passed:false,best:0} } }, inProgress:null }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  const hero = await p.evaluate(() => document.querySelector('.rc-hero__btn').innerText.replace(/\s+/g,' '));
  check('hero offers the unit test', /اختبر الوحدة/.test(hero), hero);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(900);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/ابدأ|تعلّم/.test(x.textContent))?.click());
  await wait(900);
  // take the test to the end
  for (let i=0;i<16;i++){
    if (await p.evaluate(() => /نسبة الدقة/.test(document.body.innerText))) break;
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(180);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(450);
  }
  const hasBtn = await p.evaluate(() => [...document.querySelectorAll('button')].some(b=>/قصة قصيرة/.test(b.textContent)));
  check('story button present on the test result', hasBtn);
  if (hasBtn) {
    await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>/قصة قصيرة/.test(b.textContent))?.click());
    await wait(9000);
    const out = await p.evaluate(() => {
      const body = document.body.innerText;
      const card = [...document.querySelectorAll('.rc-card--tint')].find(c=>/Disculpe|Hoy|Hola|قصة|المتجر/.test(c.innerText));
      return { text: card ? card.innerText.replace(/\s+/g,' ').slice(0,140) : null, error: /تعذّر تجهيز القصة/.test(body) };
    });
    check('story actually renders', !!out.text, out.text);
    check('no silent failure', !out.error, out.error ? 'error line shown (acceptable fallback)' : 'ok');
  }
  await p.screenshot({path:'story-on-test.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

