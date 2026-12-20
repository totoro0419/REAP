import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {read,books,examples} from './usage-source.mjs';
import './check-usage-links.mjs';

const baseline='23aa954b536458a55167168231729df03b683096';
const base=mkdtempSync(join(tmpdir(),'reap-'));
const pair=(id,k)=>JSON.stringify([id,k]);
const key=x=>x.usage?'extra/'+x.usage:'mw/'+[x.entry,x.pos,x.sense,x.definitionIndex??1].join('/');
function records(root){
 const dir=root+'/data/usage-links/';
 const rows=readdirSync(dir).filter(f=>/^(main|basic)-\d+\.json$/.test(f)).flatMap(f=>read(dir+f));
 return new Map(rows.map(r=>[r.usageId,r]));
}
try{
 const archive=join(base,'base.tar');
 execFileSync('git',['archive','-o',archive,baseline,'data']);
 execFileSync('tar',['xf',archive,'-C',base]);
 // Audit the original gap-filling transaction before the subsequent idiom
 // split and core edits. Current ranges are checked above and the reader
 // baseline comparison in check-core-unification covers all current data.
 const done=join(base,'completed');
 mkdirSync(done);
 execFileSync('git',['archive','-o',archive,'c79b012430850d34b7736635e831191ba1f19740','data']);
 execFileSync('tar',['xf',archive,'-C',done]);
 const before=records(base),now=records(done);
 const patterns=new Map(books.flatMap(b=>read(base+'/data/usage/'+b+'.json')).map(u=>[u.id,u]));
 const plan=new Set(),protectedKeys=new Set(),changes=new Map(),counts={};
 for(const g of read(base+'/data/usage-links/gaps.json')){
   const types=patterns.get(g.usageId).pattern.split(' / ');
   for(const p of g.missing) plan.add(pair(g.usageId,types.indexOf(p)+1));
 }
 assert.equal(plan.size,798);
 let links=0;
 for(const [id,r] of before){
   const current=now.get(id);
   for(const old of r.links){
     const link=current.links.find(x=>x.wordId===old.wordId&&x.key===old.key);
     assert(link&&link.fingerprint===old.fingerprint,id);
     assert(old.forms.every(i=>link.forms.includes(i)),id);
     assert(old.ranges.every(([a,b])=>link.ranges.some(([l,h])=>l<=a&&h>=b)),id);
     protectedKeys.add(pair(old.wordId,old.key));links++;
   }
   for(const i of r.optional??[])assert(current.optional.includes(i));
 }
 assert.equal(links,6086);
 const log=read(done+'/data/usage-links/completion.json');
 for(const row of log){
   const {usageId,form,wordId,action,key:k}=row;
   assert(plan.delete(pair(usageId,form)),JSON.stringify(row));
   counts[action]=(counts[action]??0)+1;
   const r=now.get(usageId);
   if(action==='optional'){
     assert(row.reason?.trim()&&r.optional.includes(form));continue;
   }
   assert(r.links.some(l=>l.wordId===wordId&&l.key===k&&l.forms.includes(form)),JSON.stringify(row));
   const ref=pair(wordId,k);
   if(action==='shared'){assert(changes.has(ref));continue}
   assert(['add','reuse','revise'].includes(action));
   if(action==='reuse')continue;
   assert(!protectedKeys.has(ref)&&!changes.has(ref),ref);
   changes.set(ref,action);
 }
 assert.equal(plan.size,0);
 const results={};
 for(const b of books){
   for(const f of ['','-index']) {
     const path='/data/usage/'+b+f+'.json';
     assert(readFileSync(base+path).equals(readFileSync(done+path)));
   }
   for(const type of ['examples','core']){
     const dir='/data/'+type+'/'+b+'/';
     const files=readdirSync(base+dir);
     assert.deepEqual(files,readdirSync(done+dir));
     for(const file of files){
       const prev=read(base+dir+file),current=read(done+dir+file);
       for(const [idx,w] of prev.words.entries()){
         const newWord=current.words[idx];
         const core=type==='core',field=core?'examples':'extra';
         const original=w[field].length;
         for(const item of core?w.examples:w.senses){
           const k=core?item.key:key(item),ref=pair(w.id,k);
           if(changes.get(ref)!=='revise') continue;
           const newer=(core?newWord.examples:newWord.senses).find(x=>(core?x.key:key(x))===k);
           assert(newer&&item.status!=='pending'&&item.exampleStatus!=='draft',ref);
           assert(core?item.fingerprint!==newer.fingerprint:item.en!==newer.en,ref);
           for(const prop of core?['fingerprint','interpretation','gloss','core']:['en','ja'])item[prop]=newer[prop];
           results[ref]=(results[ref]??0)+1;
         }
         for(const x of newWord[field].slice(original)){
           const ref=pair(w.id,core?x.key:key(x));
           assert.equal(changes.get(ref),'add',ref);
           assert(core?x.status==='verified':!!x.usage);
           results[ref]=(results[ref]??0)+1;
           w[field].push(x);
         }
       }
       assert.deepEqual(prev,current,file);
     }
   }
 }
 for(const ref of changes.keys())assert.equal(results[ref],2,ref);
 assert.equal(read(done+'/data/usage-links/summary.json').source.total,38823+counts.add);
 console.log({protectedLinks:links,protectedExamples:protectedKeys.size,counts});
}finally{rmSync(base,{recursive:true,force:true})}
