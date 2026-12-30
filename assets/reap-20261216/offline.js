const root=new URL('./',document.baseURI).href,build='823ef96db58e';
const prefix='reap-reader:'+root,version=prefix+build,home=prefix+'home';
const base='assets/reap-20261216/';
export function resources(index,books){
 const paths=new Set(['manifest.webmanifest',...['icon-32','icon-180','icon-192','icon-512','maskable'].map(f=>'icons/'+f+'.png'),...['word-quiz.js','rounds.js','word-glosses.js','quiz.js','mask.js','eligible.js','draw.js','main.js','offline.js','related.js','catalog.js','core-view.js','core-notes.js','core-view.css','styles.css','playback.js','playback.css','play-settings.js','play-settings.css','speech.js','data/catalog.json','data/lessons.json'].map(f=>base+f)]);
 const data=f=>paths.add(base+'data/'+f);
 for(const book of ['main','basic']){
  for(const [,file] of [...index[book],...index.core[book]])data('source/'+file);
  data('source/usage/'+book+'.json');
  for(let i=0;i<Math.ceil(books[book].length/250);i++)data('related/'+book+'-'+i+'.json');
 }
 for(const f of Object.values(index.usage).flat())data('source/usage-links/'+f);
 return Array.from(paths,f=>root+f+'?v='+build);
}
let running=false,progress=0,message='',saved=false;
function paint(){
 const el=document.querySelector('#offline');
 if(!el)return;
 el.hidden=saved;
 if(saved)return;
 el.querySelector('p[role]').textContent=message;
 const meter=el.querySelector('progress');
 meter.hidden=!running;meter.value=progress;
 const button=el.querySelector('button');
 button.disabled=running||saved;
 button.textContent=running?'保存中…':progress?'続きからダウンロード':'教材をダウンロード';
}
export async function settings(dialog,index,books){
 dialog.querySelector('strong').textContent='設定';
 dialog.querySelector('#sheet').innerHTML='<div id="offline" hidden><h3>オフライン教材</h3><p>Standard・Basic 全3,016語の例文、語源、語法、関連語をこの端末に保存します。約30 MB。読み上げは端末の音声環境によります。</p><progress max="100" hidden></progress><p role="status"></p><button></button></div>';
 if(installEvent){
  const install=document.createElement('button');
  install.textContent='アプリをインストール';
  install.onclick=async()=>{const e=installEvent;installEvent=null;install.remove();await e?.prompt()};
  dialog.querySelector('#sheet').prepend(install);
 }
 dialog.showModal();
 const button=dialog.querySelector('#offline button');
 button.disabled=true;
 if(running)paint();
 if(!index||!navigator.serviceWorker||!window.caches){
  message='この環境では保存できません。HTTPSで開いてください。';paint();button.disabled=true;return;
 }
 const urls=resources(index,books);
 button.onclick=()=>{
  try{localStorage.setItem('reap-resume','1')}catch{}
  return download(urls,index);
 };
 if(running)return;
 try{
  const shell=await caches.match(root,{cacheName:home});
  const keys=await (await caches.open(version)).keys();
  const present=new Set(keys.map(k=>k.url));
  const count=urls.filter(u=>present.has(u)).length;
  progress=Math.floor(count*100/urls.length);
  saved=count===urls.length&&!!shell&&(await shell.text()).includes('main.js?v='+build);
  message=saved?'最新版を保存済みです。':count?'保存済み '+progress+'%':shell?'更新版をダウンロードできます。':'保存中はページを開いたままにしてください。';
  if(!running)paint();
 }catch{message='端末の保存領域を利用できません。';paint()}
}
async function retry(job){
 for(let i=0;;i++){
  try{return await job()}
  catch(e){
   if(i>=2||e.name==='QuotaExceededError'||!navigator.onLine)throw e;
   await new Promise(resolve=>setTimeout(resolve,500*3**i));
  }
 }
}
async function digest(text){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
async function unpack(hash,urls,old){
 if(old){
  try{
   const rows=await Promise.all(urls.map(async u=>(await caches.match(u.replace(build,old),{cacheName:prefix+old})).text()));
   if(await digest(JSON.stringify(rows))===hash)return rows;
  }catch{}
 }
 return retry(async()=>{
  const r=await fetch(root+base+'packs/'+hash+'.bin',{signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error('pack');
  const text=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();
  if(await digest(text)!==hash)throw Error('digest');
  return JSON.parse(text);
 });
}
async function download(urls,index){
 if(running)return;
 running=true;message='準備中…';paint();
 try{
  await navigator.serviceWorker.register(root+'sw.js',{scope:root,updateViaCache:'none'});
  await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('worker')),30000))]);
  const cache=await caches.open(version);
  const shell=await caches.match(root,{cacheName:version});
  if(!shell||!(await shell.clone().text()).includes('main.js?v='+build))throw Error('version');
  const previous=await caches.match(root,{cacheName:home});
  const old=previous&&(await previous.text()).match(/main\.js\?v=([a-f0-9]{12})/)?.[1];
  const present=new Set((await cache.keys()).map(k=>k.url));
  let done=urls.filter(u=>present.has(u)).length,error;
  const jobs=[];
  async function put(url,r){
   await cache.put(url,r);
   progress=Math.floor(++done*100/urls.length);
   message='保存中 '+progress+'%　'+done+' / '+urls.length;
   if(done%10===0||done===urls.length)paint();
  }
  const grouped=new Set();
  if(typeof DecompressionStream==='function'){
   for(const [hash,files] of index.packs){
    const keys=files.map(f=>root+base+'data/'+f+'?v='+build);
    keys.forEach(k=>grouped.add(k));
    if(keys.every(k=>present.has(k)))continue;
    jobs.push(async()=>{
     const rows=await unpack(hash,keys,old!==build&&old);
     for(let i=0;i<keys.length;i++)if(!present.has(keys[i]))
      await put(keys[i],new Response(rows[i],{headers:{'Content-Type':'application/json'}}));
    });
   }
  }
  for(const u of urls)if(!grouped.has(u)&&!present.has(u))jobs.push(()=>retry(async()=>{
   const r=await fetch(u,{cache:'no-cache',signal:AbortSignal.timeout(30000)});
   if(!r.ok||r.headers.get('Content-Type')?.includes('text/html'))throw Error('resource');
   if(u.includes('.json?'))await r.clone().json();
   await put(u,r);
  }));
  async function worker(){
   while(jobs.length){
    try{await jobs.shift()()}catch(e){error=e;if(!navigator.onLine||e.name==='QuotaExceededError')break}
   }
  }
  await Promise.all(Array.from({length:4},worker));
  if(error)throw error;
  const keys=new Set((await cache.keys()).map(k=>k.url));
  if(!urls.every(u=>keys.has(u)))throw Error('incomplete');
  const latest=await caches.match(root,{cacheName:home});
  const active=latest&&(await latest.text()).match(/main\.js\?v=([a-f0-9]{12})/)?.[1];
  if(active&&active!==old&&active!==build)throw Error('version');
  await (await caches.open(home)).put(root,shell);
  saved=true;message='保存完了。オフラインで使えます。';
  try{localStorage.removeItem('reap-resume')}catch{}
  if(old&&old!==build)await caches.delete(prefix+old).catch(()=>{});
 }catch(e){
  message=e.name==='QuotaExceededError'?'端末の空き容量が不足しています。':e.message==='version'?'更新を確認して再読み込みしてください。':'保存できませんでした。接続を確認して再試行してください。';
 }finally{running=false;paint()}
}

