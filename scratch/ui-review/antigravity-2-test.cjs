const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const check=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const lum = (c) => { const [r,g,b] = c.match(/\d+/g).slice(0,3).map(Number).map(v=>{v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4);}); return 0.2126*r+0.7152*g+0.0722*b; };
const contrast = (a,c) => { const L1=lum(a), L2=lum(c); const hi=Math.max(L1,L2), lo=Math.min(L1,L2); return (hi+0.05)/(lo+0.05); };
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  for (const accent of ['sage','sand','indigo']) {
    const p = await b.newPage();
    await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
    await p.evaluateOnNewDocument((a) => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); localStorage.setItem('repite_accent_v1', a); }, accent);
    await p.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
    await p.waitForSelector('.rc-hero__btn', {timeout:25000});
    await wait(900);
    const colors = await p.evaluate(() => {
      const btn = document.querySelector('.rc-hero__btn');
      const cs = getComputedStyle(btn);
      return {
        heroBg: cs.backgroundColor,
        heroFg: cs.color,
      };
    });
    const hero = contrast(colors.heroBg, colors.heroFg);
    check(`dark/${accent}: hero button contrast >= 4.5`, hero >= 4.5, `${hero.toFixed(2)} (${colors.heroFg} on ${colors.heroBg})`);
    await p.close();
  }
  // background swatch readability in dark mode
  const p2 = await b.newPage();
  await p2.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p2.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','dark'); });
  await p2.goto('http://localhost:5299/#/settings', {waitUntil:'networkidle2'});
  await wait(1500);
  const swatch = await p2.evaluate(() => {
    const btn = document.querySelector('button[aria-label="الخلفية وردي"]');
    const span = btn?.querySelector('span');
    if (!span) return null;
    const s = getComputedStyle(span);
    return { bg: s.backgroundColor, fg: s.color };
  });
  const sw = swatch ? contrast(swatch.bg, swatch.fg) : 0;
  check('dark: background swatch label readable', sw >= 4.5, `${sw.toFixed(2)} (${swatch?.fg} on ${swatch?.bg})`);
  await p2.screenshot({path:'dark-settings.png'});
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();

