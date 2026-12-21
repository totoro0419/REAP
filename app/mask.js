// Match complete tokens in the original sentence, retaining UTF-16 offsets.
const irregular=new Map();
for(const row of `afterward afterwards
among amongst
analysis analyses
arise arose arisen
awake awoke awoken
bad worse worst
basis bases
be am are is was were been being
bear bore borne born
beat beaten
become became
begin began begun
bend bent
big bigger biggest
bind bound
bite bit bitten
bleed bled
blow blew blown
break broke broken
breed bred
bring brought
build built
buy bought
catch caught
child children
choose chose chosen
cling clung
come came
crisis crises
criterion criteria
cut cutting
deal dealt
die dying
do does did done doing
draw drew drawn
drink drank drunk
drive drove driven
dwell dwelt
eat ate eaten
fall fell fallen
feed fed
feel felt
fight fought
find found
fit fitting
flee fled
fly flew flown
foot feet
forbid forbade forbidden
foresee foresaw foreseen
forget forgot forgotten
forgive forgave forgiven
freeze froze frozen
get got gotten
give gave given
go went gone
good better best
grind ground
grow grew grown
half halves
hang hung
have has had having
hear heard
hide hid hidden
hit hitting
hold held
hurt hurting
index indices
keep kept
knife knives
know knew known
lay laid
lead led
leaf leaves
leap leapt
leave left
lend lent
lie lying lay lain
life lives
light lit
lose lost
make made
man men
mean meant
medium media
meet met
millennium millennia
mistake mistook mistaken
misunderstand misunderstood
mouse mice
overcome overcame
overtake overtook overtaken
pay paid
phenomenon phenomena
put putting
ride rode ridden
ring rang rung
rise rose risen
run ran
say said
see saw seen
seek sought
sell sold
send sent
set setting
shake shook shaken
shelf shelves
shine shone
shoot shot
show shown
shrink shrank shrunk
sing sang sung
sink sank sunk
sit sat
sleep slept
speak spoke spoken
spend spent
spin spun
spring sprang sprung
stand stood
steal stole stolen
stick stuck
stigma stigmata
strike struck stricken
string strung
strive strove striven
swear swore sworn
sweep swept
swim swam swum
take took taken
teach taught
tear tore torn
tell told
that those
thesis theses
thief thieves
think thought
this these
throw threw thrown
tooth teeth
traffic trafficked trafficking
undergo underwent undergone
understand understood
undertake undertook undertaken
wake woke woken
wear wore worn
weave wove woven
weep wept
who whom
wife wives
win won
withdraw withdrew withdrawn
withstand withstood
woman women
write wrote written`.split('\n')){
 const [key,...values]=row.split(' ');
 irregular.set(key,values);
}
function matches(h,t,pos){
 if(h===t)return true;
 if(['this','that','among','who'].includes(h)&&irregular.get(h).includes(t))return true;
 if(/^(preposition|pronoun|conjunction|.* article|prefix|suffix)$/.test(pos))return false;
 if(irregular.get(h)?.includes(t))return true;
 if(h.length<2||!t.startsWith(h[0]))return false;
 const y=h.replace(/([^aeiou])y$/,'$1i'),stem=h.replace(/([^e])e$/,'$1');
 if(!pos||/adjective|adverb/.test(pos)){
  if(h.length>=3&&[y+'er',y+'est',stem+'er',stem+'est'].includes(t))return true;
 }
 if(/^(adverb|adjective)$/.test(pos))return false;
 if([h+'s',y+'es'].includes(t))return true;
 if(pos==='noun')return false;
 if((h.endsWith('e')&&t===h+'d')||[y+'ed',stem+'ed',stem+'ing',h+'ing'].includes(t))return true;
 return /[aeiou][bdfgklmnprstz]$/.test(h)&&[h+h.at(-1)+'ed',h+h.at(-1)+'ing'].includes(t);
}
function targets(head,tokens,pos){
 const h=head.toLowerCase().replace('(s)','').replace(' ～','');
 if(!h.includes(' ')){
  const found=tokens.filter(t=>matches(h,t.text,pos));
  if(found.length)return found;
  const phrase={makeup:['make','up'],breakdown:['break','down'],breakthrough:['break','through']}[h];
  if(phrase){
   const first=tokens.find(t=>matches(phrase[0],t.text));
   const next=first&&tokens.find(t=>t.start>first.start&&t.text===phrase[1]);
   if(next)return [first,next];
  }
  return [];
 }
 const parts=h.split(' ');
 for(let i=0;i<tokens.length;i++){
  if(tokens[i].text===parts.join('-'))return [tokens[i]];
  if(parts.every((p,j)=>tokens[i+j]?.text===p))return tokens.slice(i,i+parts.length);
 }
 return [];
}
// Use only literal pieces of the editor-selected form, inside its linked
// ranges. Missing or ambiguous anchors never become guessed blanks.
const variable=new Set("do doing done did be been being is are was were am one's oneself someone's somebody something someone should".split(' '));
function fixed({info,ranges,forms},tokens,word){
 const inside=tokens.filter(t=>ranges.some(([a,b])=>a<=t.start&&t.end<=b));
 if(!inside.some(t=>word.includes(t)))return [];
 const patterns=info.pattern.split(' / ');
 const pieces=[];
 for(const index of forms??(patterns.length===1?[1]:[])){
  const literals=patterns[index-1].replaceAll('’',"'").match(/[a-zA-Z]+(?:['-][a-zA-Z]+)*/g)||[];
  let i=0;
  const aligned=[];
  for(const p of literals){
   if(p!==p.toLowerCase())continue;
   // 'do' and 'be' can be the very entries being tested, or variable
   // parts of a different usage (as in 'agree to do').
   if(variable.has(p)&&!word.some(t=>matches(p,t.text)))continue;
   // An identical preposition inside a variable object is ambiguous.
   const accepts=t=>p===t.text||(p.length>2||p==='do'||p==='be'||p==='go')&&matches(p,t.text);
   if(inside.filter(accepts).length>literals.filter(x=>x===p).length){aligned.length=0;break}
   while(i<inside.length&&!accepts(inside[i]))i++;
   if(i===inside.length){aligned.length=0;break}
   aligned.push(inside[i++]);
  }
  if(aligned.some(t=>word.includes(t)))pieces.push(...aligned.filter(t=>!word.includes(t)));
 }
 return pieces;
}
export function mask(w,e){
 if(/prefix|suffix|combining form/.test(e.pos))return {word:[],usage:[]};
 const tokens=Array.from(e.en.matchAll(/[\p{L}\p{M}\d]+(?:-[\p{L}\p{M}\d]+)*/gu),m=>({
  text:m[0].toLowerCase(),start:m.index,end:m.index+m[0].length
 }));
 let word=targets(w.headword,tokens,e.pos);
 if(e.patterns?.length&&!w.headword.includes(' ')){
  const linked=word.filter(t=>e.patterns?.some(p=>p.ranges.some(([a,b])=>a<=t.start&&t.end<=b)));
  word=linked;
 }
 const parts=new Set((e.patterns||[]).flatMap(p=>fixed(p,tokens,word)));
 const span=t=>[t.start,t.end];
 return {word:word.map(span),usage:tokens.filter(t=>parts.has(t)).map(span)};
}
