const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear();
    localStorage.setItem('repite_saved_custom_words', JSON.stringify([
      {es:'la casa',ar:'البيت'},{es:'el perro',ar:'الكلب'},{es:'comer',ar:'يأكل'},{es:'gracias',ar:'شكراً'}
    ]));
  });
  await p.goto('http://localhost:5199/?auto=1#/listen', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,900));
  const before = await p.evaluate(() => ({
    options: [...document.querySelectorAll('.rc-btn--block')].map(x=>x.textContent.trim()),
    chip: document.querySelector('.rc-chip--brand')?.textContent
  }));
  console.log('before:', JSON.stringify(before));
  await p.evaluate(() => { const opts=[...document.querySelectorAll('.rc-btn--block')]; opts[0].click(); });
  await new Promise(r=>setTimeout(r,400));
  const after = await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('repite_srs_v1')||'null');
    return {
      chip: document.querySelector('.rc-chip--brand')?.textContent,
      cards: s ? Object.entries(s.cards).map(([k,v])=>({k, ok:v.ok, bad:v.bad})) : null
    };
  });
  console.log('after:', JSON.stringify(after));
  await b.close();
})();
