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
  await p.waitForFunction(() => document.body.innerText.includes('A1'), {timeout: 30000}).catch(()=>{});
  const info = await p.evaluate(() => ({
    levels: [...document.querySelectorAll('.rc-eyebrow')].map(e=>e.textContent.trim()).filter(t=>/A1|A2|إضافي/.test(t)),
    units: [...document.querySelectorAll('.rc-deck__title')].map(e=>e.textContent.trim()).slice(0,6),
    grammarBtns: [...document.querySelectorAll('button')].filter(b=>b.textContent.includes('قاعدة الوحدة')).length,
    grammarText: [...document.querySelectorAll('button')].find(b=>b.textContent.includes('قاعدة الوحدة'))?.textContent.trim()
  }));
  check('level headers rendered', info.levels.length > 0, info.levels.slice(0,3).join(' | '));
  check('units mapped to plan', info.grammarBtns > 0, `${info.grammarBtns} grammar units`);
  check('grammar title attached', /قاعدة الوحدة:/.test(info.grammarText||''), info.grammarText);
  await p.screenshot({path:'plan-home.png'});

  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('قاعدة الوحدة')).click());
  await p.waitForSelector('.rc-sheet', {timeout:10000}).catch(()=>{});
  const sheet = await p.evaluate(() => {
    const s=document.querySelector('.rc-sheet');
    return { open: !!s, title: s?.querySelector('.rc-sheet__title')?.textContent, body: s?.innerText.replace(/\s+/g,' ').slice(0,160) };
  });
  check('grammar sheet opens', sheet.open, sheet.title);
  check('sheet shows rules + example', /1/.test(sheet.body||'') && /أنا|النادي|^\S/.test(sheet.body||''), (sheet.body||'').slice(0,80));
  await p.screenshot({path:'plan-grammar.png'});
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
