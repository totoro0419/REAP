import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const load=n=>JSON.parse(read('data/usage/'+n+'.json'));
const books={main:2300,basic:716};
const words=new Map(), entries=new Map(), texts=new Set(), forms=new Set();
const pos=new Set('v n adj adv prep conj aux pron det num'.split(' '));
const valid=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&!/[\r\n\t�]|TODO|未執筆|ダミー/.test(s);
const unique=(set,k)=>{assert(!set.has(k),'duplicate '+k);set.add(k)};
for(const [b,count] of Object.entries(books)){
 const list=read('data/'+(b==='main'?'':'basic_')+'wordlist.txt').trimEnd().split(/\r?\n/);
 assert.equal(list.length,count);
 list.forEach((line,i)=>{
  const id=b+':'+(i+1),w=b==='main'?line:line.split('\t')[1];
  if(b==='basic')assert.equal(line,(i+1)+'\t'+w,id);
  assert(valid(w),id);
  words.set(id,{headword:w,ids:new Set()});
 });
}
let shared=0,refs=0,chars=0;
for(const b of Object.keys(books)){
 for(const r of load(b)){
  const {id,wordId,pattern,meaning,explanation}=r;
  assert(wordId.startsWith(b+':')&&id.startsWith('u:'+wordId+':')&&/^u:(main|basic):[1-9]\d*:[1-9]\d*$/.test(id),id);
  assert(!entries.has(id),id); entries.set(id,r);
  assert.equal(r.status,'verified',id);
  assert([pattern,meaning,explanation].every(valid),id);
  assert(!pattern.includes('|')&&!/\/\s*$|^\//.test(pattern),id);
  assert(explanation!==meaning&&explanation!==pattern&&/[ぁ-んァ-ン一-龠]/.test(explanation),id);
  const norm=s=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
  unique(texts,norm(explanation));unique(forms,pattern.split(' / ').map(norm).sort().join('|'));
  chars+=Array.from(explanation).length;
  if('also' in r){assert(Array.isArray(r.also)&&r.also.length,id);shared++}
  for(const a of [r,...(r.also??[])]){
   const w=words.get(a.wordId);
   assert(w&&w.headword===a.headword&&pos.has(a.pos),id+' '+a.wordId);
   unique(w.ids,id); refs++;
  }
 }
}
let included=0;
for(const [b,count] of Object.entries(books)){
 const index=load(b+'-index');assert.equal(index.length,count);
 let hit=0;
 index.forEach((a,i)=>{
  const id=b+':'+(i+1),w=words.get(id);
  assert.equal(a.id,id);assert.equal(a.headword,w.headword,id);
  assert.equal(a.selection,w.ids.size?'included':'none',id);
  if(!w.ids.size){assert(!('usageIds' in a),id);return}
  hit++;
  assert(Array.isArray(a.usageIds)&&a.usageIds.length===w.ids.size,id);
  assert.deepEqual(new Set(a.usageIds),w.ids,id);
 });
 included+=hit;
 console.log({book:b,reviewed:count,included:hit,none:count-hit,primary:load(b).length});
}
console.log({reviewed:words.size,included,none:words.size-included,patterns:entries.size,shared,refs,meanLength:+(chars/entries.size).toFixed(1)});
