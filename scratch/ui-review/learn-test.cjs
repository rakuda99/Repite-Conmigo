const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (n, ok, x = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? ' — ' + x : ''}`);

const runKind = () =>
  document.querySelector('.rc-input[dir="ltr"]')
    ? 'typing'
    : document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length === 4
      ? 'mc'
      : [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some((x) => x.textContent.includes('تحقق'))
        ? 'order'
        : 'none';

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
  });

  await p.goto('http://localhost:5199/?auto=1#/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('.rc-hero__btn', { timeout: 25000 });
  await wait(900);
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', { timeout: 20000 });

  const introBtn = await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].map((b) => b.textContent.trim())[0]);
  check('intro offers teaching step', /تعلّم الكلمات/.test(introBtn || ''), introBtn);

  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find((x) => /تعلّم/.test(x.textContent)).click());
  await wait(600);
  const learn = await p.evaluate(() => ({
    word: document.querySelector('.rc-es')?.textContent,
    hasMic: [...document.querySelectorAll('button')].some((b) => b.textContent.includes('تدرّب على النطق')),
    sub: document.querySelector('.rc-topbar__sub')?.textContent,
  }));
  check('learn phase shows a word + translation', !!learn.word, `${learn.word} · ${learn.sub}`);
  check('pronunciation practice available', learn.hasMic);
  await p.screenshot({ path: 'learn-card.png' });

  // advance two teaching cards, then jump straight to the exercises
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'التالي')?.click());
  await wait(400);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('انتقل مباشرة'))?.click());
  await wait(700);
  await wait(400);
  const kind0 = await p.evaluate(() => {
      if (document.querySelector('.rc-input[dir="ltr"]')) return 'typing';
      if (document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length >= 2) return 'mc';
      if ([...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some((x) => x.textContent.includes('تحقق'))) return 'order';
      return 'none';
    });
  check('exercises start after learning', kind0 !== 'none', kind0);

  let answered = 0;
  let guard = 0;
  while (guard < 40) {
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
    guard += 1;
    const kind = await p.evaluate(() => {
      if (document.querySelector('.rc-input[dir="ltr"]')) return 'typing';
      if (document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length >= 2) return 'mc';
      if ([...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some((x) => x.textContent.includes('تحقق'))) return 'order';
      return 'none';
    });
    if (kind === 'none') break;
    if (kind === 'typing') {
      await p.evaluate(() => {
        const i = document.querySelector('.rc-input[dir="ltr"]');
        const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        s.call(i, 'zzz');
        i.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await wait(140);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find((x) => x.textContent.includes('تحقق'))?.click());
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
    } else if (kind === 'mc') {
      await p.evaluate(() => document.querySelectorAll('.rc-btn--ghost.rc-btn--block')[0].click());
    } else {
      await p.evaluate(() => [...document.querySelectorAll('.rc-word-chip')].forEach((c) => c.click()));
      await wait(140);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find((x) => x.textContent.includes('تحقق'))?.click());
    await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة'))?.click());
    }
    answered += 1;
    await wait(1250);
    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) break;
  }

  check('result screen reached', await p.evaluate(() => document.body.innerText.includes('الدقة')), `answered=${answered}`);
  await p.screenshot({ path: 'lesson-result-2.png' });

  const before = await p.evaluate(() => document.body.innerText.slice(0, 40));
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('متابعة') || b.textContent.includes('إعادة المحاولة') || b.textContent.includes('أعد هذا الدرس'))?.click());
  await wait(900);
  const after = await p.evaluate((beforeText) => ({
    sub: document.querySelector('.rc-topbar__sub')?.textContent,
    introVisible: [...document.querySelectorAll('button')].some((b) => /تعلّم الكلمات|ابدأ/.test(b.textContent)),
    changed: document.body.innerText.slice(0, 40) !== beforeText,
  }), before);
  check('continue/retry button reacts', after.changed || after.introVisible || /الدرس|اختبار|مراجعة/.test(after.sub || ''), `${after.sub || ''}`);
  await p.screenshot({ path: 'after-continue.png' });

  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
})();





