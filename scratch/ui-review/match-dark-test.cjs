const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const lum = (c) => { const [r,g,b] = c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v = v > 1 ? v/255 : v; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*r+0.7152*g+0.0722*b; };
const ratio = (a,b) => { const L1=lum(a), L2=lum(b); const hi=Math.max(L1,L2), lo=Math.min(L1,L2); return (hi+0.05)/(lo+0.05); };
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  for (const accent of ['sage','sand','indigo']) {
    const p = await b.newPage();
    await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
    await p.evaluateOnNewDocument((a) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
      localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); localStorage.setItem('repite_accent_v1', a);
    }, accent);
    await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
    await p.waitForSelector('.rc-hero__btn', {timeout:25000});
    await wait(700);
    await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
    await p.waitForSelector('.rc-btn--lg', {timeout:20000});
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
    await wait(500);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
    await wait(600);
    let found=false;
    for (let i=0;i<10 && !found;i++){
      found = await p.evaluate(() => document.querySelectorAll('[data-match-key]').length > 0);
      if (found) break;
      await p.evaluate(() => { const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click(); });
      await wait(200);
      await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('متابعة'))?.click());
      await wait(400);
    }
    if (!found) { check(`dark/${accent}: board reached`, false); await p.close(); continue; }
    const sel = await p.evaluate(() => {
      const es = document.querySelector('[data-match-side="es"]');
      es.click();
      const cs = getComputedStyle(es);
      return { bg: cs.backgroundColor, fg: cs.color };
    });
    await wait(250);
    const after = await p.evaluate(() => {
      const es = document.querySelector('[data-selected="true"]');
      const cs = getComputedStyle(es);
      return { bg: cs.backgroundColor, fg: cs.color, text: es.textContent.trim() };
    });
    const r = ratio(after.bg, after.fg);
    check(`dark/${accent}: selected cell readable`, r >= 4.5, `${r.toFixed(2)} (${after.fg} on ${after.bg})`);
    await p.close();
  }
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(x=>x.startsWith('PASS')).length}/${results.length} passed`);
})();
