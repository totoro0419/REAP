import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const list=read('data/wordlist.txt').trim().split(/\s+/);
const seen=new Set(),ids=new Set();
for(const file of process.argv.slice(2)){
 const {start,end,words}=JSON.parse(read(file));
 assert.equal(words.length,end-start+1);
 for(const [i,w] of words.entries()){
 const n=start+i;
 assert.equal(w.number,n);
 assert.equal(w.book,'main');
 assert.equal(w.id,'main:'+n);
 assert(!ids.has(w.id)); ids.add(w.id);
 assert.equal(w.headword,list[n-1]);
 assert.equal(w.url,'https://www.merriam-webster.com/dictionary/'+w.headword);
 assert(['draft','verified','published','pending'].includes(w.status));
 const keys=new Set();
 for(const s of w.senses){
 assert(s.entry&&s.pos&&s.sense);
 const k=[s.entry,s.pos,s.sense].join('/');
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
