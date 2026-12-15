const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark');
    const words = ['hola','adiós','hasta luego','buenos días','buenas tardes','buenas noches','por favor','gracias'];
    const cards = {}; words.forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 0, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 30 } }));
  });
  await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(600);
  let seenImage = false, opts = 0, word = '', emojis = [];
  for (let i=0;i<14;i++){
    const st = await p.evaluate(() => {
      const isImage = /أي صورة تطابق الكلمة/.test(document.body.innerText);
      const tiles = [...document.querySelectorAll('span[role="img"]')].map(s=>s.textContent.trim());
      const prompt = document.querySelector('.rc-es')?.textContent?.trim() || '';
      return { isImage, tiles, prompt, done: /نتيجة الدرس/.test(document.body.innerText) };
    });
    if (st.done) break;
    if (st.isImage) { seenImage = true; opts = st.tiles.length; emojis = st.tiles; word = st.prompt; break; }
    await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[o.length-1].click(); });
    await wait(220);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
    await wait(400);
  }
  check('image exercise reached', seenImage, `word=${word} emojis=${emojis.join(' ')}`);
  if (seenImage) {
    check('exactly three picture choices', opts === 3, String(opts));
    check('the three pictures are distinct', new Set(emojis).size === 3, emojis.join(' '));
    await p.screenshot({path:'image-question.png'});
  }
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
})();
