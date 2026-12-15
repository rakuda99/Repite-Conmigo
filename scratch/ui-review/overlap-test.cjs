const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  // answer to reveal the verdict banner, then check the card and options do not overlap
  await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[o.length-1].click(); });
  await wait(600);
  const geo = await p.evaluate(() => {
    const card = document.querySelector('.rc-card');
    const opts = [...document.querySelectorAll('.rc-btn--ghost.rc-btn--block')];
    const banner = [...document.querySelectorAll('.rc-card')].find(c => /إجابة صحيحة|إجابة غير صحيحة|قريب جدًا/.test(c.innerText) && c !== card);
    const cardRect = card.getBoundingClientRect();
    const bannerRect = banner ? banner.getBoundingClientRect() : null;
    const lastOpt = opts.length ? opts[opts.length - 1].getBoundingClientRect() : null;
    return {
      cardBottom: Math.round(cardRect.bottom),
      bannerTop: bannerRect ? Math.round(bannerRect.top) : null,
      lastOptBottom: lastOpt ? Math.round(lastOpt.bottom) : null,
      cardShrink: getComputedStyle(card).flexShrink,
      overflowX: document.documentElement.scrollWidth
    };
  });
  check('banner starts below the card (no overlap)', geo.bannerTop !== null && geo.bannerTop >= geo.cardBottom - 1, JSON.stringify(geo));
  check('last option stays inside the card', geo.lastOptBottom !== null && geo.lastOptBottom <= geo.cardBottom + 1, `lastOpt=${geo.lastOptBottom} cardBottom=${geo.cardBottom}`);
  check('card cannot shrink', geo.cardShrink === '0', geo.cardShrink);
  await p.screenshot({path:'verdict-no-overlap.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
