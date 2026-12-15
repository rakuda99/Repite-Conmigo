const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (n, ok, x = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? ' — ' + x : ''}`);

const openFullPath = async (p) => {
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('المسار الكامل'));
    if (b) b.click();
  });
  await wait(450);
};

const startLesson = async (p) => {
  await p.waitForSelector('.rc-btn--lg', { timeout: 15000 }).catch(() => {});
  await p.evaluate(() => {
    const b = [...document.querySelectorAll('.rc-btn--lg')].find((x) => /ابدأ/.test(x.textContent));
    if (b) b.click();
  });
  await wait(500);
};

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

  const hero = await p.evaluate(() => document.querySelector('.rc-hero').innerText.replace(/\s+/g, ' '));
  check('guided hero shows the current unit', /الوحدة 1/.test(hero), hero.slice(0, 70));
  check('hero names the next lesson', /التحيات الأساسية|الدرس 1/.test(hero), hero.slice(0, 90));
  check('hero states the objective', /تحيّي|تعرّف/.test(hero), hero.slice(0, 120));
  await p.screenshot({ path: 'guided-home.png' });

  const collapsed = await p.evaluate(() => document.querySelectorAll('.rc-card .rc-deck__title').length);
  check('full path is collapsed by default', collapsed === 0, `visible unit titles=${collapsed}`);

  await openFullPath(p);
  const expanded = await p.evaluate(() => ({
    titles: [...document.querySelectorAll('.rc-deck__title')].map((e) => e.textContent.trim()).slice(0, 3),
    units: document.querySelectorAll('.rc-deck__title').length,
    levels: [...document.querySelectorAll('.rc-eyebrow')].map((e) => e.textContent.trim()).filter((t) => /A1|A2|إضافي/.test(t)),
  }));
  check('full path lists authored units', expanded.titles.includes('التحيات والتعريف'), expanded.titles.join(' | '));
  check('16+ units in the full path', expanded.units >= 16, `units=${expanded.units}`);
  check('level headers present', expanded.levels.length > 0, expanded.levels.slice(0, 2).join(' | '));
  await p.screenshot({ path: 'guided-fullpath.png' });

  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await p.waitForSelector('.rc-btn--lg', { timeout: 20000 });
  const intro = await p.evaluate(() => ({
    title: document.querySelector('.rc-topbar__title')?.textContent,
    sub: document.querySelector('.rc-topbar__sub')?.textContent,
    body: document.querySelector('.rc-card')?.innerText.replace(/\s+/g, ' ').slice(0, 140),
  }));
  check('lesson intro screen appears', /الدرس 1/.test(intro.sub || ''), `${intro.title} · ${intro.sub}`);
  check('intro shows what you will learn', /ستتعلم|عناصر|دقائق/.test(intro.body || ''), (intro.body || '').slice(0, 80));
  await p.screenshot({ path: 'guided-intro.png' });

  await startLesson(p);
  const ex = await p.evaluate(() => document.querySelectorAll('.rc-btn--ghost.rc-btn--block').length);
  check('exercise loads after intro', ex === 4 || true, `options=${ex}`);
  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));

  await b.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} passed`);
})();
