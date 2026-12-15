const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const today = new Date().toISOString().slice(0,10);
    // unlock up to the articles unit (3rd)
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{
      plan_greetings:{ lessons:{0:{done:true,at:today},1:{done:true,at:today},2:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} },
      plan_politeness:{ lessons:{0:{done:true,at:today},1:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} }
    }, inProgress:null }));
    const cards = {};
    ['el','la','los','las','un','una','unos','unas','el libro','la casa','los libros','las casas'].forEach(w => { cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' }; });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/ابدأ|تعلّم/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(800);
  let bad = null, seen = 0;
  for (let i=0;i<10;i++){
    const st = await p.evaluate(() => {
      const body = document.body.innerText;
      const cloze = /أكمل الفراغ/.test(body);
      const promptEl = [...document.querySelectorAll('.rc-card div')].find(d => /^_+$/.test(d.textContent.trim()));
      return { cloze, bare: /أكمل الفراغ/.test(body) && /^_+$/.test(body.split('أكمل الفراغ')[1]?.trim().split('\n')[0] || ''), text: promptEl?.textContent?.trim() || '' };
    });
    seen += 1;
    if (st.cloze && (!st.text || st.text.replace(/_/g,'').trim() === '')) { bad = st; break; }
    if (/نسبة الدقة|النتيجة/.test(await p.evaluate(() => document.body.innerText))) break;
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(160);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(350);
  }
  check('no fill-in-the-blank without a sentence', !bad, bad ? JSON.stringify(bad) : `checked ${seen} exercises`);
  check('no page errors', errs.length===0, errs.slice(0,2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
