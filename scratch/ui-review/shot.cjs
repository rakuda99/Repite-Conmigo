/* UI review harness — captures screenshots of Repite Conmigo web app.
 * Usage: node shot.cjs <outDir> [baseUrl]
 */
const path = require('path');
const fs = require('fs');
const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');

const outDir = process.argv[2] || path.join(__dirname, 'shots');
const base = process.argv[3] || 'http://localhost:5199';
const DARK = process.argv[4] === 'dark';
fs.mkdirSync(outDir, { recursive: true });

const SEED = {
  repite_custom_decks: JSON.stringify([
    {
      id: 'custom_words_main',
      title: { 'ar-SA': 'مجموعة الكلمات', 'en-US': 'My Words' },
      isMainWordsDeck: true,
      sentences: [
        { es: 'la casa', ar: 'البيت', contentType: 'word' },
        { es: 'el perro', ar: 'الكلب', contentType: 'word' },
        { es: 'comer', ar: 'يأكل', contentType: 'word' },
        { es: 'la ventana', ar: 'النافذة', contentType: 'word' },
        { es: 'el libro', ar: 'الكتاب', contentType: 'word' },
      ],
    },
    {
      id: 'custom_saved_words',
      title: { 'ar-SA': 'الكلمات المختارة' },
      sentences: [{ es: 'gracias', ar: 'شكراً', contentType: 'word' }],
    },
  ]),
  repite_saved_custom_words: JSON.stringify([
    { es: 'la casa', ar: 'البيت' },
    { es: 'el perro', ar: 'الكلب' },
    { es: 'comer', ar: 'يأكل' },
    { es: 'la ventana', ar: 'النافذة' },
  ]),
  repite_srs_v1: JSON.stringify({
    v: 1,
    cards: {
      'la casa': { b: 4, due: '2026-12-01', n: 6, ok: 5, bad: 1, last: '2026-12-04T10:00:00.000Z', es: 'la casa', ar: 'البيت' },
      'el perro': { b: 2, due: '2026-12-05', n: 3, ok: 2, bad: 1, last: '2026-12-04T10:00:00.000Z', es: 'el perro', ar: 'الكلب' },
      comer: { b: 1, due: '2026-12-05', n: 2, ok: 1, bad: 1, last: '2026-12-04T10:00:00.000Z', es: 'comer', ar: 'يأكل' },
      'la ventana': { b: 3, due: '2026-12-09', n: 4, ok: 4, bad: 0, last: '2026-12-04T10:00:00.000Z', es: 'la ventana', ar: 'النافذة' },
    },
    days: {
      '2026-11-29': { r: 12, s: 300, w: 2 },
      '2026-11-30': { r: 24, s: 500, w: 4 },
      '2026-12-01': { r: 8, s: 200, w: 1 },
      '2026-12-02': { r: 30, s: 700, w: 5 },
      '2026-12-03': { r: 18, s: 400, w: 3 },
      '2026-12-04': { r: 26, s: 620, w: 2 },
      '2026-12-05': { r: 14, s: 360, w: 2 },
    },
    streak: { c: 5, last: '2026-12-05', best: 9 },
    goal: 20,
    totals: { r: 132 },
  }),
  theme: DARK ? 'dark' : 'light',
};

const ROUTES = [
  ['home', '/#/'],
  ['words', '/#/words'],
  ['sentences', '/#/sentences'],
  ['stories', '/#/stories'],
  ['more', '/#/more'],
  ['verbs', '/#/verbs'],
  ['progress', '/#/progress'],
  ['settings', '/#/settings'],
];

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--lang=ar'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const t = m.text();
      if (!/favicon|net::ERR_|Failed to load resource|Warning:/i.test(t)) errors.push('CONSOLE: ' + t);
    }
  });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((seed) => {
    try {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    } catch (e) {}
  }, SEED);

  for (const [name, route] of ROUTES) {
    try {
      await page.goto(base + route, { waitUntil: 'networkidle2', timeout: 25000 });
      await new Promise((r) => setTimeout(r, 700));
      await page.screenshot({ path: path.join(outDir, `${name}.png`) });
    } catch (e) {
      errors.push(`NAV ${name}: ${e.message}`);
    }
  }

  // study flow: home -> primary CTA -> reveal -> rate
  try {
    await page.goto(base + '/#/', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 500));
    const cta = await page.$('.rc-hero__btn');
    if (cta) {
      await cta.click();
      await new Promise((r) => setTimeout(r, 900));
      await page.screenshot({ path: path.join(outDir, 'study.png') });
      const reveal = await page.$$('.rc-btn');
      const revealBtn = await page.$('.rc-btn--primary.rc-btn--lg');
      if (revealBtn) {
        await revealBtn.click();
        await new Promise((r) => setTimeout(r, 500));
        await page.screenshot({ path: path.join(outDir, 'study-revealed.png') });
        const rate = await page.$('.rc-rate__btn--good');
        if (rate) {
          await rate.click();
          await new Promise((r) => setTimeout(r, 600));
          await page.screenshot({ path: path.join(outDir, 'study-rated.png') });
        }
      }
    }
  } catch (e) {
    errors.push('FLOW: ' + e.message);
  }

  // deck list -> menu sheet
  try {
    await page.goto(base + '/#/words', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 600));
    const menu = await page.$('.rc-deck .rc-iconbtn:last-child');
    if (menu) {
      await menu.click();
      await new Promise((r) => setTimeout(r, 600));
      await page.screenshot({ path: path.join(outDir, 'deck-menu.png') });
    }
  } catch (e) {
    errors.push('MENU: ' + e.message);
  }

  await browser.close();
  console.log(errors.length ? errors.join('\n') : 'NO_ERRORS');
  console.log('shots ->', outDir);
})();
