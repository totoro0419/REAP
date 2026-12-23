// Run after build. Simulate Cache Storage and an interrupted connection.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root='https://example.test/REAP/',base='dist/assets/reap-20261216/';
const read=f=>fs.readFileSync(f,'utf8');
const version=JSON.parse(read('dist/release.json')).build;
const store=new Map(),listeners={},ui={};
function element(key){return ui[key]??={querySelector:element,showModal(){}}}
globalThis.window=globalThis;
globalThis.document={baseURI:root,querySelector:element};
globalThis.caches={
 async open(name){
  if(!store.has(name))store.set(name,new Map());
  const files=store.get(name);
  return {keys:async()=>Array.from(files.keys(),url=>({url})),put:async(url,r)=>files.set(url,r)};
 },
 async match(key,{cacheName}){return store.get(cacheName)?.get(key.url||key)?.clone()},
 async keys(){return [...store.keys()]},async delete(name){store.delete(name)}
};
Object.defineProperty(navigator,'serviceWorker',{value:{async register(){},ready:Promise.resolve()}});
const self={registration:{scope:root},addEventListener:(k,f)=>listeners[k]=f};
let requests=0;
vm.runInNewContext(read('dist/sw.js'),{self,URL,caches,AbortSignal,fetch:(url)=>{requests++;return globalThis.fetch(url)}});
const mod=await import('data:text/javascript;base64,'+Buffer.from(read(base+'offline.js')).toString('base64'));
const {index}=JSON.parse(read(base+'data/lessons.json'));
const books={main:[],basic:[]};
for(const w of JSON.parse(read(base+'data/catalog.json')))books[w.book].push(w);
const urls=mod.resources(index,books);
let calls=0,fail=true,bytes=0;
globalThis.fetch=async url=>{
 if(fail&&url.includes(index.packs[0][0]))throw Error('disconnect');
 const data=fs.readFileSync('dist/'+(new URL(url).pathname.slice(6)||'index.html'));
 bytes+=Buffer.byteLength(data);
 return new Response(data);
};
let install;
self.skipWaiting=async()=>{};
listeners.install({waitUntil:r=>install=r});
await install;
requests=0;
await mod.settings(element('dialog'),index,books);
await ui['#offline button'].onclick();
assert(!store.has('reap-reader:'+root+'home'));
const partial=store.get('reap-reader:'+root+version).size;
assert(partial>0&&partial<urls.length);
assert((await (await offline(root+'#/main/1','navigate')).text()).includes('main.js?v='+version));
assert.equal(requests,0);
fail=false;
await ui['#offline button'].onclick();
assert.equal(ui['#offline'].hidden,true);
async function offline(url,mode){
 let response;
 listeners.fetch({request:{url,method:'GET',mode},respondWith:r=>response=r});
 return await response;
}
assert((await (await offline(root+'?launch=1','navigate')).text()).includes('main.js?v='+version));
assert.equal(requests,0);
for(const url of urls)assert((await offline(url,'cors'))?.ok,url);
console.log({version,files:urls.length,partial,bytes});
// Exercise the reader's own URL construction against the disconnected worker.
globalThis.fetch=async url=>offline(root+'assets/reap-20261216/'+url.href.split('/reap-20261216/').pop(),'cors');
const reader=await import('../'+base+'catalog.js?v='+version);
const [words,pack]=await reader.catalog();
for(const w of words){
 const lesson=await reader.lesson(pack.index,w);
 assert.equal(lesson.headword,w.headword);
 assert(await reader.related(w));
}
console.log('Offline lessons:',words.length);
