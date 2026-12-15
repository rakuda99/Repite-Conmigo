const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluateOnNewDocument(() => {
    localStorage.setItem('repite_saved_custom_words', JSON.stringify([
      {es:'la casa',ar:'البيت'},{es:'el perro',ar:'الكلب'},{es:'comer',ar:'يأكل'},
      {es:'la ventana',ar:'النافذة'},{es:'el libro',ar:'الكتاب'},{es:'gracias',ar:'شكراً'}
    ]));
    localStorage.setItem('theme','light');
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,700));
  await p.screenshot({path:'shots-listen/home.png'});
  await p.goto('http://localhost:5199/?auto=1#/listen', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,900));
  await p.screenshot({path:'shots-listen/listen.png'});
  // answer one
  const clicked = await p.evaluate(() => { const b = [...document.querySelectorAll('.rc-btn--ghost')].find(x=>x.classList.contains('rc-btn--block')); if(b){b.click();return b.textContent;} return null; });
  await new Promise(r=>setTimeout(r,500));
  await p.screenshot({path:'shots-listen/listen-answered.png'});
  console.log('clicked:', clicked, 'errors:', errs.length ? errs.join('|') : 'none');
  await b.close();
})();
