/* SRS smoke test — verifies the study loop persists, undo restores, and the
 * dashboard reflects real activity. Usage: node flow-test.cjs [baseUrl] */
const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');

const base = process.argv[2] || 'http://localhost:5199';
const results = [];
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const jsClick = (selector) =>
  // eslint-disable-next-line no-undef
  (() => {
    const el = typeof document !== 'undefined' ? document.querySelector(selector) : null;
    if (el) el.click();
    return !!el;
  })();

const clickByText = (text, selector = 'button') =>
  (() => {
    const el = [...document.querySelectorAll(selector)].find((b) => (b.textContent || '').includes(text));
    if (el) el.click();
    return !!el;
  })();

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });

  await page.evaluateOnNewDocument(() => {
    // seed once per tab, otherwise a reload would wipe the progress we are testing
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1');
    localStorage.setItem(
      'repite_custom_decks',
      JSON.stringify([
        {
          id: 'custom_words_main',
          title: { 'ar-SA': 'مجموعة الكلمات' },
          isMainWordsDeck: true,
          sentences: [
            { es: 'la casa', ar: 'البيت' },
            { es: 'el perro', ar: 'الكلب' },
          ],
        },
      ])
    );
    localStorage.setItem('repite_saved_custom_words', JSON.stringify([{ es: 'la casa', ar: 'البيت' }]));
    localStorage.setItem('theme', 'light');
  });

  try {
    await page.goto(base + '/#/dashboard', { waitUntil: 'networkidle2' });
    await wait(700);

    check('home renders primary CTA', await page.evaluate(jsClick, '.rc-hero__btn'));
    // the study screen is code-split, so give the dev server time to compile it
    await page.waitForSelector('.rc-flash', { timeout: 20000 }).catch(() => {});
    check('study card renders', !!(await page.$('.rc-flash')));

    const navHidden = await page.evaluate(() => {
      const nav = document.querySelector('.rc-nav');
      return !nav || getComputedStyle(nav).display === 'none';
    });
    check('tab bar hidden during study', navHidden);

    await page.evaluate(jsClick, '.rc-btn--primary.rc-btn--lg');
    await wait(400);
    check('rating bar appears after reveal', !!(await page.$('.rc-rate__btn--good')));

    await page.evaluate(jsClick, '.rc-rate__btn--good');
    await wait(600);

    const afterRate = await page.evaluate(() => JSON.parse(localStorage.getItem('repite_srs_v1') || 'null'));
    const keys = afterRate ? Object.keys(afterRate.cards || {}) : [];
    check('review persisted to repite_srs_v1', keys.length === 1, keys.join(','));
    const card = keys.length ? afterRate.cards[keys[0]] : null;
    check('rated card moved to box 2', !!card && card.b === 2, card ? `box=${card.b}` : 'no card');
    check('day counter is 1', Object.values(afterRate.days || {})[0]?.r === 1);

    // undo
    const undid = await page.evaluate(clickByText, 'تراجع', '.rc-chip');
    check('undo control available', undid);
    await wait(500);
    const afterUndo = await page.evaluate(() => JSON.parse(localStorage.getItem('repite_srs_v1') || 'null'));
    const dayAfter = afterUndo ? Object.values(afterUndo.days || {})[0]?.r : null;
    check('undo restores day counter', dayAfter === 0, `r=${dayAfter}`);

    // rate again (undo restored the card to its hidden state) so the dashboard has something to show
    await page.evaluate(jsClick, '.rc-btn--primary.rc-btn--lg');
    await wait(300);
    await page.evaluate(jsClick, '.rc-rate__btn--good');
    await wait(500);
    await page.reload({ waitUntil: 'networkidle2' });
    await wait(800);
    const todayCount = await page.evaluate(() => {
      const el = document.querySelector('.rc-hero .rc-num');
      return el ? el.textContent.trim() : '';
    });
    check('dashboard shows real reviews after reload', todayCount === '1', `showed "${todayCount}"`);

    // legacy route redirect
    await page.goto(base + '/#/stats', { waitUntil: 'networkidle2' });
    await wait(600);
    const redirected = await page.evaluate(() => location.hash.includes('/progress'));
    check('/stats redirects to /progress', redirected, await page.evaluate(() => location.hash));

    // legend: no blocking alert dialogs on load
    check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  } catch (e) {
    check('test run completed without exception', false, e.message);
  }

  await browser.close();
  console.log(results.join('\n'));
  const failed = results.filter((r) => r.startsWith('FAIL'));
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
})();
