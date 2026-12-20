const base=new URL('data/',import.meta.url),version=new URL(import.meta.url).search;
const cache=new Map();
async function fetchData(path){
 const response=await fetch(new URL(path+version,base));
 if(!response.ok)throw Error(path);
 return response.json();
}
export const catalog=()=>Promise.all([fetchData('catalog.json'),fetchData('lessons.json')]);
async function word(index,id,n){
 const path='source/'+index.findLast(([start])=>start<=n)[1];
 if(!cache.has(path)){
  if(cache.size>=16)cache.delete(cache.keys().next().value);
  cache.set(path,fetchData(path).catch(err=>{cache.delete(path);throw err}));
 }
 const w=(await cache.get(path)).words.find(x=>x.id===id);
 if(!w)throw Error(id);
 return w;
}
export async function lesson(index,{book,id,number:n}){
 const [w,d]=await Promise.all([word(index[book],id,n),word(index.core[book],id,n)]);
 if(d.headword!==w.headword||!d.cores.length)throw Error(id);
 const refs=new Map(d?.examples.map(e=>[e.key,e]));
 const examples=[...w.senses,...w.extra].filter(e=>e.en&&e.exampleStatus!=='draft').map(e=>{
  const key=e.usage?'extra/'+e.usage:'mw/'+[e.entry,e.pos,e.sense,e.definitionIndex??1].join('/');
  if(d&&!refs.has(key))throw Error(id+' '+key);
  return {...e,...refs.get(key)};
 });
 return {...w,examples,cores:d?.cores||[],sources:d?.sources||[w.url]};
}
