const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(800);

  // 1) save a sentence from an example, then check the sentences tab
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أمثلة'))?.click());
  await wait(2500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('أضف للمراجعة'))?.click());
  await wait(600);
  const deck = await p.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('repite_custom_decks') || '[]');
    const d = (raw || []).find(x => (x.title?.['ar-SA'] || '') === 'جمل للمراجعة');
    return d ? { type: d.type, isWordDeck: !!d.isWordDeck, item: d.sentences?.[0] } : null;
  });
  check('sentence deck stores sentence items', !!deck && deck.type === 'sentences' && deck.item?.contentType === 'sentence' && !deck.item?.savedFromStory, JSON.stringify(deck).slice(0,140));

  await p.goto('http://localhost:5299/#/sentences', {waitUntil:'networkidle2'});
  await wait(1500);
  const inSentences = await p.evaluate(() => document.body.innerText.includes('جمل للمراجعة'));
  check('«جمل للمراجعة» appears in الجمل tab', inSentences);
  await p.goto('http://localhost:5299/#/words', {waitUntil:'networkidle2'});
  await wait(1500);
  const inWords = await p.evaluate(() => document.body.innerText.includes('جمل للمراجعة'));
  check('…and not in الكلمات tab', !inWords);
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
