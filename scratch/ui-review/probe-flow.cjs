const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light'); });
  await p.goto('http://localhost:5299/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(700);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', {timeout:20000});
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find(x=>/تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  for (let i=0;i<25;i++){
    const st = await p.evaluate(() => ({
      title: document.querySelector('.rc-topbar')?.innerText.replace(/\s+/g,' ').slice(0,40),
      sub: document.querySelector('.rc-topbar__sub')?.textContent,
      match: document.querySelectorAll('[data-match-key]').length,
      body: document.body.innerText.replace(/\s+/g,' ').slice(0,60)
    }));
    console.log(i, JSON.stringify(st));
    if (/نتيجة|التالي:/.test(st.title||'') ) break;
    if (st.match) {
      await p.evaluate(async () => {
        const cells = [...document.querySelectorAll('[data-match-key]')];
        const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];
        for (const k of keys) {
          const l = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
          const r = document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]');
          if (l && r && !l.disabled && !r.disabled) {
            l.click(); await new Promise(x=>setTimeout(x,60));
            r.click(); await new Promise(x=>setTimeout(x,60));
            document.querySelector('[data-match-check]')?.click();
            await new Promise(x=>setTimeout(x,120));
          }
        }
      });
      await wait(900);
      await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('متابعة'))?.click());
      await wait(600);
      continue;
    }
    await p.evaluate(() => {
      const inp = document.querySelector('.rc-input[dir="ltr"]');
      if (inp) { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; s.call(inp,'x'); inp.dispatchEvent(new Event('input',{bubbles:true})); return; }
      const o = document.querySelectorAll('.rc-btn--ghost.rc-btn--block'); if (o.length) o[0].click();
    });
    await wait(250);
    await p.evaluate(() => [...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='تحقق')?.click());
    await wait(500);
  }
  await b.close();
})();
