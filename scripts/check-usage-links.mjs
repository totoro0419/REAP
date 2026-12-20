import './check-usage.mjs';
import {read,patterns,owners,examples,source,digest} from './usage-source.mjs';
import {readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='data/usage-links/';
const rows=readdirSync(dir).sort().filter(f=>/^(main|basic)-\d+\.json$/.test(f)).flatMap(f=>read(dir+f));
const counts={complete:0,partial:0,none:0,held:0};
const seen=new Set(), sentences=new Map(), pairs=new Set(), gaps=new Map();
const names=new Set();
let links=0, covered=0, optional=0, separated=0, missing=0;
function indices(xs,n,id){
  assert(Array.isArray(xs),id);
  let last=0;
  for(const x of xs){
    assert(Number.isInteger(x)&&x>last&&x<=n,id+' form '+x);
    last=x;
  }
}
for(const r of rows){
  const id=r.usageId,u=patterns.get(id);
  assert(u&&!seen.has(id),id);
  seen.add(id);
  const forms=u.pattern.split(' / '), found=new Set(), used=new Set();
  for(const a of [r.optional??[],r.incomplete??[]]) indices(a,forms.length,id);
  for(const l of r.links){
    const {wordId,key,fingerprint,ranges}=l;
    const ref=JSON.stringify([wordId,key]), label=id+' '+ref;
    assert(owners.get(id).has(wordId)&&!used.has(ref),label);
    used.add(ref);
    const e=examples.get(wordId)?.get(key);
    assert(e&&e.fingerprint===fingerprint,label+' stale source');
    const s=e.en;
    indices(l.forms,forms.length,id);
    assert(l.forms.length&&Array.isArray(ranges)&&ranges.length,label);
    for(const i of l.forms) found.add(i);
    let end=-1;
    for(const span of ranges){
      assert(Array.isArray(span)&&span.length===2,label);
      const [a,b]=span;
      assert(Number.isInteger(a)&&Number.isInteger(b)&&a>end&&a<b&&b<=s.length,label);
      const part=s.slice(a,b);
      assert(/^[\p{L}\d]/u.test(part)&&/[\p{L}\d]$/u.test(part),label+' '+part);
      assert(!/[\p{L}\p{M}\d]$/u.test(s.slice(0,a))&&!/^[\p{L}\p{M}\d]/u.test(s.slice(b)),label);
      assert(!/[\p{L}\d]['’\-]$/u.test(s.slice(0,a))&&!/^['’\-][\p{L}\d]/u.test(s.slice(b)),label+' '+part);
      end=b;
    }
    if(ranges.length>1) separated++;
    sentences.set(ref,(sentences.get(ref)??0)+1);
    pairs.add(id+'|'+wordId);
    links++;
  }
  for(const i of r.optional??[]) assert(!found.has(i),id);
  for(const i of r.incomplete??[]) assert(found.has(i),id);
  optional+=r.optional?.length??0;
  covered+=found.size;
  const lack=forms.filter((_,k)=>r.incomplete?.includes(k+1)||(!found.has(k+1)&&!r.optional?.includes(k+1)));
  assert(found.size||lack.length,id);
  if(r.status==='held') assert(r.reason?.trim()&&lack.length,id);
  else assert.equal(r.status,!found.size?'none':lack.length?'partial':'complete',id);
  counts[r.status]++;
  if(lack.length){
    missing+=lack.length;
    lack.forEach(x=>names.add(x));
    gaps.set(id,{usageId:id,wordIds:[u,...u.also??[]].map(w=>w.wordId),missing:lack});
  }
}
assert.equal(seen.size,patterns.size);
const sorted=a=>a.sort((x,y)=>x.usageId.localeCompare(y.usageId));
assert.deepEqual(sorted(read(dir+'gaps.json')),sorted([...gaps.values()]));
// Detect additions or changes even in unlinked examples, and changes to the meaning of form numbers.
const inventory=digest([...examples].sort().map(([id,es])=>[id,[...es].map(([k,e])=>[k,e.fingerprint]).sort()]));
const usage=digest([...patterns].sort());
const decisions=digest(sorted(rows));
const stats={source,inventory,usage,decisions,words:examples.size,patterns:seen.size,refs:[...owners.values()].reduce((n,s)=>n+s.size,0),
  linkedRefs:pairs.size,counts,links,examples:sentences.size,multiple:[...sentences.values()].filter(n=>n>1).length,
  separated,covered,optional,missing,distinctMissing:names.size};
console.log(JSON.stringify(stats,null,2));
if(!process.argv.includes('--stats')) assert.deepEqual(stats,read(dir+'summary.json'));
