const puppeteer = require('D:/MY DATA/MY APP/Repite Conmigo/web-app/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({headless:'new',args:['--no-sandbox','--allow-file-access-from-files']});
  const p = await b.newPage();
  await p.setViewport({width:960,height:900});
  await p.goto('file:///D:/MY%20DATA/MY%20APP/Repite%20Conmigo/scratch/photos.html', {waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1500));
  await p.screenshot({path:'photos-sheet.png', fullPage:true});
  const broken = await p.evaluate(() => [...document.images].filter(i=>!i.naturalWidth).map(i=>i.src.split('/').pop()));
  console.log('broken:', JSON.stringify(broken));
  await b.close();
})();
