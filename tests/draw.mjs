import assert from 'node:assert/strict';
import {openDraw} from '../app/draw.js';

let seed=103;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const words=Array.from({length:2300},(_,i)=>({id:'main:'+(1+i)}));
const examples=Array.from({length:80},(_,i)=>({key:'sense/'+i,en:'Example '+i}));
const mode='both';
for(const n of [1,2,5,100,2300]){
 const group=words.slice(-n),draw=await openDraw(),seen=new Set();
 let last,prior;
 for(let i=0;i<300;i++){
  const w=draw.pick(group,mode);
  assert(group.includes(w));
  if(n>1)assert.notEqual(w,last);
  const e=draw.example(examples,w,mode);
  if(n===1)assert.notEqual(e,prior);
  draw.grade(w,e,mode,false);
  last=w;prior=e;seen.add(w);
 }
 if(n>=100)assert(seen.size>=95);
 console.log(n,'words, all misses: distinct',seen.size);
}

// IndexedDB request stub for a deterministic shutdown/reopen across draws.
const records=new Map();
globalThis.indexedDB={open(){
 const db={transaction(){return {objectStore(){return {
  getAll(){return request(Array.from(records.values()))},
  put(row){records.set(row.id,row)},delete(id){records.delete(id)}
 }}}}};
 function request(result){
  const req={result};
  queueMicrotask(()=>req.onsuccess());
  return req;
 }
 return request(db);
}};
let draw=await openDraw();
const first=words[0],miss=examples[9];
const before=structuredClone(records);
draw.preview(first,miss,mode,false,()=>assert.notEqual(draw.pick(words,mode),first));
assert.deepEqual(records,before);
const undo=draw.grade(first,miss,mode,false);
assert.equal(records.size,3);
undo();
assert.equal(records.size,1);
assert.equal(records.get('turn').last,0);
draw.grade(first,miss,mode,false);
for(let i=1;i<=5;i++){
 const w=draw.pick(words,mode);
 assert.notEqual(w,first);
 draw.grade(w,examples[0],mode,true);
}
draw=await openDraw();
assert.equal(draw.pick(words,mode),first);
assert.equal(draw.example(examples.toReversed(),first,mode),miss);
const saved=structuredClone(records);
draw.grade(first,miss,mode,true)();
assert.deepEqual(records,saved);
assert.equal(draw.pick(words,mode),first);
assert.equal(draw.example(examples,first,mode),miss);
draw.grade(first,{...miss,en:'Replacement'},mode,true);
assert.equal(records.size,saved.size+1);
draw.grade(first,miss,'word',true);
assert.equal(records.size,saved.size+3);

// Fresh words have equal chances irrespective of example counts.
records.clear();
draw=await openDraw();
const pair=words.slice(0,2);
let rich=0;
for(let i=0;i<5000;i++){
 const word=draw.pick(pair,mode);
 if(word===first)rich++;
 draw.example(word===first?examples:[miss],word,mode);
}
assert(Math.abs(rich-2500)<150);
const group=words.slice(0,100);
for(let i=0;i<4;i++)draw.grade(first,miss,mode,true);
for(let i=1;i<=4;i++)draw.grade(group[i],miss,mode,true);
let learned=0,novel=0;
for(let i=0;i<20000;i++){
 const w=draw.pick(group,mode);
 if(w===first)learned++;
 if(w===group[5])novel++;
}
assert(learned<novel/2&&learned>0);
console.log({rich,learned,novel});
