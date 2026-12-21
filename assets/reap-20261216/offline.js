const root=new URL('./',document.baseURI).href,build='b3a49d8420a4';
const prefix='reap-reader:'+root,version=prefix+build,home=prefix+'home';
const base='assets/reap-20261216/';
export function resources(index,books){
 const paths=new Set(['manifest.webmanifest',...['icon-32','icon-180','icon-192','icon-512','maskable'].map(f=>'icons/'+f+'.png'),...['quiz.js','mask.js','eligible.js','draw.js','main.js','offline.js','related.js','catalog.js','styles.css','data/catalog.json','data/lessons.json'].map(f=>base+f)]);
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
 button.onclick=()=>download(urls);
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
async function download(urls){
 if(running)return;
 running=true;message='準備中…';paint();
 try{
  await navigator.serviceWorker.register(root+'sw.js',{scope:root,updateViaCache:'none'});
  await navigator.serviceWorker.ready;
  const shell=await fetch(root,{cache:'no-store'});
  if(!shell.ok||!(await shell.clone().text()).includes('main.js?v='+build))throw Error('version');
  const cache=await caches.open(version);
  const present=new Set((await cache.keys()).map(k=>k.url));
  const pending=urls.filter(u=>!present.has(u));
  let done=urls.length-pending.length,error;
  async function worker(){
   while(pending.length&&!error){
    const url=pending.shift();
    try{
     const r=await fetch(url,{cache:'no-cache'});
     if(!r.ok||r.headers.get('Content-Type')?.includes('text/html'))throw Error('resource');
     if(url.includes('.json?')){
      const data=await r.clone().json();
      if(url.includes('/lessons.json?')&&data.build!==build)throw Error('version');
     }
     await cache.put(url,r);
     progress=Math.floor(++done*100/urls.length);
     message='保存中 '+progress+'%　'+done+' / '+urls.length;
     paint();
    }catch(e){error=e}
   }
  }
  await Promise.all(Array.from({length:6},worker));
  if(error)throw error;
  const keys=new Set((await cache.keys()).map(k=>k.url));
  if(!urls.every(u=>keys.has(u)))throw Error('incomplete');
  await (await caches.open(home)).put(root,shell);
  saved=true;message='保存完了。オフラインで使えます。';
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==home&&key!==version)await caches.delete(key);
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
   await download(urls);
   toast(message);
  }catch{toast('設定から教材の保存を再試行してください。')}
 }
 function auto(){
  window.addEventListener('online',sync);
  sync();
 }
 window.addEventListener('appinstalled',()=>{installEvent=null;auto()});
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)auto();
}
