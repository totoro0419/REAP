// Run from the repository root with the reader baseline available locally.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
execFileSync(process.execPath,['scripts/check-core.mjs'],{stdio:'inherit'});

const base='b5a81a1c4f32e75b88de2a531d310475fbfb6043';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const read=p=>readFileSync(p,'utf8');
const rows=new Map();
for(const line of read('docs/core-unification-v1.md').split('\n')){
  if(!/^\|(main|basic):/.test(line)) continue;
  const [,id,word,before,after,reviewed,changed,reason]=line.split('|');
  assert(!rows.has(id),id);
  rows.set(id,{word,before:+before,after:+after,reviewed:+reviewed,changed:+changed,reason});
}
const stats={targets:0,reviewed:0,changed:0,before:0,after:0,split:0};
const temp=mkdtempSync(join(tmpdir(),'reap-core-'));
try{
  // Check the original unification transaction, before later usage edits.
  // check-core above still validates the working tree.
  const unified='4b36c6d904ed2475a48db6aaa2912dea6334e68f';
  // All other teaching data, including usage ranges, must be byte-identical.
  git('diff','--exit-code','--quiet',base,unified,'--','data',':(exclude)data/core');
  assert.equal(git('ls-files','--others','--exclude-standard','data'),'');
  git('diff','--exit-code','--quiet','--diff-filter=ACDRT',base,unified,'--','data/core');
  const tar=join(temp,'old.tar');
  git('archive','-o',tar,base,'data/core');
  execFileSync('tar',['xf',tar,'-C',temp]);
  for(const path of git('ls-tree','-r','--name-only',base,'data/core').split('\n')){
    if(!path.endsWith('.json'))continue;
    const old=JSON.parse(read(join(temp,path))),now=JSON.parse(git('show',unified+':'+path));
    for(const [i,w] of old.words.entries()){
      if(w.cores.length===1)continue;
      const a=now.words[i],r=rows.get(w.id);
      stats.targets++;
      if(!r && process.argv.includes('--partial'))continue;
      assert(r,w.id);
      rows.delete(w.id);
      assert.equal(w.headword,r.word);
      assert.equal(w.cores.length,r.before);
      assert.equal(a.cores.length,r.after);
      assert(r.after<=r.before && r.after>0);
      assert.equal(r.reviewed,w.examples.length);
      assert.equal(r.after>1,Boolean(r.reason?.trim()),w.id);
      for(const c of a.cores)assert(w.cores.some(x=>x.id===c.id),w.id);
      const forms=new Set(a.cores.flatMap(c=>c.origin.parts.map(p=>p.form)));
      for(const c of w.cores)for(const p of c.origin.parts){
        assert(forms.has(p.form)||a.cores.some(x=>x.origin.detail?.includes(p.form)),w.id);
      }
      w.cores=a.cores;
      let changed=0;
      for(const [j,e] of w.examples.entries()){
        const x=a.examples[j];
        if(x.interpretation!==e.interpretation)changed++;
        e.interpretation=x.interpretation;
        e.core=x.core;
      }
      assert.equal(changed,r.changed,w.id);
      for(const k of ['reviewed','changed','before','after'])stats[k]+=r[k];
      if(r.after>1)stats.split++;
    }
    // Checks order, fingerprints, glosses, sources and every non-target record.
    assert.deepEqual(now,old,path);
  }
  assert.equal(rows.size,0);
  assert.equal(stats.targets,692);
  if(!process.argv.includes('--partial')){
    assert.equal(stats.reviewed,17843);
    assert.equal(stats.before,1792);
  }
  console.log(stats);
} finally {rmSync(temp,{recursive:true,force:true})}
