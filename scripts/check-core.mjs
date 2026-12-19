import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const words=read('data/wordlist.txt').trim().split(/\r?\n/);
const src=new Map(),seen=new Set();
const end=Number(process.argv[2]??100);
assert(Number.isInteger(end)&&end>=1&&end<=100);
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
for(const f of readdirSync('data/examples/main').filter(f=>/^\d+\.json$/.test(f)&&parseInt(f)<=end)){
 for(const w of json('data/examples/main/'+f).words){
  assert(!src.has(w.id)); src.set(w.id,w);
 }
}
function refs(w){
 return [...w.senses,...w.extra].filter(x=>x.en).map(x=>({
  key:x.usage?'extra/'+x.usage:'mw/'+[x.entry,x.pos,x.sense,x.definitionIndex??1].join('/'),
  fingerprint:digest([x.en,x.ja,x.exampleStatus??null])
 }));
}
let total=0,held=0,extra=0,notes=0,coreCount=0;
const allTexts=new Set();
function required(...args){for(const x of args) assert(typeof x==='string'&&x.trim()===x&&x.length>0,String(x))}
for(const f of readdirSync('data/core/main').filter(f=>/^\d+\.json$/.test(f)&&parseInt(f)<=end)){
 const pack=json('data/core/main/'+f);
 assert.equal(pack.schemaVersion,1);
 for(const d of pack.words){
  const w=src.get(d.id);
  assert(w&&w.number<=end&&!seen.has(d.id),d.id);seen.add(d.id);
  assert.equal(d.id,'main:'+w.number);assert.equal(w.book,'main');
  assert.equal(d.headword,w.headword);assert.equal(d.headword,words[w.number-1]);
  assert(Array.isArray(d.sources)&&d.sources.includes(w.url)&&d.sources.length>=2);
  assert.equal(new Set(d.sources).size,d.sources.length);
  for(const url of d.sources){required(url);const u=new URL(url);assert(u.protocol==='https:'&&u.pathname.length>1)}
  assert(Array.isArray(d.cores)&&d.cores.length&&Array.isArray(d.examples));
  const ids=new Set(),used=new Set(),texts=new Set();
  for(const c of d.cores){
   coreCount++;required(c.id,c.image,c.origin.meaning,c.bridge);
   assert(!ids.has(c.id));ids.add(c.id);
   assert(Array.isArray(c.origin.parts)&&c.origin.parts.length);
   for(const p of c.origin.parts)required(p.form,p.meaning);
  }
  const entries=refs(w);
  assert(entries.length);const expected=new Map(entries.map(x=>[x.key,x.fingerprint]));
  assert.equal(expected.size,entries.length,d.id);
  let draft=false;
  for(const e of d.examples){
   assert.equal(expected.get(e.key),e.fingerprint,d.id+' '+e.key);
   assert(expected.delete(e.key));total++;if(e.key.startsWith('extra/'))extra++;
   if(e.note!==undefined){required(e.note);notes++}
   if(e.status==='pending'){
    required(e.reason);assert(e.core===null&&e.gloss===null&&e.interpretation===null);held++;draft=true;continue;
   }
   assert.equal(e.status,'verified');assert(ids.has(e.core));used.add(e.core);
   required(e.interpretation,e.gloss);assert.notEqual(e.interpretation,e.gloss);
   assert(!texts.has(e.interpretation),d.id);texts.add(e.interpretation);
   const normalized=e.interpretation.normalize('NFKC').replace(/[\s。、]/gu,'');
   assert(!allTexts.has(normalized),d.id+' '+normalized);allTexts.add(normalized);
   if(w.status==='draft'&&w.senses.some(x=>x.exampleStatus==='draft'&&digest([x.en,x.ja,x.exampleStatus])===e.fingerprint))required(e.review);
  }
  assert.equal(expected.size,0,d.id);assert.deepEqual(ids,used);assert.equal(d.status,draft?'draft':'verified');
 }
}
for(let i=1;i<=end;i++)assert(seen.has('main:'+i));
console.log({words:seen.size,total,extra,held,notes,coreCount,interpreted:total-held});
