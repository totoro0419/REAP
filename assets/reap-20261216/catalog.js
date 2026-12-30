const base=new URL('data/',import.meta.url),version=new URL(import.meta.url).search;
const cache=new Map();
async function fetchData(path){
 const response=await fetch(new URL(path+version,base));
 if(!response.ok)throw Error(path);
 return response.json();
}
export const catalog=()=>Promise.all([fetchData('catalog.json'),fetchData('lessons.json')]);
async function packed(path){
 if(!cache.has(path)){
  if(cache.size>=16)cache.delete(cache.keys().next().value);
  cache.set(path,fetchData(path).catch(err=>{cache.delete(path);throw err}));
 }
 return cache.get(path);
}
async function usages(id,files=[]){
 const refs=new Map();
 await Promise.all(files.map(async file=>{
  const book=file.split('-')[0];
  const [items,rows]=await Promise.all([packed('source/usage/'+book+'.json'),packed('source/usage-links/'+file)]);
  const byId=new Map(items.map(x=>[x.id,x]));
  for(const row of rows){
   for(const link of row.links){
    if(link.wordId!==id)continue;
    if(!refs.has(link.key))refs.set(link.key,[]);
    refs.get(link.key).push({info:byId.get(row.usageId),ranges:link.ranges,forms:link.forms});
   }
  }
 }));
 return refs;
}
async function word(index,id,n){
 const path='source/'+index.findLast(([start])=>start<=n)[1];
 const w=(await packed(path)).words.find(x=>x.id===id);
 if(!w)throw Error(id);
 return w;
}
// These reads share the reader's pack cache, without usage and related-word data.
export const readCore=(index,{book,id,number})=>word(index.core[book],id,number);
export const readExamples=(index,{book,id,number})=>word(index[book],id,number);
export const exampleKey=e=>e.usage?'extra/'+e.usage:'mw/'+[e.entry,e.pos,e.sense,e.definitionIndex??1].join('/');
export const published=w=>[...w.senses,...w.extra].filter(e=>e.en&&e.exampleStatus!=='draft');
export async function lesson(index,{book,id,number:n}){
 const [w,d,links]=await Promise.all([word(index[book],id,n),word(index.core[book],id,n),usages(id,index.usage[id])]);
 if(d.headword!==w.headword||!d.cores.length)throw Error(id);
 const refs=new Map(d?.examples.map(e=>[e.key,e]));
 const examples=published(w).map(e=>{
  const key=exampleKey(e);
  if(d&&!refs.has(key))throw Error(id+' '+key);
  return {...e,...refs.get(key),patterns:links.get(key)||[]};
 });
 return {...w,examples,cores:d?.cores||[],sources:d?.sources||[w.url]};
}
export async function related({book,id,number}){
 const pack=await packed('related/'+book+'-'+Math.floor((number-1)/250)+'.json');
 if(!pack[id])throw Error('related '+id);
 return pack[id];
}

// Share both in-flight requests and parsed lessons with the foreground reader.
const pages=new Map();
function cachedPart(w,key,load){
 let page=pages.get(w.id);
 if(!page){page={};pages.set(w.id,page)}
 return page[key]??=load().catch(error=>{delete page[key];throw error});
}
export const readLesson=(index,w)=>cachedPart(w,'lesson',()=>lesson(index,w));
export const readRelated=w=>cachedPart(w,'related',()=>related(w));
let generation=0,delay;
export function focusPage(index,words,n){
 clearTimeout(delay);
 const ticket=++generation;
 const nearby=n?[0,1,-1,2,-2].map(d=>words[n-1+d]).filter(Boolean):[];
 const keep=new Set(nearby.map(w=>w.id));
 for(const id of pages.keys())if(!keep.has(id))pages.delete(id);
 if(!n)return;
 return function schedule(){
  if(ticket!==generation)return;
  delay=setTimeout(async()=>{
   for(const w of nearby.slice(1)){
    if(ticket!==generation)return;
    await Promise.allSettled([readLesson(index,w),readRelated(w)]);
   }
  },90);
 };
}
