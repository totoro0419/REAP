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
    refs.get(link.key).push({info:byId.get(row.usageId),ranges:link.ranges});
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
export async function lesson(index,{book,id,number:n}){
 const [w,d,links]=await Promise.all([word(index[book],id,n),word(index.core[book],id,n),usages(id,index.usage[id])]);
 if(d.headword!==w.headword||!d.cores.length)throw Error(id);
 const refs=new Map(d?.examples.map(e=>[e.key,e]));
 const examples=[...w.senses,...w.extra].filter(e=>e.en&&e.exampleStatus!=='draft').map(e=>{
  const key=e.usage?'extra/'+e.usage:'mw/'+[e.entry,e.pos,e.sense,e.definitionIndex??1].join('/');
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
