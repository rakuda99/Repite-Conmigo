const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const today = new Date().toISOString().slice(0,10);
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{
      plan_greetings:{ lessons:{0:{done:true,at:today},1:{done:true,at:today},2:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} },
      plan_politeness:{ lessons:{0:{done:true,at:today},1:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:true,best:100} },
      plan_articles:{ lessons:{0:{done:true,at:today},1:{done:true,at:today}}, test:{passed:true,best:100}, checkpoint:{passed:false,best:0} }
    }, inProgress:null }));
  });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(900);
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/ابدأ/.test(x.textContent))?.click());
  await wait(900);
  for (let i=0;i<8;i++){
    const st = await p.evaluate(() => ({
      chip: [...document.querySelectorAll('.rc-chip')].map(c=>c.textContent.trim()).join('|'),
      board: document.querySelectorAll('[data-match-key]').length,
      sub: document.querySelector('.rc-topbar__sub')?.textContent,
      verdict: /إجابة صحيحة|إجابة غير صحيحة|قريب/.test(document.body.innerText)
    }));
    console.log(i, JSON.stringify(st));
    if (st.board) {
      await p.evaluate(async () => {
        const cells = [...document.querySelectorAll('[data-match-key]')];
        const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];
        for (const k of keys) {
          const l = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
          const r = document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]');
          if (l && r && !l.disabled && !r.disabled) { l.click(); r.click(); await new Promise(res => setTimeout(res, 80)); }
        }
      });
      await wait(900);
      await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('متابعة'))?.click());
      await wait(700);
      continue;
    }
    await p.evaluate(() => {
      const inp=document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o=document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if(o.length) o[0].click();
    });
    await wait(200);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(700);
  }
  await b.close();
})();
