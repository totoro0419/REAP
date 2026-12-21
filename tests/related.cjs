const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,proxy:process.env.TEST_PROXY?{server:process.env.TEST_PROXY}:undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true,ignoreHTTPSErrors:true});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const base=process.argv[2]||'http://127.0.0.1:8123/';
 const wait=s=>p.waitForSelector(s),click=s=>p.locator(s).first().click(),y=()=>p.locator('article').evaluate(a=>a.scrollTop);
 const photo=async name=>{await p.waitForTimeout(160);await p.screenshot({path:'/tmp/'+name+'.png'})};
 await p.goto(base);await wait('#r1');await p.fill('#search','agree');await click('#r1 button');await wait('.example');
 await wait('#family');
 assert.equal(await p.textContent('#examples h2'),'例文 13');
 assert.equal(await p.locator('.contrast b').count(),0);
 assert(await p.evaluate(()=>new Set([...document.querySelectorAll('#examples>h2,.group>h2')].map(el=>getComputedStyle(el).backgroundColor)).size===1));
 assert.equal(await p.locator('[data-pane],.tabs').count(),0);
 assert.deepEqual(await p.locator('.group h2').evaluateAll(xs=>xs.map(x=>x.firstChild.textContent.trim())),['関連語','類義語','対義語']);
 assert(await p.locator('#family').evaluate(el=>el.offsetTop>=document.querySelector('.example:last-child').offsetTop));
 await click('#jumpIndex');await click('[data-link=family]');await photo('family');
 await click('#jumpIndex');await click('[data-link=synonyms]');await photo('compare');
 assert(await y()>0);
 await p.evaluate(()=>{window.spoken=[];speechSynthesis.speak=u=>spoken.push(u.text)});
 await click('#family .sound');assert.deepEqual(await p.evaluate(()=>spoken),['agreement']);
 const follow=async selector=>{
  const btn=p.locator(selector).first(),head=await btn.innerText();
  await btn.click();await wait('.example');assert.equal(await p.textContent('h1'),head.trim());
 };
 await click('#jumpIndex');await click('[data-link=family]');const position=await y();await follow('[data-to="basic:530"]');assert(p.url().endsWith('basic/530'));
 await wait('.group');
 await follow('.term[data-to]');await click("#return");await wait('.group');
 assert.equal(await p.textContent('h1'),'agreement');
 await click("#return");await wait('.group');assert.equal(await p.textContent('h1'),'agree');assert.equal(await y(),position);
 await click('#next');await wait('.group');assert.equal(await p.textContent('h1'),'oppose');
 await click('#back');assert.equal(await p.inputValue('#search'),'agree');
 if(!process.env.SMOKE){
 for(const route of ['main/44','main/60','main/99','main/100','main/176','main/1017','basic/1','basic/4','basic/5','basic/52','basic/65','basic/278','basic/416','basic/446','basic/533']){
  await p.goto(base+'#/'+route);await wait('.example');await p.waitForSelector('#related[data-ready]',{state:'attached'});
  const n=await p.locator('.relative').count();
  console.log(route,await p.textContent('h1'),n);
  if(!n)assert.equal(await p.innerText('#related'),'');
  assert(await p.locator('article').evaluate(a=>a.scrollWidth<=a.clientWidth));
  if(route==='basic/65'){
   assert.equal(n,23);
   for(const width of [390,768,1280]){
    await p.setViewportSize({width,height:820});await wait('.group');
    assert(await p.locator('article').evaluate(a=>a.scrollWidth<=a.clientWidth));
   }
   await p.setViewportSize({width:360,height:780});
  }
 }
 await p.evaluate(()=>{for(let i=0;i<12;i++)document.querySelector('#next').click()});
 await wait('.group');assert(p.url().endsWith('/545'));
 }
 assert.deepEqual(errors,[]);console.log('Related OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
