import {buildRelated} from './related.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const run=(...a)=>execFileSync(process.execPath,a,{stdio:'inherit'});
const read=p=>fs.readFileSync(p,'utf8');
const files=p=>fs.readdirSync(p).filter(f=>/^\d+\.json$/.test(f)).sort().map(f=>p+'/'+f);
run('scripts/check-examples.mjs',...files('data/examples/main'),...files('data/examples/basic'),'--complete');
run('scripts/check-core.mjs');
const index={},catalog=[],stats={words:0,examples:0,drafts:0,cores:0,interpreted:0};
const hidden=new Set(),canonical=new Map();
for(const book of ['basic','main']){
 const names=read(book==='basic'?'data/basic_wordlist.txt':'data/wordlist.txt').trim().split(/\r?\n/).map(s=>s.split('\t').at(-1));
 index[book]=[];
 for(const path of files('data/examples/'+book)){
  const pack=JSON.parse(read(path));
  index[book].push([pack.words[0].number,path.slice(5)]);
  for(const w of pack.words){
   assert.equal(w.headword,names[w.number-1]);
   assert.equal(w.id,book+':'+w.number);
   catalog.push({id:w.id,book,number:w.number,headword:w.headword});
   stats.words++;
   for(const e of [...w.senses,...w.extra])if(e.en){
    if(e.exampleStatus!=='draft'){stats.examples++;continue}
    const key=e.usage?'extra/'+e.usage:'mw/'+[e.entry,e.pos,e.sense,e.definitionIndex??1].join('/');
    hidden.add(w.id+'/'+key);
   }
  }
 }
 assert.deepEqual(catalog.filter(x=>x.book===book).map(x=>x.number),names.map((_,i)=>i+1));
}
index.core={};
for(const book of ['main','basic'])index.core[book]=files('data/core/'+book).map(path=>{
 const {words}=JSON.parse(read(path));
 for(const w of words){canonical.set(w.id,{word:w.headword,cores:w.cores});stats.cores+=w.cores.length;stats.interpreted+=w.examples.filter(e=>e.gloss&&!hidden.has(w.id+'/'+e.key)).length}
 return [+words[0].id.split(':')[1],path.slice(5)];
});
run('scripts/check-usage.mjs');
run('scripts/check-usage-links.mjs');
index.usage={};
for(const file of fs.readdirSync('data/usage-links').filter(f=>/^(main|basic)-[0-9]+[.]json$/.test(f))){
 for(const pattern of JSON.parse(read('data/usage-links/'+file))){
  for(const {wordId} of pattern.links){
   const paths=index.usage[wordId]??=[];
   if(!paths.includes(file))paths.push(file);
  }
 }
}
const source=execFileSync('git',['rev-parse','HEAD:data'],{encoding:'utf8'}).trim();
execFileSync('git',['diff','--exit-code','HEAD','--','data']);
const build=createHash('sha256').update(read('app/manifest.webmanifest')).update(fs.readdirSync('app/icons').sort().map(f=>fs.readFileSync('app/icons/'+f,'base64')).join()).update(read('scripts/build.mjs')+source+['quiz.js','mask.js','eligible.js','draw.js',].map(f=>read('app/'+f)).join('')+read('app/offline.js')+read('app/sw.js')+read('scripts/related.mjs')+read('app/related.js')+read('app/main.js')+read('app/styles.css')+read('app/catalog.js')+read('app/index.html')+JSON.stringify(index)).digest('hex').slice(0,12);
const out=process.argv[2]||'dist',base=out+'/assets/reap-20261216';
fs.mkdirSync(base+'/data',{recursive:true});
const save=(path,obj)=>fs.writeFileSync(path,JSON.stringify(obj));
fs.cpSync('data',base+'/data/source',{recursive:true});
for(const f of ['quiz.js','mask.js','eligible.js','draw.js','styles.css','offline.js','main.js','catalog.js','related.js','index.html','manifest.webmanifest'])
 fs.writeFileSync((f==='index.html'||f.endsWith('webmanifest')?out:base)+'/'+f,read('app/'+f).replaceAll('__BUILD__',build));
fs.cpSync('app/icons',out+'/icons',{recursive:true});
fs.writeFileSync(out+'/sw.js',read('app/sw.js').replaceAll('__BUILD__',build));
save(base+'/data/catalog.json',catalog);
const related=buildRelated(base+'/data/related',canonical);
save(out+'/release.json',{build,source,...stats,related});
console.log({build,source,...stats});

// Group small source files for transport. Keep the reader's individual cache keys.
import {gzipSync} from 'node:zlib';
const paths=new Set();
for(const book of ['main','basic']){
 paths.add('source/usage/'+book+'.json');
 for(const [,f] of [...index[book],...index.core[book]])paths.add('source/'+f);
 for(let i=0;i<Math.ceil(catalog.filter(w=>w.book===book).length/250);i++)paths.add('related/'+book+'-'+i+'.json');
}
for(const f of Object.values(index.usage).flat())paths.add('source/usage-links/'+f);
const packs=[];
fs.mkdirSync(base+'/packs',{recursive:true});
let group=[],size=0;
function flush(){
 if(!group.length)return;
 const body=JSON.stringify(group.map(f=>read(base+'/data/'+f)));
 const hash=createHash('sha256').update(body).digest('hex');
 fs.writeFileSync(base+'/packs/'+hash+'.bin',gzipSync(body));
 packs.push([hash,group]);
 group=[];size=0;
}
for(const file of paths){
 const bytes=fs.statSync(base+'/data/'+file).size;
 if(size+bytes>1100000)flush();
 group.push(file);size+=bytes;
}
flush();
index.packs=packs;
save(base+'/data/lessons.json',{build,index,stats});
