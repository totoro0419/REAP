const root=self.registration.scope;
const prefix='reap-reader:'+root,build='c75d752818aa',version=prefix+build;
async function install(){
 const cache=await caches.open(version);
 const base='assets/reap-20261216/';
 const files=['main.js','catalog.js','core-view.js','core-notes.js','core-view.css','related.js','word-quiz.js','rounds.js','word-glosses.js','quiz.js','draw.js','eligible.js','mask.js','offline.js','styles.css','playback.js','playback.css','play-settings.js','play-settings.css','speech.js','data/catalog.json','data/lessons.json'];
 // Commit the entry point only after all required imports and indexes are usable.
 const page=await fetch(root,{cache:'no-store'});
 if(!page.ok||!(await page.clone().text()).includes('main.js?v='+build))throw Error('stale page');
 await Promise.all(files.map(async file=>{
  const url=root+base+file+'?v='+build;
  const r=await fetch(url,{cache:'reload'});
  if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error(file);
  if(file.endsWith('.json')){
   const data=await r.clone().json();
   if(file==='data/lessons.json'&&data.build!==build)throw Error('stale index');
  }
  await cache.put(url,r);
 }));
 await cache.put(root,page);
 await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function serve(request,url){
 if(request.mode==='navigate'){
  const current=await caches.match(root,{cacheName:version}).catch(()=>null);
  const complete=await caches.match(root,{cacheName:prefix+'home'}).catch(()=>null);
  if(!complete)return current||fetch(request);
  if(!current||(await complete.clone().text()).includes('main.js?v='+build))return complete;
  // Keep the last complete reader available during an interrupted upgrade.
  if(!self.navigator.onLine)return complete;
  try{
   const check=await fetch(root+'release.json',{cache:'no-store',signal:AbortSignal.timeout(1800)});
   if(check.ok&&(await check.json()).build===build)return current;
  }catch{}
  return complete;
 }
 const name=prefix+url.searchParams.get('v');
 return await caches.match(request,{cacheName:name})||fetch(request);
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||!url.href.startsWith(root))return;
 const path=url.pathname.slice(new URL(root).pathname.length);
 if(req.mode==='navigate'?['','index.html'].includes(path):
   (path.startsWith('assets/reap-20261216/')||path.startsWith('icons/')||path==='manifest.webmanifest')&&/^[a-f0-9]{12}$/.test(url.searchParams.get('v')))
  event.respondWith(serve(req,url));
});
