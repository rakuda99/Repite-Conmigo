const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('console', m => { if (m.text().startsWith('[mb]') || m.text().startsWith('[matchDone]')) console.log(m.text()); });
  p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(600);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  // walk until the match board
  let found = false;
  for (let i=0;i<10 && !found;i++){
    const isMatch = await p.evaluate(() => /اختر الزوج المطابق/.test(document.body.innerText));
    if (isMatch) { found = true; break; }
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'zzz'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(160);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(400);
  }
  check('match board reached', found);
  if (found) {
    const cols = await p.evaluate(() => {
      const cells = [...document.querySelectorAll('.rc-card button')].filter(bt => bt.style.minHeight === '46px');
      return { total: cells.length, labels: cells.map(c => c.textContent.trim()) };
    });
    check('board shows 4 pairs (8 cells)', cols.total === 8, `${cols.total}: ${cols.labels.join(',')}`);
    // solve: tap each Spanish then its Arabic twin by matching known pairs from the corpus
    const solved = await p.evaluate(async () => {
      const cells = [...document.querySelectorAll('[data-match-key]')];
      const keys = [...new Set(cells.map(c => c.dataset.matchKey))];
      let matched = 0;
      for (const k of keys) {
        const left = document.querySelector(`[data-match-key="${k}"][data-match-side="es"]`);
        const right = document.querySelector(`[data-match-key="${k}"][data-match-side="ar"]`);
        if (left && right && !left.disabled && !right.disabled) {
          left.click();
          right.click();
          matched += 1;
          await new Promise(r => setTimeout(r, 120));
        }
      }
      return matched;
    });    await wait(1200);
    const after = await p.evaluate(() => ({ verdict: /إجابة صحيحة|قريب جدًا|إجابة غير صحيحة/.test(document.body.innerText), next: [...document.querySelectorAll('button')].some(b=>b.textContent.includes('متابعة')) }));
    check('completing the board produces a verdict', after.verdict, JSON.stringify({ solved, after }));
    check('continue is offered after the board', after.next);
    await p.screenshot({path:'match-board.png'});
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