let installEvent;
if(typeof window.addEventListener==='function'){
 window.addEventListener('beforeinstallprompt',e=>{installEvent=e});
}
export function startPWA(index,books,toast){
 if(!navigator.serviceWorker||!window.caches)return;
 navigator.serviceWorker.register(root+'sw.js',{scope:root,updateViaCache:'none'}).catch(()=>{});
 const urls=resources(index,books);
 async function sync(){
  if(running||saved||!navigator.onLine)return;
  try{
   const shell=await caches.match(root,{cacheName:home});
   if(shell&&(await shell.text()).includes('main.js?v='+build)){
    const keys=new Set((await (await caches.open(version)).keys()).map(k=>k.url));
    if(urls.every(u=>keys.has(u)))return;
   }
   if(running)return;
   toast('オフライン教材を保存します。完了まで開いたままにしてください。');
   await download(urls,index);
   toast(message);
  }catch{toast('設定から教材の保存を再試行してください。')}
 }
 function auto(){
  window.addEventListener('online',sync);
  sync();
 }
 window.addEventListener('appinstalled',()=>{installEvent=null;auto()});
 let resume=false;
 try{resume=!!localStorage.getItem('reap-resume')}catch{}
 if(resume||matchMedia('(display-mode: standalone)').matches||navigator.standalone)auto();
 else caches.match(root,{cacheName:home}).then(r=>{if(r)auto();else window.addEventListener('online',()=>{
  try{if(localStorage.getItem('reap-resume'))sync()}catch{}
 })}).catch(()=>{});
}
