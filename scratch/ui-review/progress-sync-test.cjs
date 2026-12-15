const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const results=[]; const add=(n,ok,x='')=>results.push(`${ok?'PASS':'FAIL'}  ${n}${x?' — '+x:''}`);
const EMAIL = 'repite.sync.test@example.com', PASS = 'Test12345!';

async function signIn(p) {
  // the gate may take a moment (auth resolution + Firebase boot)
  for (let i = 0; i < 20; i++) {
    if (await p.evaluate(() => !!document.querySelector('.rc-hero__btn'))) return true;
    if (await p.evaluate(() => !!document.querySelector('#auth-email'))) break;
    await wait(500);
  }
  const hasGate = await p.evaluate(() => !!document.querySelector('#auth-email'));
  if (!hasGate) return await p.evaluate(() => !!document.querySelector('.rc-hero__btn'));
  await p.evaluate((email) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    const e = document.querySelector('#auth-email');
    const pw = document.querySelector('#auth-password');
    set.call(e, email); e.dispatchEvent(new Event('input', { bubbles: true }));
    set.call(pw, 'Test12345!'); pw.dispatchEvent(new Event('input', { bubbles: true }));
  }, EMAIL);
  await wait(200);
  await p.evaluate(() => [...document.querySelectorAll('button')].find(b=>b.textContent.includes('تسجيل الدخول'))?.click());
  for (let i = 0; i < 20; i++) {
    await wait(1000);
    if (await p.evaluate(() => !!document.querySelector('.rc-hero__btn'))) return true;
  }
  return false;
}

(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});

  /* device A: sign in, mark unit 1 lesson 0 done and mid-lesson pointer */
  const a = await b.newPage();
  await a.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await a.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('theme','light'); });
  await a.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3000);
  add('device A signed in', await signIn(a));

  const A_PROGRESS = {
    v: 1,
    units: { plan_greetings: { lessons: { 0: { done: true, at: '2026-12-12T09:00:00.000Z', accuracy: 88, stars: 2 } }, test: {}, checkpoint: {} } },
    inProgress: { unitId: 'plan_family', lessonIndex: 1, cursor: 3, at: Date.now(), total: 8 }
  };
  await a.evaluate((progress) => {
    localStorage.setItem('repite_path_v1', JSON.stringify(progress));
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards: { 'hola': { b: 3, n: 5, due: '2026-12-20', ok: 4, bad: 1 } }, days: {}, streak: { c: 2, last: '2026-12-12', best: 4 }, goal: 20, totals: { r: 12 } }));
    localStorage.setItem('repite_xp_v1', JSON.stringify({ v: 1, total: 321, bestCombo: 6, days: { '2026-12-12': { xp: 40, ex: 5, ok: 4 } } }));
    window.dispatchEvent(new Event('repite_path_updated'));
  }, A_PROGRESS);
  await wait(6000); // debounce (2.5s) + push

  /* device B: clean storage, same account → should receive the progress */
  const c = await b.newPage();
  await c.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await c.evaluateOnNewDocument(() => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.clear(); localStorage.setItem('theme','light'); });
  await c.goto('http://localhost:5299/#/', {waitUntil:'networkidle2'});
  await wait(3000);
  add('device B signed in', await signIn(c));
  await wait(5000);

  const merged = await c.evaluate(() => ({
    path: JSON.parse(localStorage.getItem('repite_path_v1') || '{}'),
    srs: JSON.parse(localStorage.getItem('repite_srs_v1') || '{}'),
    xp: JSON.parse(localStorage.getItem('repite_xp_v1') || '{}'),
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 80)
  }));
  const lessonDone = merged.path?.units?.plan_greetings?.lessons?.['0']?.done === true;
  add('completed lesson arrives on device B', lessonDone, JSON.stringify(merged.path?.units?.plan_greetings || null));
  add('mid-lesson pointer arrives (unit + cursor)', merged.path?.inProgress?.unitId === 'plan_family' && merged.path?.inProgress?.cursor === 3, JSON.stringify(merged.path?.inProgress || null));
  add('SRS card arrives', merged.srs?.cards?.hola?.n === 5, JSON.stringify(merged.srs?.cards?.hola || null));
  add('XP total arrives', merged.xp?.total === 321, String(merged.xp?.total));
  const ui = await c.evaluate(() => ({
    total: (document.body.innerText.match(/المجموع\\s*(\\d+)/) || [])[1] || null,
    resume: document.body.innerText.includes('درس غير مكتمل'),
    banner: (document.body.innerText.match(/درس غير مكتمل[^\\n]*/) || [''])[0]
  }));
  add('device B UI shows the synced total', ui.total === '321', JSON.stringify(ui));
  add('device B offers a cross-device resume banner', ui.resume, ui.banner);
  await c.screenshot({path:'sync-device-b.png'});
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();





