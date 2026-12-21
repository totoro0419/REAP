const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 try{
  for(const [book,n] of [['main',250],['basic',251]]){
   const context=await browser.newContext({viewport:{width:360,height:780},hasTouch:true,reducedMotion:book==='basic'?'reduce':'no-preference'});
   const p=await context.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e));
   p.setDefaultTimeout(5000);
   await p.goto(process.argv[2]+'#/'+book+'/'+n);
   await p.waitForSelector('#related[data-ready]',{state:'attached'});
   await p.waitForLoadState('networkidle');
   await context.setOffline(true);
   for(const step of [1,1,-1,-1,-1,-1]){
    await p.click(step===1?'#next':'#prev');
    await p.waitForSelector('#related[data-ready]',{state:'attached'});
    assert(await p.locator('.example').count()>0);
    assert.equal(await p.locator('.ja:visible').count(),0);
    assert(await p.locator('article').evaluate(a=>a.scrollWidth<=a.clientWidth));
   }
   assert(p.url().endsWith('/'+(n-2)));
   assert.deepEqual(errors,[]);
   console.log(book,'±2 OK');await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
