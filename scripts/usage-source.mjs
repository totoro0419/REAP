import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const read = path => JSON.parse(readFileSync(path,'utf8'));
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const books = ['main','basic'];
export const patterns = new Map(), owners = new Map(), examples = new Map();
export const source = {total:0,drafts:0,indexed:0};
const ids = new Map();
for (const b of books) {
  for (const u of read('data/usage/'+b+'.json')) {
    assert(!patterns.has(u.id));
    patterns.set(u.id,u);
  }
  for (const w of read('data/usage/'+b+'-index.json')) {
    ids.set(w.id,w);
    for (const id of w.usageIds ?? []) {
      if (!owners.has(id)) owners.set(id,new Set());
      owners.get(id).add(w.id);
    }
  }
}
for (const [id,u] of patterns)
  assert.deepEqual(owners.get(id),new Set([u,...u.also??[]].map(w=>w.wordId)),id);
assert.equal(owners.size,patterns.size);
const seen = new Set();
for (const b of books) {
  const dir = (process.env.REAP_EXAMPLES ?? 'data/examples')+'/'+b;
  for (const file of readdirSync(dir).filter(f=>/^\d+\.json$/.test(f)).sort()) {
    for (const w of read(dir+'/'+file).words) {
      assert(!seen.has(w.id) && ids.get(w.id)?.headword===w.headword,w.id);
      seen.add(w.id);
      const selected = ids.get(w.id).usageIds?.length;
      const byKey = new Map();
      for (const x of [...w.senses,...w.extra]) {
        if (!x.en) continue;
        if (x.exampleStatus==='draft') {source.drafts++;continue}
        source.total++;
        if (!selected) continue;
        const key=x.usage?'extra/'+x.usage:'mw/'+[x.entry,x.pos,x.sense,x.definitionIndex??1].join('/');
        assert(!byKey.has(key),w.id+' '+key);
        byKey.set(key,{en:x.en,fingerprint:digest([x.en,x.ja,x.exampleStatus??null])});
        source.indexed++;
      }
      if (selected) examples.set(w.id,byKey);
    }
  }
}
assert.equal(seen.size,ids.size);
