const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
const wait = ms => new Promise(r=>setTimeout(r,ms));
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox']});
  const p = await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument(() => {
    localStorage.clear(); localStorage.setItem('repite_skip_auth_v1','1'); localStorage.setItem('theme','light');
    const today = new Date().toISOString().slice(0,10);
    localStorage.setItem('repite_path_v1', JSON.stringify({ v:1, units:{ plan_greetings:{ lessons:{ 0:{done:true,at:today}, 1:{done:true,at:today} }, test:{passed:false,best:0}, checkpoint:{passed:false,best:0} } }, inProgress:null }));
  });
  await p.goto('http://localhost:5199/?auto=1#/', {waitUntil:'networkidle2'});
  await p.waitForSelector('.rc-hero__btn', {timeout:25000});
  await wait(900);
  console.log('hero:', await p.evaluate(() => document.querySelector('.rc-hero').innerText.replace(/\s+/g,' ').slice(0,100)));
  await p.evaluate(() => document.querySelector('.rc-hero__btn').click());
  await wait(1500);
  console.log('body:', await p.evaluate(() => document.body.innerText.replace(/\s+/g,' ').slice(0,160)));
  console.log('errors:', errs.slice(0,3).join(' | ')||'none');
  await p.screenshot({path:'debug-dialogue.png'});
  await b.close();
})();
