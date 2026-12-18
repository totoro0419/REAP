import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const list=read('data/wordlist.txt').trim().split(/\r?\n/);
assert(process.argv.length>2,'node scripts/check-examples.mjs data/examples/main/*.json');
const seen=new Set(),ids=new Set();
for(const file of process.argv.slice(2)){
 const {start,end,words}=JSON.parse(read(file));
 assert(Number.isInteger(start)&&start>0&&Number.isInteger(end)&&end>=start&&end<=list.length);
 assert.equal(words.length,end-start+1);
 for(const [i,w] of words.entries()){
 const n=start+i;
 assert.equal(w.number,n);
 assert.equal(w.book,'main');
 assert.equal(w.id,'main:'+n);
 assert(!ids.has(w.id)); ids.add(w.id);
 assert.equal(w.headword,list[n-1]);
 assert.equal(w.url,'https://www.merriam-webster.com/dictionary/'+(w.headword==='brand new'?'brand-new':encodeURIComponent(w.headword)));
 assert(['draft','verified','published','pending'].includes(w.status));
 assert(Array.isArray(w.senses)&&Array.isArray(w.extra));
 if(w.remaining)assert(w.status==='draft'&&w.remaining.trim());
 const keys=new Set();
 for(const s of w.senses){
 assert(Number.isInteger(s.entry)&&s.entry>0&&typeof s.pos==='string'&&s.pos.trim()&&typeof s.sense==='string'&&s.sense.trim());
 assert(/^(?:—|(?:\d+[a-z]?|[a-z])(?:\(\d+\))?)(?:\.(?:also|broadly))?$/.test(s.sense));
 // Separate unnumbered definitions sharing one printed MW label (e.g. sign vt 2a).
 const label=[s.entry,s.pos,s.sense].join('/');
 const part=s.definitionIndex===undefined?1:s.definitionIndex;
 assert(Number.isInteger(part)&&part>=1);
 if(part>1)assert(keys.has(label+'/'+(part-1)),label);
 const k=label+'/'+part;
 assert(!keys.has(k),k); keys.add(k);
 if(s.omitted){assert(s.omitted.trim()&&!s.en&&!s.ja);continue}
 pair(s);
 }
 for(const s of w.extra){assert(s.usage);pair(s)}
 if(w.status==='verified')assert(keys.size&&!w.remaining);
 }
}
function pair({en,ja}){
 assert(typeof en==='string'&&/[a-z]/i.test(en)&&/[.!?]$/.test(en),en);
 assert(typeof ja==='string'&&/[ぁ-んァ-ヶ一-龯]/.test(ja),ja);
 const key=en.toLowerCase().replace(/\W/g,'');
 assert(!seen.has(key),en);seen.add(key);
}
console.log(ids.size,seen.size);
