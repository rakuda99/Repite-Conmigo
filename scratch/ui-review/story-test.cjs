const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const results = [];
const check = (n, ok, extra='') => results.push(`${ok?'PASS':'FAIL'}  ${n}${extra?' — '+extra:''}`);
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_prefs_v1', JSON.stringify({v:1,translationVisible:true,speed:1,pauseMs:0,readMode:'manual',largeText:false})); });
  await p.goto('http://localhost:5199/?auto=1#/stories', {waitUntil:'networkidle2'});
  const gotDeck = await p.waitForSelector('.rc-deck', {timeout: 25000}).then(()=>true).catch(()=>false);
  check('story list rendered', gotDeck);
  await p.evaluate(() => document.querySelector('.rc-deck').click());
  const gotSlide = await p.waitForSelector('[data-story-slide]', {timeout: 20000}).then(()=>true).catch(()=>false);
  check('reader opened', gotSlide);
  if (!gotSlide) { console.log(results.join('\n')); await b.close(); return; }
  const s1 = await p.evaluate(() => {
    const slides=[...document.querySelectorAll('[data-story-slide]')];
    return { slides: slides.length, idx: slides[0].getAttribute('data-story-slide'), text: slides[0].innerText.replace(/\s+/g,' ').slice(0,70) };
  });
  check('exactly one slide rendered', s1.slides === 1, `slides=${s1.slides} idx=${s1.idx}`);
  await p.screenshot({path:'story-1.png'});
  await p.evaluate(() => { const n=[...document.querySelectorAll('.rc-btn--ghost')].find(x=>x.textContent.includes('التالي')); if(n) n.click(); });
  await wait(800);
  const s2 = await p.evaluate(() => {
    const slides=[...document.querySelectorAll('[data-story-slide]')];
    return { slides: slides.length, idx: slides[0]?.getAttribute('data-story-slide'), text: slides[0]?.innerText.replace(/\s+/g,' ').slice(0,70) };
  });
  check('still one slide after next', s2.slides === 1, `idx=${s2.idx}`);
  check('slide content changed', s2.text !== s1.text, `${s1.text} -> ${s2.text}`.slice(0,80));
  await p.screenshot({path:'story-2.png'});
  await p.evaluate(() => { const t=[...document.querySelectorAll('.rc-chip')].find(x=>x.textContent.includes('إخفاء الترجمة')); if(t) t.click(); });
  await wait(500);
  const h = await p.evaluate(() => {
    const slide=document.querySelector('[data-story-slide]');
    const ar=/[\u0600-\u06FF]/.test(slide?slide.innerText:'');
    const prefs=JSON.parse(localStorage.getItem('repite_prefs_v1')||'{}');
    return { arabicVisible: ar, stored: prefs.translationVisible };
  });
  check('translation hidden removes Arabic', h.arabicVisible === false);
  check('preference persisted', h.stored === false, `stored=${h.stored}`);
  await p.screenshot({path:'story-hidden.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
