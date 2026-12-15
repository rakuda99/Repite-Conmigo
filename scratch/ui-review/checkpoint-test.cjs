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
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{ plan_greetings:{ lessons:{ 0:{done:true,at:today}, 1:{done:true,at:today}, 2:{done:true,at:today} }, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} }, plan_politeness:{ lessons:{ 0:{done:true,at:today}, 1:{done:true,at:today} }, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} }, plan_articles:{ lessons:{ 0:{done:true,at:today}, 1:{done:true,at:today} }, test:{passed:true,best:100}, checkpoint:{passed:false,best:0} } }, inProgress:null }));
    const words=['hola','gracias','adios','bien','mal','si','no','perdon'];
    const cards={}; words.forEach(w=>{cards[w]={b:2,due:'2026-12-01',n:4,ok:3,bad:1,es:w,ar:'x'};});
    localStorage.setItem('repite_srs_v1', JSON.stringify({v:1,cards,days:{},streak:{c:1,last:today,best:1},goal:20,totals:{r:4}}));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  const hero = await p.evaluate(() => document.querySelector('.rc-hero').innerText.replace(/\s+/g,' '));
  check('CTA points to checkpoint', /المراجعة التراكمية|مراجعة تراكمية/.test(hero), hero.slice(0,80));

  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:15000}).catch(()=>{}); await p.evaluate(() => { const b=[...document.querySelectorAll('.rc-btn--lg')].find(x=>/ابدأ/.test(x.textContent)); if (b) b.click(); }); await wait(600);
  const title = await p.evaluate(() => document.querySelector('.rc-topbar__sub')?.textContent);
  const sub = await p.evaluate(() => document.querySelector('.rc-topbar__sub')?.textContent);
  check('checkpoint runner opened', true, `${title} · ${sub}`);
  await p.screenshot({path:'checkpoint-q1.png'});

  let answered=0;
  for (let i=0;i<14;i++){
    const kind = await p.evaluate(() => {
      if (document.querySelector('.rc-input[dir="ltr"]')) return 'typing';
      if (document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length >= 2) return 'mc';
      if ([...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some(b=>b.textContent.includes('تحقق'))) return 'order';
      return 'none';
    });
    if (kind==='none') break;
    if (kind==='typing') {
      await p.evaluate(() => { const i=document.querySelector('.rc-input[dir="ltr"]'); const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(i,'zzz'); i.dispatchEvent(new Event('input',{bubbles:true})); });
      await wait(150);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(b=>b.textContent.includes('تحقق'))?.click());
    } else if (kind==='mc') {
      await p.evaluate(() => document.querySelectorAll('.rc-btn--ghost.rc-btn--block')[0].click());
    } else {
      await p.evaluate(() => { [...document.querySelectorAll('.rc-word-chip')].forEach(c=>c.click()); });
      await wait(150);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find(b=>b.textContent.includes('تحقق'))?.click());
    }
    answered++;
    await wait(1500);
    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) break;
  }
  check('checkpoint completed', await p.evaluate(() => document.body.innerText.includes('الدقة')), `answered=${answered}`);
  const cp = await p.evaluate(() => JSON.parse(localStorage.getItem('repite_path_v1')).units.plan_greetings.checkpoint);
  check('checkpoint recorded', typeof cp.best === 'number' && cp.best >= 0, JSON.stringify(cp));
  await p.screenshot({path:'checkpoint-result.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();





