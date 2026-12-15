const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const lum = (c) => { const m = c.match(/[\d.]+/g); if(!m) return 0; const [r,g,b] = m.slice(0,3).map(Number).map(v=>{v = v>1? v/255 : v; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*r+0.7152*g+0.0722*b; };
const ratio = (a,b) => { const L1=lum(a), L2=lum(b); const hi=Math.max(L1,L2), lo=Math.min(L1,L2); return (hi+0.05)/(lo+0.05); };
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  for (const theme of ['light','dark']) {
    const p = await b.newPage();
    await p.setViewport({width:360,height:800,isMobile:true,hasTouch:true});
    await p.evaluateOnNewDocument((t) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme', t); }, theme);
    await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
    await p.waitForSelector('.rc-hero__btn', {timeout:25000});
    await wait(900);
    const meta = await p.evaluate(() => ({
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      title: document.title,
      h1: document.querySelectorAll('h1').length,
      skip: !!document.querySelector('[data-skip-link="true"]'),
      main: !!document.querySelector('main, [role="main"]'),
      nav: !!document.querySelector('nav, [role="navigation"]'),
      vars: (() => { const cs = getComputedStyle(document.documentElement); return { ink: cs.getPropertyValue('--ink').trim(), bg: cs.getPropertyValue('--bg').trim(), ink2: cs.getPropertyValue('--ink-2').trim(), surface: cs.getPropertyValue('--surface').trim(), brand: cs.getPropertyValue('--brand').trim(), onBrand: cs.getPropertyValue('--on-brand').trim() }; })()
    }));
    add(`${theme}: html lang + dir`, meta.lang === 'ar' && meta.dir === 'rtl', `${meta.lang}/${meta.dir}`);
    add(`${theme}: page title`, !!meta.title, meta.title.slice(0, 40));
    add(`${theme}: has <main> landmark`, meta.main);
    add(`${theme}: has <nav> landmark`, meta.nav);
    add(`${theme}: skip link`, meta.skip);
    const body = await p.evaluate(() => { const el = document.querySelector('.rc-wrap') || document.body; const cs = getComputedStyle(el); return { color: cs.color, bg: getComputedStyle(document.body).backgroundColor }; });
    add(`${theme}: body text contrast`, ratio(body.color, body.bg) >= 4.5, `${ratio(body.color, body.bg).toFixed(2)} (${body.color} on ${body.bg})`);
    // smallest interactive target
    const small = await p.evaluate(() => {
      const els = [...document.querySelectorAll('button, a, [role="button"], input, select, textarea')];
      return els.map(e => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), tag: e.tagName, text: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 22) }; })
        .filter(x => x.w > 0 && x.h > 0 && (x.w < 24 || x.h < 24));
    });
    add(`${theme}: touch targets >= 24px`, small.length === 0, JSON.stringify(small.slice(0, 3)));
    await p.close();
  }
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

