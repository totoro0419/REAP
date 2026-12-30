// Run after node scripts/build.mjs. Check every displayed group against the reader.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

// Check the exact directory that will be published, not just build output.
// node tests/core-view.mjs [path-to-pages]
const root=pathToFileURL(resolve(process.argv[2]||'dist')+'/');
const base=new URL('assets/reap-20261216/',root);
const read=file=>fs.readFileSync(new URL(file,root),'utf8');
const release=JSON.parse(read('release.json'));
const {build}=release;
assert.match(build,/^[a-f0-9]{12}$/);
assert.equal(JSON.parse(read(new URL('data/lessons.json',base))).build,build,'Lesson index and release differ');
assert(read('index.html').includes('main.js?v='+build));
assert(read('sw.js').includes("build='"+build+"'"));
assert(read(new URL('main.js',base)).includes("pack.build!=='"+build+"'"));
for(const file of ['index.html',...fs.readdirSync(base).filter(f=>f.endsWith('.js')).map(f=>new URL(f,base))]){
 for(const [,id] of read(file).matchAll(/[?]v=([a-f0-9]{12})/g))assert.equal(id,build,String(file));
}
const {groupMeanings}=await import(new URL('core-view.js',base));
const {coreNotes}=await import(new URL('core-notes.js',base));
const {catalog,readCore,readExamples,lesson,exampleKey,published}=await import(new URL('catalog.js',base));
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
console.log({build,words:words.length,cores,rows,examples,excluded:hidden.size,notes,editedWords:touched.size});
