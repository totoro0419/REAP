// For reader-only updates, overlay the result on the same gh-pages commit
// the two metadata files came from. Data or icon changes need a full build.
// node scripts/build-reader.mjs snapshot overlay
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const base='assets/reap-20261216';
const rootFiles=['index.html','manifest.webmanifest','sw.js'];
const assets=[
 'main.js','catalog.js','core-view.js','core-notes.js','core-view.css','related.js','offline.js','styles.css',
 'word-quiz.js','rounds.js','word-glosses.js','quiz.js','mask.js','eligible.js','draw.js',
 'playback.js','playback.css','play-settings.js','play-settings.css','speech.js'
];
const read=file=>fs.readFileSync(file,'utf8');

export function buildReader(out,seed){
 const files=[...rootFiles,...assets].map(file=>[file,read('app/'+file)]);
 const hash=createHash('sha256').update(seed);
 for(const [file,body] of files)hash.update(JSON.stringify([file,body]));
 const build=hash.digest('hex').slice(0,12);
 fs.mkdirSync(path.join(out,base,'data'),{recursive:true});
 for(const [file,body] of files){
  const dest=rootFiles.includes(file)?out:path.join(out,base);
  fs.writeFileSync(path.join(dest,file),body.replaceAll('__BUILD__',build));
 }
 return build;
}

function overlay(snapshot,out){
 assert(snapshot&&out,'Usage: node scripts/build-reader.mjs snapshot overlay');
 assert.notEqual(path.resolve(snapshot),path.resolve(out));
 const lessons=base+'/data/lessons.json';
 const release=JSON.parse(read(path.join(snapshot,'release.json')));
 const pack=JSON.parse(read(path.join(snapshot,lessons)));
 assert.match(release.build,/^[a-f0-9]{12}$/);
 assert.equal(pack.build,release.build,'Mismatched release and lesson index');
 assert.match(release.source,/^[a-f0-9]{40}$/);
 assert(pack.index.packs.length>0);
 assert(Array.isArray(pack.index.hiddenExamples),'Use a full build to generate the published example index');
 for(const [key,value] of Object.entries(pack.stats))assert.equal(release[key],value,key);
 const build=buildReader(out,JSON.stringify({release,pack}));
 fs.writeFileSync(path.join(out,lessons),JSON.stringify({...pack,build}));
 fs.writeFileSync(path.join(out,'release.json'),JSON.stringify({...release,build}));
 console.log({previous:release.build,build,source:release.source,words:release.words});
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 overlay(process.argv[2],process.argv[3]);
