const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  // wait for library chunk to build units
  await p.waitForFunction(() => document.querySelectorAll('.rc-card').length > 4, {timeout: 30000}).catch(()=>{});
  const home = await p.evaluate(() => ({
    units: [...document.querySelectorAll('.rc-deck__title')].map(x=>x.textContent.trim()).slice(0,4),
    cta: document.querySelector('.rc-hero__btn')?.innerText.replace(/\s+/g,' '),
    quest: [...document.querySelectorAll('.rc-card .rc-num')].map(x=>x.textContent.trim()).slice(0,3)
  }));
  check('path built from library decks', home.units.length > 0, `units=${home.units.length} ${home.units[0]||''}`);
  check('CTA points to a lesson', /الدرس/.test(home.cta||''), home.cta);
  await p.screenshot({path:'path-library.png'});

  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--ghost.rc-btn--block', {timeout:25000});
  // answer 3 exercises
  for (let i=0;i<3;i++){
    await p.evaluate(() => { const b=[...document.querySelectorAll('.rc-btn--ghost.rc-btn--block')]; if(b.length) b[0].click(); });
    await wait(1300);
  }
  const xp = await p.evaluate(() => JSON.parse(localStorage.getItem('repite_xp_v1')||'null'));
  const today = Object.values(xp?.days||{})[0] || {};
  check('exercises counted', (today.ex||0) >= 3, `ex=${today.ex} xp=${today.xp}`);
  check('srs updated from lesson', await p.evaluate(() => !!localStorage.getItem('repite_srs_v1')));
  // leave and check quest bar
  await p.evaluate(() => { const btn=[...document.querySelectorAll('.rc-btn--plain')].find(b=>b.textContent.includes('إنهاء')); if(btn) btn.click(); });
  await wait(800);
  const questNow = await p.evaluate(() => document.body.innerText.match(/(\d+)\/20/)?.[1]);
  check('quest progress reflects activity', Number(questNow) >= 3, `quest=${questNow}/20`);
  await p.screenshot({path:'path-quests-live.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
