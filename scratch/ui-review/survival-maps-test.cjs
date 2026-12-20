const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const fs = require('fs');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const maps = JSON.parse(fs.readFileSync('D:/MY DATA/MY APP/Repite Conmigo/web-app/src/data/maps/maps.json','utf8'));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); });
  await p.goto('http://localhost:5299/#/maps', {waitUntil:'networkidle2'});
  await wait(1000);
  const row = await p.evaluate(() => document.querySelector('[data-map-id="map_a1_001"]')?.innerText.replace(/\s+/g,' ') || null);
  console.log('row:', row);
  await p.evaluate(() => document.querySelector('[data-map-id="map_a1_001"]').click());
  await wait(600);
  console.log('learn ok:', await p.evaluate(() => /المصيدة الشائعة/.test(document.body.innerText) && /el problema/.test(document.body.innerText)));
  await p.screenshot({path:'maps-survival.png'});
  const m = maps.find(x=>x.id==='map_a1_001');
  await p.evaluate(() => document.querySelector('[data-map-goto="review"]').click());
  await wait(300);
  await p.evaluate(() => document.querySelector('[data-map-goto="quiz"]').click());
  await wait(400);
  const types=[];
  for (let i=0;i<m.quiz.length;i++){
    const q=m.quiz[i];
    const type = await p.evaluate(() => document.querySelector('[data-quiz-type]')?.getAttribute('data-quiz-type'));
    types.push(type);
    if(type==='mcq'){ const idx=q.options.indexOf(q.answer); await p.evaluate(i=>document.querySelector(`[data-quiz-option="${i}"]`).click(), idx); }
    else if(type==='trap_fix'){ await p.evaluate(v=>{const el=document.querySelector('[data-quiz-input]');const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;s.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));}, q.correct); await wait(120); await p.evaluate(()=>document.querySelector('[data-quiz-check]').click()); }
    else { await p.evaluate(()=>document.querySelector('[data-quiz-skip]').click()); }
    await wait(250);
    await p.evaluate(()=>document.querySelector('[data-quiz-next]').click());
    await wait(300);
  }
  const res = await p.evaluate(() => ({phase:document.querySelector('[data-map-session]')?.getAttribute('data-map-phase'), score:document.querySelector('[data-map-score]')?.getAttribute('data-map-score')}));
  console.log('types:', types.join('>'), 'result:', JSON.stringify(res));
  await b.close();
})();
