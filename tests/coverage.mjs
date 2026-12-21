import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {catalog,lesson} from '../dist/assets/reap-20261216/catalog.js';
globalThis.fetch=async url=>new Response(await readFile(url));
const [entries,pack]=await catalog();
let links=0,linked=0;
const count={words:0,examples:0,drafts:0,cores:0,interpreted:0};
for(const e of entries){
 const data=await lesson(pack.index,e);
 assert.equal(e.id,data.id);
 assert.equal(e.headword,data.headword);
 assert(data.examples.length);
 assert(data.cores.length,e.id);
 for(const url of data.sources)decodeURI(url);
 count.words++;
 count.cores+=data.cores.length;
 for(const x of data.examples){
  if(x.patterns.length)linked++;
  for(const p of x.patterns){assert(p.info?.pattern&&p.info.meaning&&p.info.explanation);links++}
  assert(x.en&&x.ja);count.examples++;
  if(x.usage==="agree to disagree")assert.deepEqual(x.patterns.map(p=>p.info.pattern),["agree to disagree"]);
  assert.notEqual(x.exampleStatus,'draft');
  assert(x.gloss);
  if(x.gloss){assert(x.interpretation&&data.cores.some(c=>c.id===x.core));count.interpreted++}
 }
}
assert.deepEqual(count,pack.stats);
console.log(count);
const expected=JSON.parse(await readFile('data/usage-links/summary.json'));assert.equal(links,expected.links);assert.equal(linked,expected.examples);console.log({links,linked});

// Check the actual reader output, including occurrence selection and competing patterns.
for (const [id,usage,marked,meaning] of [
 ['basic:42','get going',['get going'],'出発'],
 ['basic:400','up in the air',['up in the air'],'未定'],
 ['basic:258','fall into place',['fell into place'],'つじつま'],
 ['basic:417','pick up the pace',['pick up the pace'],'速度'],
 ['basic:56','take off 急成長',['took off'],'急成長'],
 ['basic:144','might as well ... as',['might as well talk','as try'],'同じ'],
 ['main:629','lean on someone to do',['leaned on us to work'],'圧力'],
 ['basic:76','find A doing',['found','asleep','sleeping'],'状態に気づく']
]){
 const data=await lesson(pack.index,entries.find(e=>e.id===id));
 const x=data.examples.find(e=>e.usage===usage);
 assert.equal(x.patterns.length,1,usage);
 const [{info,ranges}]=x.patterns;
 assert.deepEqual(ranges.map(([a,b])=>x.en.slice(a,b)),marked,usage);
 assert(info.meaning.includes(meaning),usage);
 if(usage==='find A doing')assert.match(info.explanation,/doing.*進行中/);
}
const matter=await lesson(pack.index,entries.find(e=>e.id==='main:243'));
assert.equal(matter.examples.find(e=>e.usage==='no matter what').gloss,'何が〜しても');

const {related}=await import('../dist/assets/reap-20261216/catalog.js');
const counts={forms:0,derivatives:0,synonyms:0,antonyms:0};
const names=new Map(entries.map(e=>[e.id,e.headword]));
let empty=0,refs=0;
for(const e of entries){
 const groups=await related(e);
 if(!Object.values(groups).flat().length)empty++;
 for(const [key,rows] of Object.entries(groups)){
  counts[key]+=rows.length;
  for(const row of rows){
   assert(row.word&&row.image&&row.pos,e.id);
   if(row.to){assert.notEqual(row.to,e.id);assert.equal(names.get(row.to),row.word);refs++}
   assert.equal(!!row.gloss,['forms','derivatives'].includes(key));
   assert.equal(!!row.contrast,key==='synonyms');
   assert(!('scope' in row));
  }
 }
}
const {counts:source}=JSON.parse(await readFile('data/related/status.json'));
for(const [key,n] of Object.entries(counts))assert.equal(n,source[key+'Shown']??source[key]);
assert.equal(refs,source.existingReferences);
console.log({counts,empty,refs});
