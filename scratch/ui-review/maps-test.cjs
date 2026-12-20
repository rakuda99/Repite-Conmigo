const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const fs = require('fs');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const maps = JSON.parse(fs.readFileSync('D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/maps/maps.json','utf8'));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message.slice(0,140)));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); });
  await p.goto('http://localhost:5299/#/maps', {waitUntil:'networkidle2'});
  await wait(1200);
  const head = await p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0, 160));
  add('maps page opens with progress', /الخرائط البصرية/.test(head) && /أكملت 0 من 128/.test(head), head);
  const firstId = await p.evaluate(() => document.querySelector('[data-map-id]')?.getAttribute('data-map-id'));
  const map = maps.find(m => m.id === firstId);
  add('first map is an A1 map', !!map && map.level === 'A1', firstId);
  await p.evaluate(() => document.querySelector('[data-map-id]').click());
  await wait(600);
  const learn = await p.evaluate(() => ({ phase: document.querySelector('[data-map-session]')?.getAttribute('data-map-phase'), text: document.querySelector('[data-map-learn]')?.innerText || '' }));
  add('learn phase shows rule, examples, trap, tip', learn.phase === 'learn' && /المصيدة الشائعة/.test(learn.text) && /نصيحة سريعة/.test(learn.text) && /أمثلة/.test(learn.text));
  await p.screenshot({path:'maps-learn.png'});
  await p.evaluate(() => document.querySelector('[data-map-goto="review"]').click());
  await wait(400);
  add('review phase shows key points + recall', await p.evaluate(() => /أهم النقاط/.test(document.body.innerText) && /تذكّر/.test(document.body.innerText)));
  await p.evaluate(() => document.querySelector('[data-map-goto="quiz"]').click());
  await wait(500);
  const qs = map.quiz;
  const types = [];
  for (let i=0;i<qs.length;i++) {
    const q = qs[i];
    const type = await p.evaluate(() => document.querySelector('[data-quiz-type]')?.getAttribute('data-quiz-type'));
    types.push(type);
    if (type === 'mcq') {
      const idx = q.options.indexOf(q.answer);
      await p.evaluate((i) => document.querySelector(`[data-quiz-option="${i}"]`).click(), idx);
    } else if (type === 'trap_fix') {
      await p.evaluate((val) => { const el=document.querySelector('[data-quiz-input]'); const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(el, val); el.dispatchEvent(new Event('input',{bubbles:true})); }, q.correct);
      await wait(150);
      await p.evaluate(() => document.querySelector('[data-quiz-check]').click());
    } else if (type === 'speaking') {
      await p.evaluate(() => document.querySelector('[data-quiz-skip]').click());
    }
    await wait(350);
    const fb = await p.evaluate(() => document.querySelector('[data-quiz-feedback]')?.innerText || '');
    if (type !== 'speaking') add(`${type} evaluated`, /إجابة صحيحة|/ .test(fb) && fb.length>0, fb.slice(0,30));
    await p.evaluate(() => document.querySelector('[data-quiz-next]').click());
    await wait(350);
  }
  add('quiz cycles mcq → trap_fix → speaking', types.join('>') === 'mcq>trap_fix>speaking', types.join('>'));
  await wait(500);
  const res = await p.evaluate(() => ({ phase: document.querySelector('[data-map-session]')?.getAttribute('data-map-phase'), score: document.querySelector('[data-map-score]')?.getAttribute('data-map-score'), text: document.body.innerText.replace(/\n+/g,' | ').slice(0,160) }));
  add('result shows score and review note', res.phase === 'result' && res.score === '67', JSON.stringify(res));
  await p.screenshot({path:'maps-result.png'});
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('repite_map_progress_v1')||'{}'));
  add('progress stored with needsReview (<75)', !!stored[firstId] && stored[firstId].needsReview === true && stored[firstId].isCompleted === true, JSON.stringify(stored[firstId]||{}));
  await p.evaluate(() => document.querySelector('[data-map-close]').click());
  await wait(500);
  const retry = await p.evaluate(() => document.querySelector('[data-retry-maps]')?.innerText || '');
  add('maps page offers retry-mistakes-only', /إعادة الأخطاء فقط/.test(retry) && /1/.test(retry), retry.trim());
  await p.evaluate(() => document.querySelector('[data-retry-maps]').click());
  await wait(400);
  const shown = await p.evaluate(() => [...document.querySelectorAll('[data-map-id]')].map(e=>e.getAttribute('data-map-id')));
  add('retry filter shows only the failed map', shown.length === 1 && shown[0] === firstId, shown.join(','));
  add('no page errors', errs.length === 0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

