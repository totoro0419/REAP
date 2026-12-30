// Run after node scripts/build.mjs. Check every displayed group against the reader.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {groupMeanings} from '../dist/assets/reap-20261216/core-view.js';
import {coreNotes} from '../dist/assets/reap-20261216/core-notes.js';
import {catalog,readCore,readExamples,lesson,exampleKey,published} from '../dist/assets/reap-20261216/catalog.js';
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(fileURLToPath(url),'utf8'))});
const [words,{index,stats}]=await catalog();
const hidden=new Set(index.hiddenExamples);
let rows=0,examples=0,cores=0,notes=0;
const touched=new Set();
for(const w of words){
 const data=await readCore(index,w);
 assert.equal(w.headword,data.headword);
 const groups=groupMeanings(data,hidden);
 const source=published(await readExamples(index,w));
 const reader=await lesson(index,w);
 assert.deepEqual(source.map(exampleKey),reader.examples.map(e=>e.key));
 const actual=[];
 const byKey=new Map(reader.examples.map(e=>[e.key,e]));
 assert.equal(byKey.size,source.length);
 assert.deepEqual(groups.map(g=>g.image),reader.cores.map(c=>c.image));
 for(const [i,g] of groups.entries()){
  const distinct=new Set();
  for(const r of g.rows){
   assert(r.text.trim()&&r.gloss.trim()&&r.keys.length);
   distinct.add(JSON.stringify([r.text,r.gloss]));
   for(const key of r.keys){
    const e=byKey.get(key);
    assert(e?.en&&e.ja,w.id+'/'+key);
    assert.equal(reader.cores[i].id,e.core);
    assert.equal(r.gloss,e.gloss);
    const note=coreNotes[w.id]?.[key];
    assert.equal(r.text,note||e.interpretation);
    if(note){notes++;touched.add(w.id)}
    actual.push(key);
   }
  }
  assert.equal(distinct.size,g.rows.length);
  rows+=g.rows.length;
 }
 assert.deepEqual(actual.sort(),[...byKey.keys()].sort(),w.id);
 examples+=actual.length;
 cores+=groups.length;
}
assert.equal(notes,Object.values(coreNotes).flatMap(Object.keys).length);
assert.equal(cores,stats.cores);
assert.equal(examples,stats.examples);
assert.equal(words.length,stats.words);
console.log({words:words.length,cores,rows,examples,excluded:hidden.size,notes,editedWords:touched.size});
