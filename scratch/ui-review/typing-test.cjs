const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (n, ok, x = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? ' — ' + x : ''}`);

(async () => {
  const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('s')) return;
    sessionStorage.setItem('s', '1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1');
    localStorage.setItem('theme', 'light');
    const words = ['hola', 'buenos días', 'buenas tardes', 'buenas noches', 'adiós', 'hasta luego', 'por favor', 'gracias', 'me llamo', 'cómo estás', 'bien', 'mal', 'sí', 'no', 'perdón', 'mucho gusto'];
    const cards = {};
    words.forEach((w) => {
      cards[w] = { b: 3, due: '2026-12-01', n: 5, ok: 4, bad: 1, es: w, ar: 'x' };
    });
    localStorage.setItem('repite_srs_v1', JSON.stringify({ v: 1, cards, days: {}, streak: { c: 0, last: '', best: 0 }, goal: 20, totals: { r: 5 } }));
  });

  await p.goto('http://localhost:5199/?auto=1#/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('.rc-hero__btn', { timeout: 25000 });
  await wait(900);

  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('المسار الكامل'))?.click());
  await wait(500);
  const units = await p.evaluate(() => document.querySelectorAll('.rc-deck__title').length);
  check('16 authored units in path', units >= 16, `units=${units}`);

  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', { timeout: 20000 });
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find((x) => /تعلّم|ابدأ/.test(x.textContent))?.click());
  await wait(700);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(800);

  let typing = 0;
  let answered = 0;
  let reached = false;

  for (let i = 0; i < 30; i += 1) {

    // solve a matching round if the board is on screen
    await p.evaluate(async () => {
      const cells = [...document.querySelectorAll('[data-match-key]')];
      if (!cells.length) return;
      const keys = [...new Set(cells.map((c) => c.dataset.matchKey))];
      for (const k of keys) {
        const l = document.querySelector('[data-match-key="' + k + '"][data-match-side="es"]');
        const r = document.querySelector('[data-match-key="' + k + '"][data-match-side="ar"]');
        if (l && r && !l.disabled && !r.disabled) {
          l.click();
          r.click();
          await new Promise((res) => setTimeout(res, 60));
        }
      }
    });
    await wait(700);
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
    await wait(400);
    const st = await p.evaluate(() => ({
      typing: !!document.querySelector('.rc-input[dir="ltr"]'),
      opts: document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length,
      check: [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some((x) => x.textContent.includes('تحقق')),
    }));
    if (st.typing) typing += 1;

    await p.evaluate(() => {
      const input = document.querySelector('.rc-input[dir="ltr"]');
      if (input) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'zzz');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      const opts = document.querySelectorAll('.rc-btn--ghost.rc-btn--block');
      if (opts.length) opts[0].click();
    });
    await wait(250);
    await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find((x) => x.textContent.includes('تحقق'))?.click());
    await wait(400);
    /* production exercises now wait for an explicit tap */
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
    await wait(1150);
    answered += 1;

    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) {
      reached = true;
      break;
    }
  }

  check('typing exercise generated', typing > 0, `typing=${typing}`);
  check('lesson completed', reached, `answered=${answered}`);
  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));

  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
})();


