import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const lists={
 main:read('data/wordlist.txt').trim().split(/\r?\n/),
 basic:read('data/basic_wordlist.txt').trim().split(/\r?\n/).map((row,i)=>{
  const fields=row.split('\t');
  assert(fields.length===2&&fields[0]===String(i+1)&&fields[1].trim(),row);
  return fields[1];
 })
};
assert.equal(lists.main.length,2300);
assert.equal(lists.basic.length,716);
const files=process.argv.slice(2).filter(f=>f!=='--complete');
assert(files.length,'node scripts/check-examples.mjs [--complete] data/examples/{main,basic}/*.json');
const seen=new Set(),ids=new Set();
for(const file of files){
 const book=file.split(/[\\/]/).at(-2);
 assert(Object.hasOwn(lists,book),file);
 const list=lists[book];
 const {start,end,words}=JSON.parse(read(file));
 assert(Number.isInteger(start)&&start>0&&Number.isInteger(end)&&end>=start&&end<=list.length);
 assert.equal(words.length,end-start+1);
 for(const [i,w] of words.entries()){
 const n=start+i;
 assert.equal(w.number,n);
 assert.equal(w.book,book);
 assert.equal(w.id,book+':'+n);
 assert(!ids.has(w.id)); ids.add(w.id);
 assert.equal(w.headword,list[n-1]);
 assert.equal(w.url,'https://www.merriam-webster.com/dictionary/'+encodeURIComponent(({'TRUE':'true','I':'i','Antarctic':'antarctic','brand new':'brand-new','afterward(s)':'afterward','on behalf of ～':'on behalf of'}[w.headword]??w.headword)));
 assert(['draft','verified','published','pending'].includes(w.status));
 assert(Array.isArray(w.senses)&&Array.isArray(w.extra));
 if(w.status==='draft') assert(typeof w.remaining==='string'&&w.remaining.trim(),w.id);
 else assert(w.remaining===undefined,w.id);
 if(process.argv.includes('--complete')) assert(w.status!=='pending'&&(w.extra.length||w.senses.some(s=>s.en)),w.id);
 let previousEntry=0;
 const keys=new Set();
 for(const s of w.senses){
 assert(Number.isInteger(s.entry)&&s.entry>0&&typeof s.pos==='string'&&s.pos.trim()&&typeof s.sense==='string'&&s.sense.trim());
 assert(/^(?:—|(?:\d+[a-z]?|[a-z])(?:\(\d+\))?)(?:\.(?:also|broadly|especially))?$/.test(s.sense));
 // Separate unnumbered definitions sharing one printed MW label (e.g. sign vt 2a).
 assert(s.entry>=previousEntry, w.id+' entry order'); previousEntry=s.entry;
 const label=[s.entry,s.pos,s.sense].join('/');
 const part=s.definitionIndex===undefined?1:s.definitionIndex;
 assert(Number.isInteger(part)&&part>=1);
 if(part>1)assert(keys.has(label+'/'+(part-1)),label);
 const k=label+'/'+part;
 assert(!keys.has(k),k); keys.add(k);
 if('exampleStatus' in s) assert(s.exampleStatus==='draft'&&w.status==='draft'&&!('omitted' in s),w.id);
 if('usageNote' in s) assert(typeof s.usageNote==='string'&&s.usageNote.trim(),w.id);
 if('omitted' in s){assert(typeof s.omitted==='string'&&s.omitted.trim()&&!('en' in s)&&!('ja' in s),w.id);continue}
 pair(s);
 }
 for(const s of w.extra){assert(typeof s.usage==='string'&&s.usage.trim()&&!('sense' in s)&&!('omitted' in s),w.id);pair(s)}
 if(w.status==='verified')assert(keys.size&&!w.remaining);
 }
}
function pair({en,ja}){
 assert(typeof en==='string'&&/[a-z]/i.test(en)&&/[.!?]$/.test(en),en);
 assert(!/[ぁ-んァ-ヶ一-龯]/.test(en),en);
 assert(typeof ja==='string'&&/[ぁ-んァ-ヶ一-龯]/.test(ja),ja);
 const key=en.toLowerCase().replace(/\W/g,'');
 assert(!seen.has(key),en);seen.add(key);
}
if(process.argv.includes('--complete')){
 for(const [book,list] of Object.entries(lists))
  for(let n=1;n<=list.length;n++)assert(ids.has(book+':'+n),'Missing '+book+':'+n);
}
console.log(ids.size,seen.size);
