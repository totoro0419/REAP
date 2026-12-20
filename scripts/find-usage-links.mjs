// Review aid only. Rebuilds candidates, never overwrites editorial decisions.
import {patterns,owners,examples,read} from './usage-source.mjs';
import {readdirSync} from 'node:fs';
const dir='data/usage-links/';
const saved=new Map(readdirSync(dir).filter(f=>/^(main|basic)-\d+\.json$/.test(f))
  .flatMap(f=>read(dir+f)).map(r=>[r.usageId,r]));
const wanted=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const all=process.argv.includes('--all');
const gaps=process.argv.includes('--gaps');
const marked=process.argv.includes('--marked');
if(!wanted.length&&!gaps) throw Error('Specify usage IDs, word IDs or --gaps');
const variants=new Map();
for(const line of `be am are is was were been being|
have has had having|
do does did done doing|
take took taken|
make made|
give gave given|
go went gone|
come came|
become became|
break broke broken|
catch caught|
leave left|
rise rose risen|
fall fell fallen|
find found|
bring brought|
tell told|
say said|
see saw seen|
get got gotten|
think thought|
buy bought|
feel felt|
lose lost|
know knew known|
lead led|
meet met|
run ran|
hold held|
choose chose chosen|
keep kept|
wear wore worn|
pay paid|
write wrote written|
drive drove driven|
teach taught|
sit sat|
stand stood|
grow grew grown|
send sent|
build built|
eat ate eaten|
drink drank drunk|
draw drew drawn|
speak spoke spoken|
sell sold|
show shown|
lend lent|
lay laid|
lie lay lain|
fly flew flown|
understand understood|
throw threw thrown|
hear heard|
win won|
begin began begun|
forget forgot forgotten|
read read|
fight fought|
bear bore borne born|
seek sought|
child children|
man men|
woman women|
foot feet|
tooth teeth|
person people|
life lives|
die dying|
put putting|
set setting`.split('|')){
  const [base,...others]=line.trim().split(' ');
  variants.set(base,others);
}
function forms(w){
  const stem=w.replace(/e$/,''),twice=w+w.at(-1);
  return [w,w+'s',w+'es',w+'d',w+'ed',stem+'ing',twice+'ing',twice+'ed',w+"'s",
    w+'er',w+'est',w.replace(/y$/,'ies'),w.replace(/y$/,'ied'),...variants.get(w)??[]];
}
const skip=new Set('be s one do doing done did that a an the should n'.split(' '));
function test(pattern){
  // Literal tokens only. Permit insertions, different order and passive voice.
  const keys=(pattern.match(/[A-Za-z]+/g)??[]).filter(w=>w===w.toLowerCase()&&!skip.has(w)).map(forms);
  return words=>keys.every(xs=>xs.some(x=>words.has(x)))&&
    (!pattern.includes('doing')||[...words].some(x=>x.endsWith('ing')));
}
let matched=0;
for(const [id,u] of patterns){
  const ids=owners.get(id),r=saved.get(id);
  if(wanted.length&&!wanted.some(w=>w===id||ids.has(w))) continue;
  if(gaps&&r?.status==='complete') continue;
  matched++;
  const tests=u.pattern.split(' / ').map(test);
  console.log(id,u.pattern,u.meaning);
  for(const word of ids) for(const [key,{en}] of examples.get(word)){
    const link=r?.links.find(l=>l.wordId===word&&l.key===key);
    if(marked&&!link) continue;
    const words=new Set(en.toLowerCase().replaceAll('’',"'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g));
    const hits=tests.flatMap((t,k)=>t(words)?[k+1]:[]);
    if(!all&&!link&&!hits.length) continue;
    let text=en;
    for(const [a,b] of link?.ranges.toReversed()??[])
      text=text.slice(0,a)+'【'+text.slice(a,b)+'】'+text.slice(b);
    console.log(word,key,link?'linked '+link.forms:'candidate '+hits,text);
  }
}
if(!matched) throw Error('No matching usage records');
