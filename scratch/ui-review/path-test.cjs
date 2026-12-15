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
    const words = [
      ['la casa', 'البيت'], ['el perro', 'الكلب'], ['comer', 'يأكل'], ['la ventana', 'النافذة'],
      ['el libro', 'الكتاب'], ['gracias', 'شكراً'], ['el agua', 'الماء'], ['la mesa', 'الطاولة'],
      ['el sol', 'الشمس'], ['la noche', 'الليل'], ['amigo', 'صديق'], ['feliz', 'سعيد'],
    ].map(([es, ar]) => ({ es, ar }));
    localStorage.setItem('repite_custom_decks', JSON.stringify([{ id: 'custom_words_main', title: { 'ar-SA': 'مجموعة الكلمات' }, isMainWordsDeck: true, sentences: words }]));
    localStorage.setItem('repite_saved_custom_words', JSON.stringify(words));
    localStorage.setItem('theme', 'light');
  });

  await p.goto('http://localhost:5199/?auto=1#/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('.rc-hero__btn', { timeout: 25000 });
  await wait(900);

  const hero = await p.evaluate(() => document.querySelector('.rc-hero__btn')?.innerText.replace(/\s+/g, ' '));
  check('next-step CTA present', !!hero, hero);

  // full path expands
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('المسار الكامل'))?.click());
  await wait(500);
  const units = await p.evaluate(() => document.querySelectorAll('.rc-deck__title').length);
  check('path renders units', units > 0, `units=${units}`);

  // quests expand
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('مهام اليوم'))?.click());
  await wait(450);
  const quests = await p.evaluate(() => document.querySelectorAll('.rc-progress').length);
  check('quests render', quests >= 3, `bars=${quests}`);

  // start the lesson through the intro
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', { timeout: 20000 });
  await p.evaluate(() => [...document.querySelectorAll('.rc-btn--lg')].find((x) => /تعلّم|ابدأ/.test(x.textContent))?.click()); await wait(600); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('انتقل مباشرة'))?.click()); await wait(600);
  await wait(600);
  const opts = await p.evaluate(() => document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length);
  check('lesson runner opened', opts === 4, `options=${opts}`);

  let answered = 0;
  for (let i = 0; i < 12; i += 1) {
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
    const kind = await p.evaluate(() => {
      if (document.querySelector('.rc-input[dir="ltr"]')) return 'typing';
      if (document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length >= 2) return 'mc';
      if ([...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].some((x) => x.textContent.includes('تحقق'))) return 'order';
      return 'none';
    });
    if (kind === 'none') break;
    if (kind === 'typing') {
      await p.evaluate(() => {
        const inp = document.querySelector('.rc-input[dir="ltr"]');
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(inp, 'zzz');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await wait(150);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find((x) => x.textContent.includes('تحقق'))?.click());
    } else if (kind === 'mc') {
      await p.evaluate(() => document.querySelectorAll('.rc-btn--ghost.rc-btn--block')[0].click());
    } else {
      await p.evaluate(() => [...document.querySelectorAll('.rc-word-chip')].forEach((c) => c.click()));
      await wait(150);
      await p.evaluate(() => [...document.querySelectorAll('.rc-btn--primary.rc-btn--block')].find((x) => x.textContent.includes('تحقق'))?.click());
    }
    answered += 1;
    await wait(1450);
    if (await p.evaluate(() => document.body.innerText.includes('الدقة'))) break;
  }

  check('lesson completed', await p.evaluate(() => document.body.innerText.includes('الدقة')), `answered=${answered}`);
  const xpRaw = await p.evaluate(() => localStorage.getItem('repite_xp_v1'));
  check('xp persisted', !!xpRaw && JSON.parse(xpRaw).total > 0, xpRaw ? `${JSON.parse(xpRaw).total} xp` : 'none');
  const pathRaw = await p.evaluate(() => localStorage.getItem('repite_path_v1'));
  check('path progress saved', !!pathRaw && pathRaw.includes('"attempts"'), pathRaw ? 'yes' : 'no');
  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));

  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
})();

