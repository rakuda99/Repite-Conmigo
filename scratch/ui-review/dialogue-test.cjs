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
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{ plan_greetings:{ lessons:{ 0:{done:true,at:today}, 1:{done:true,at:today} }, test:{passed:false,best:0}, checkpoint:{passed:false,best:0} } }, inProgress:null }));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  const hero = await p.evaluate(() => document.querySelector('.rc-hero').innerText.replace(/\s+/g,' '));
  check('path exposes the conversation lesson', /محادثة/.test(hero), hero.slice(0,90));
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  const intro = await p.evaluate(() => document.querySelector('.rc-card')?.innerText.replace(/\s+/g,' ').slice(0,80));
  check('dialogue intro shown', /محادثة|محادثة:/.test(intro||''), intro);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/ابدأ المحادثة/.test(x.textContent))?.click());
  await wait(900);
  const q = await p.evaluate(() => ({
    context: document.body.innerText.includes('التعريف بالنفس'),
    options: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length,
    prompt: document.querySelector('.rc-es')?.textContent
  }));
  check('conversation runner opened', q.options === 3, `options=${q.options} prompt="${q.prompt}"`);
  await p.screenshot({path:'dialogue-q1.png'});
  // answer 3 turns
  for (let i=0;i<6;i++){
    const clicked = await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length){o[0].click(); return true;} return false; });
    if (!clicked) break;
    await wait(1300);
    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) break;
  }
  check('conversation finished', await p.evaluate(() => document.body.innerText.includes('الدقة')));
  await p.screenshot({path:'dialogue-result.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
