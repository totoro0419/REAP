import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {catalog,lesson} from '../dist/assets/reap-20261216/catalog.js';
globalThis.fetch=async url=>new Response(await readFile(url));
const [entries,pack]=await catalog();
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
  assert(x.en&&x.ja);count.examples++;
  if(x.exampleStatus==='draft')count.drafts++;
  if(!x.gloss)assert(x.status==='pending'&&x.reason&&x.exampleStatus==='draft');
  if(x.gloss){assert(x.interpretation&&data.cores.some(c=>c.id===x.core));count.interpreted++}
 }
}
assert.deepEqual(count,pack.stats);
console.log(count);
