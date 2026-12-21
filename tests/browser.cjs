const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,proxy:process.env.TEST_PROXY?{server:process.env.TEST_PROXY}:undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,ignoreHTTPSErrors:true});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 p.setDefaultTimeout(40000);
 const base=process.argv[2]||'http://127.0.0.1:8011/';
 await p.goto(base);const click=s=>p.locator(s).first().click(),wait=s=>p.waitForSelector(s),photo=async n=>p.screenshot({path:'/tmp/'+n+'.png'});
 await wait('#r1');await photo('list');
 await click('[data-n="1"]');await wait('.meaning');await photo('agree');await wait('.history');assert.equal(await p.locator('#translate,details.history').count(),0);
 const ja=p.locator('.ja').first();
 assert.equal(await p.locator('.ja:visible').count(),0);
 await click('.translation');await ja.waitFor({state:'visible'});
 assert.equal(await p.locator('.ja:visible').count(),1);
 assert(await ja.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)<parseFloat(getComputedStyle(document.querySelector('.meaning')).fontSize)));
 await click('.translation');await ja.waitFor({state:'hidden'});
 await click('.translation');
 await click('#jumpIndex');assert.equal(await p.locator('.meta,.sources,#sheet small,article a').count(),0);await click('[data-link=ex5]');assert(await p.locator('article').evaluate(e=>e.scrollTop)>0);
 await click('#next');await wait('.meaning');assert.equal(await p.textContent('h1'),'oppose');assert.equal(await p.locator('.ja:visible').count(),0);
 await click('#back');await p.fill('#search','0004');await click('[data-n="4"]');await wait('.meaning');await photo('tip');
 await click('#jump');await p.fill('form input','41');await click('form button');await p.waitForFunction(()=>document.querySelector('h1')?.textContent==='manage');assert.equal(await p.locator('.draft').count(),0);assert(!(await p.textContent('article')).includes('The boat manages'));
 await click('#back');assert.equal(await p.inputValue('#search'),'0004');await p.fill('#search','');
 await p.locator('#list').evaluate(e=>e.scrollTop=6000);await click('[data-n="115"]');await wait('.example');
 await click('#next');await wait('.example');await click('#back');assert.equal(await p.locator('#list').evaluate(e=>e.scrollTop),6000);
 await click('[data-book=basic]');await click('[data-n="1"]');await wait('.example');await wait('.meaning');await photo('basic');
 await p.locator('#range').evaluate(e=>{e.value=716;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});await wait('.example');await wait('.meaning');assert(await p.isDisabled('#next'));
 await p.goto(base+'#/main/1');await p.setViewportSize({width:1340,height:860});await wait('.meaning');await photo('desktop');
 await p.fill('#search','agree');await p.press('#search','Enter');await wait('.meaning');
 for(const v of ['main/100','main/101','main/659','main/1601','basic/172','main/2300','main/2235','basic/2','main/1']){
  await p.goto(base+'#/'+v);await p.waitForFunction(v=>document.querySelector('#location').textContent.endsWith(v.split('/')[1].padStart(4,'0'))&&!!document.querySelector('.example'),v);
  await wait('.meaning');console.log(v,await p.textContent('h1'),await p.locator('.example').count());
 }
 assert.deepEqual(errors,[]);console.log('OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
