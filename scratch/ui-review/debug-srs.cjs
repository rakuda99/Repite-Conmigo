const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1');
    localStorage.setItem('repite_custom_decks', JSON.stringify([{id:'custom_words_main',title:{'ar-SA':'مجموعة الكلمات'},isMainWordsDeck:true,sentences:[{es:'la casa',ar:'البيت'},{es:'el perro',ar:'الكلب'}]}]));
    localStorage.setItem('repite_saved_custom_words', JSON.stringify([{es:'la casa',ar:'البيت'}]));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,700));
  const dump = async (tag) => console.log(tag, await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('repite_srs_v1')||'null');
    return { days: s && s.days, cards: s && Object.keys(s.cards||{}).length, hero: document.querySelector('.rc-hero .rc-num')?.textContent };
  }));
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await new Promise(r=>setTimeout(r,700));
  await p.evaluate(() => document.querySelector('.rc-btn--primary.rc-btn--lg').click());
  await new Promise(r=>setTimeout(r,300));
  await p.evaluate(() => document.querySelector('.rc-rate__btn--good').click());
  await new Promise(r=>setTimeout(r,800));
  await dump('after rate 1:');
  await p.evaluate(() => [...document.querySelectorAll('.rc-chip')].find(x=>x.textContent.includes('تراجع'))?.click());
  await new Promise(r=>setTimeout(r,500));
  await dump('after undo:');
  const hasReveal = await p.evaluate(() => { const el = document.querySelector('.rc-btn--primary.rc-btn--lg'); if (el) { el.click(); return true; } return false; });
  console.log('reveal clicked:', hasReveal);
  await new Promise(r=>setTimeout(r,300));
  const hasRate = await p.evaluate(() => { const el = document.querySelector('.rc-rate__btn--good'); if (el) { el.click(); return true; } return false; });
  console.log('rate clicked:', hasRate);
  await new Promise(r=>setTimeout(r,800));
  await dump('after rate 2:');
  await p.reload({waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,800));
  await dump('after reload:');
  await b.close();
})();
