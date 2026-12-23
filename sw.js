const root=self.registration.scope;
const prefix='reap-reader:'+root;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function serve(request,url){
 if(request.mode==='navigate'){
  const copy=await caches.match(root,{cacheName:prefix+'home'}).catch(()=>null);
  if(!copy)return fetch(request);
  // A new worker carries the deployed version. Never block a current install on HTTP.
  try{
   if((await copy.clone().text()).includes('main.js?v=a8ce54a8c291'))return copy;
  }catch{return fetch(request)}
  try{
   const response=await fetch(request,{cache:'no-cache',signal:AbortSignal.timeout(1800)});
   if(response.ok&&(await response.clone().text()).includes('main.js?v=a8ce54a8c291'))return response;
  }catch{}
  return copy;
 }
 const name=prefix+url.searchParams.get('v');
 return await caches.match(request,{cacheName:name})||fetch(request);
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||!url.href.startsWith(root))return;
 const path=url.href.slice(root.length).split('?')[0];
 if(req.mode==='navigate'?['','index.html'].includes(path):
   (path.startsWith('assets/reap-20261216/')||path.startsWith('icons/')||path==='manifest.webmanifest')&&/^[a-f0-9]{12}$/.test(url.searchParams.get('v')))
  event.respondWith(serve(req,url));
});
