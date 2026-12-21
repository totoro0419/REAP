import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const read=name=>JSON.parse(fs.readFileSync('data/related/'+name+'.json','utf8'));
// Editorial selection for v1 rows without explicit core IDs. Multiple IDs
// follow the order of the glosses. Keys are headword:POS or headword:peer.
const selections={
 bill:'3',pile:'2',stick:'2',last:'2',mass:'2',bore:'4',ray:'2',strain:'3',lower:'2',
 seal:'2',mine:'2',plight:'2',arm:'2',a:'2',well:'3',ring:'2',
 'tip:名':'24','base:形':'2','case:動':'3','line:動':'12','row:名':'1',
 'spell:名':'23','mean:形':'23','mean:名':'3','right:名':'12','right:副':'12',
 'bound:名':'43','bound:動':'34','lean:形':'2','scale:動':'32','wake:名':'13',
 'bore:名':'41','rational:名':'2','stem:動':'13','sound:副':'2','peer:動':'2',
 'refrain:名':'2','tender:動':'2','tender:名':'2','rag:動':'2','riddle:動':'2',
 'hatch:動':'2','staple:形':'2','can:名':'2','can:動':'2','well:動':'1',
 'leave:名':'2','light:形':'12','lie:名':'21','bank:動':'21','page:動':'12',
 'file:動':'21','box:動':'12','post:動':'12','ring:動':'21','rock:名':'21',
 'grave:形':'2','row:line':'2','row:argument':'3','right:left':'2',
 'stable:steady':'2','stable:unstable':'2','rare:well-done':'2','grave:serious':'2',
 'rational:irrational':'12'
};
function resolve(entry,key,explicit){
 const {word,cores}=entry;
 if(cores.length===1)return cores[0].image;
 const ids=explicit?[explicit]:[...selections[word+':'+key]??selections[word]??'1'].map(n=>'c'+n);
 return ids.map(id=>{
  const core=cores.find(c=>c.id===id);
  assert(core,word+' '+id);
  return core.image;
 }).join(' ／ ');
}

export function buildRelated(dir,canonical){
 const counts=JSON.parse(execFileSync('python3',['-B','scripts/check-related.py'],{encoding:'utf8'}));
 const dict=new Map(canonical);
 for(const {id,word,image} of read('external'))dict.set(id,{word,cores:[{image}]});
 const entries=read('entries'),groups=new Map(),packs=new Map();
 let links=0;
 function target(src,id,pos,image,sourceImage){
  const row={word:dict.get(id).word,pos,image,sourceImage};
  if(id!==src&&canonical.has(id)){row.to=id;links++}
  return row;
 }
 for(const {id,headword,forms,derivatives} of entries){
  const src=dict.get(id);
  assert.equal(src.word,headword);
  const family=({to=id,pos,context,gloss,sourceCore})=>{
   const image=context||resolve(dict.get(to),pos,to===id?sourceCore:null);
   const hint=sourceCore&&src.cores.length>1&&to!==id?resolve(src,pos,sourceCore):undefined;
   return {...target(id,to,pos,image,hint),gloss};
  };
  const group={forms:forms.map(family),derivatives:derivatives.map(family),synonyms:[],antonyms:[]};
  groups.set(id,group);
  const [book,n]=id.split(':'),file=book+'-'+Math.floor((n-1)/250);
  if(!packs.has(file))packs.set(file,{});
  packs.get(file)[id]=group;
 }
 for(const kind of ['synonyms','antonyms']){
  for(const {a,b,show,pos,reversePos,coreIds={},sense={},contrast,scope} of read(kind)){
   assert(kind==='synonyms'?contrast:scope);
   const image=(id,peer)=>sense[id]||resolve(dict.get(id),dict.get(peer).word,coreIds[id]);
   for(const src of show){
    const dest=src===a?b:a;
    const hint=dict.get(src).cores.length>1?image(src,dest):undefined;
    const row=target(src,dest,src===a?pos:reversePos||pos,image(dest,src),hint);
    if(kind==='synonyms')row.contrast=contrast;
    groups.get(src)[kind].push(row);
   }
  }
 }
 assert.equal(groups.size,canonical.size);
 assert.equal(links,counts.existingReferences);
 for(const key of ['forms','derivatives','synonyms','antonyms']){
  assert.equal([...groups.values()].reduce((n,g)=>n+g[key].length,0),counts[key+'Shown']??counts[key]);
 }
 fs.mkdirSync(dir,{recursive:true});
 for(const [name,pack] of packs)fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify(pack));
 return counts;
}
