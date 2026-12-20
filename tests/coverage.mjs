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
