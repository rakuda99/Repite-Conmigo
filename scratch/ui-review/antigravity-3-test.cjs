const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const lum = (c) => { const [r,g,b] = c.match(/\d+/g).slice(0,3).map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*r+0.7152*g+0.0722*b; };
const contrast = (a,c) => { const L1=lum(a), L2=lum(c); const hi=Math.max(L1,L2), lo=Math.min(L1,L2); return (hi+0.05)/(lo+0.05); };
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  for (const mode of ['light','dark']) {
    for (const accent of ['sage','sand','indigo']) {
      const p = await b.newPage();
      await p.setViewport({width:390,height:844});
      await p.evaluateOnNewDocument((a, m) => { localStorage.clear(); localStorage.setItem('theme', m); localStorage.setItem('repite_accent_v1', a); }, accent, mode);
      await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
      await wait(900);
      const c = await p.evaluate(() => {
        const el = document.createElement('button');
        el.className = 'rc-btn rc-btn--primary rc-btn--lg';
        el.textContent = 'متابعة';
        el.style.position = 'fixed';
        el.style.insetInlineStart = '-9999px';
        document.body.appendChild(el);
        const s = getComputedStyle(el);
        const out = { bg: s.backgroundColor, fg: s.color };
        el.remove();
        return out;
      });
      const ratio = contrast(c.bg, c.fg);
      check(`${mode}/${accent}: primary button AA`, ratio >= 4.5, `${ratio.toFixed(2)} (${c.fg} on ${c.bg})`);
      await p.close();
    }
  }
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
