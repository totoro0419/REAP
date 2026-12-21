const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true});
  p.setDefaultTimeout(5000);
  await p.goto(process.argv[2]);await p.waitForSelector('#r1');
  await p.click('aside .settings');
  const colors=new Set();
  for(const id of ['green','blue','rose','amber','slate','purple']){
   await p.tap('#themes input[value='+id+']');
   colors.add(await p.locator('#books [aria-pressed=true]').evaluate(el=>getComputedStyle(el).backgroundColor));
  }
  assert.equal(colors.size,6);
  await p.click('#close');await p.click('#r1 button');await p.waitForSelector('.example');
  await p.reload();await p.waitForSelector('.example');await p.click('#bar .settings');
  assert.equal(await p.inputValue('#themes input:checked'),'purple');
  assert(await p.locator('#sheet').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await p.waitForTimeout(220);await p.screenshot({path:'/tmp/reap-theme.png'});
  console.log('Theme OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
