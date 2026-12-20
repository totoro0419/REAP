const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true,ignoreHTTPSErrors:true});
 p.on('pageerror',console.error);
 const url=process.argv[2]||'http://localhost:8011/';
 for(const id of ['main/1','basic/276']){
  await p.goto(url+'#/'+id);
  await p.waitForSelector('.phrase');
  const a=p.locator('.phrase').first();
  await a.tap();
  const box=p.locator('.usage:visible');
  await box.waitFor();
  console.log(id,await box.innerText());
  assert(await box.evaluate(e=>e.scrollWidth<=e.clientWidth));
  await a.tap();assert.equal(await box.count(),0);
  await a.press('Enter');await box.waitFor();
  await a.press('Space');assert.equal(await box.count(),0);
  await p.reload();
 }
 }finally{await browser.close()}
})();
