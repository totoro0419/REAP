import {createSpeech} from './speech.js?v=c75d752818aa';
import {openPlaybackSettings} from './play-settings.js?v=c75d752818aa';
import {relatedSections} from './related.js?v=c75d752818aa';
import {readLesson,readRelated,focusPage} from './catalog.js?v=c75d752818aa';

const defaults={head:true,core:true,examples:'all',family:true,synonyms:false,antonyms:false,
 rate:1.2,gap:'normal',repeat:1,loop:false,wake:false,en:'',ja:'',from:null,to:null};
const rates=[.75,1,1.2,1.5,1.75,2];
const groups=['family','synonyms','antonyms'];
const names={head:'見出し語',core:'コアイメージ',example:'例文',family:'関連語',synonyms:'類義語',antonyms:'対義語'};
const gaps={head:300,core:600,example:400,family:300,synonyms:300,antonyms:300,page:700};
const gapScale=p=>({short:.4,normal:1,long:2})[p.gap];
const enabled=(item,p)=>item.kind==='example'?
 p.examples==='all'||(p.examples==='usage'&&item.usage):p[item.kind];

// The DOM can be showing another page while the user reads a previous explanation.
export function playlist(data,related){
 const rows=[];
 function add(kind,entries,selector){
  entries.forEach(({text,key,usage},i)=>{
   if(!text?.trim())return;
   const count=entries.length;
   const label=names[kind]+(count>1||kind==='example'?' '+(i+1)+'/'+count:'');
   rows.push({kind,text,key:kind+':'+(key??i),usage,selector,i,label});
  });
 }
 add('head',[{text:data.headword}],'.title h1');
 add('core',data.cores.map(c=>({text:c.image,key:c.id})),'.core h2');
 add('example',data.examples.map(e=>({text:e.en,key:e.key,usage:!!e.patterns.length})),'.example .sentence [lang=en]');
 if(related){
  const sections=relatedSections(related);
  for(const k of groups)add(k,sections[k].map(r=>({text:r.word})),'#'+k+' .termline');
 }
 return rows;
}
function read(storage,key){
 try{return JSON.parse(storage.get(key))}catch{return null}
}
function bounded(task){
 let timer;
 return Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),15000)})])
  .finally(()=>clearTimeout(timer));
}
// Use actual text length where lesson data has already been opened. No extra downloads.
function units(text,k){
 if(k==='core')return Math.max(.45,text.length/6);
 if(k==='example')return .45+text.trim().split(/\s+/).length/2.8;
 return .55+text.length*.045;
}
function estimateTime(count,p,stats,timing,samples){
 const avg={head:1,core:stats.cores/stats.words,example:p.examples==='usage'?2:stats.examples/stats.words,
  family:3.6,synonyms:.86,antonyms:.31};
 const seconds={head:.85,core:2.2,example:4.3,family:.95,synonyms:.95,antonyms:.95};
 let total=0,items=0,known=0;
 const factor=k=>{
  const sample=timing[k];
  return sample?(5+sample.sum)/(5+sample.n):1;
 };
 for(const rows of samples){
  if(!rows)continue;
  let last;
  for(const r of rows){
   if(!enabled(r,p))continue;
   const times=r.kind==='example'?p.repeat:1;
   known+=times*(units(r.text,r.kind)*factor(r.kind)/p.rate+gaps[r.kind]*gapScale(p)/1000);
   last=r;
  }
  if(last)known+=(gaps.page-gaps[last.kind])*gapScale(p)/1000;
  count--;
 }
 for(const k of Object.keys(avg)){
  if(k==='example'?p.examples==='none':!p[k])continue;
  const n=avg[k]*(k==='example'?p.repeat:1);
  const duration=seconds[k]*factor(k);
  total+=n*(duration/p.rate+gaps[k]*gapScale(p)/1000);items+=n;
 }
 total+=Math.min(1,items)*.35*gapScale(p);
 const duration=known+count*total;
 const minutes=Math.round(duration/60);
 return '約'+(minutes>=60?Math.floor(minutes/60)+'時間'+(minutes%60?minutes%60+'分':''):minutes?minutes+'分':Math.max(1,Math.round(duration))+'秒');
}

export function initPlayback({article,storage,toast,icon,reduced,index,books,stats,here,current,navigate}){
 const $=s=>document.querySelector(s);
 const panel=$('#player'),play=$('#play'),audio=createSpeech();
 const timing=read(storage,'play-timing')||{};
 const samples=new Map();
 const checkpoint=b=>read(storage,'play-position-'+b);
 const preferences=b=>{
  const p={...defaults,...read(storage,'play-options'),...read(storage,'play-range-'+b)};
  if(!rates.includes(p.rate))p.rate=defaults.rate;
  return p;
 };
 function savePrefs(b,p){
  const {from,to,...options}=p;
  storage.set('play-options',JSON.stringify(options));
  storage.set('play-range-'+b,JSON.stringify({from,to}));
 }
 const glyphs={
  wordBack:'M5 5v14 M19 5 9 12l10 7Z',wordNext:'M19 5v14 M5 5l10 7-10 7Z',
  stepBack:'M16 5l-8 7 8 7',stepNext:'M8 5l8 7-8 7',stop:'M5 5l14 14 M19 5 5 19',
  pause:'M7 5h3v14H7Z M14 5h3v14h-3Z',play:'M6 4L20 12 6 20Z'
 };
 const symbol=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>';
 for(const id of ['wordBack','wordNext','stepBack','stepNext','stop'])$('#'+id).innerHTML=symbol(id);
 $('#playOptions').innerHTML=icon('settings');
 let session=null,version=0,delay,lock,requesting=false;
 const word=()=>books[session.book][session.n-1];
 const selected=()=>session?.rows[session.at];
 const playing=()=>session&&!session.paused;
 const needsLock=()=>playing()&&session.p.wake&&!document.hidden;
 async function wake(){
  if(!needsLock()){lock?.release().catch(()=>{});lock=null;return}
  if(lock||requesting||session.wakeFailed)return;
  requesting=true;
  try{
   const lease=await navigator.wakeLock.request('screen');
   if(!needsLock())await lease.release();
   else{
    lock=lease;
    lease.addEventListener('release',()=>{if(lock===lease)lock=null});
   }
  }catch{
   if(needsLock()){session.wakeFailed=true;toast('画面の消灯防止を利用できません')}
  }finally{requesting=false}
 }
 function interrupt(){
  version++;
  clearTimeout(delay);
  audio.cancel();
 }
 function rateMenu(open){
  $('#rates').hidden=!open;
  $('#speed').setAttribute('aria-expanded',String(open));
 }
 function paint(){
  $('#browse').hidden=!!session;panel.hidden=!session;
  if(!session)return;
  const {p,n,from,to,paused,detached}=session;
  const item=selected();
  $('#progress b').textContent=word().headword;
  $('#progress span').textContent=item?.label??'読込中…';
  $('#catchUp').hidden=!detached;
  $('#speed').textContent=p.rate+'×';
  $('#togglePlay').innerHTML=symbol(paused?'play':'pause');
  $('#togglePlay').setAttribute('aria-label',paused?'再開':'一時停止');
  $('#wordBack').disabled=n<=from;
  $('#wordNext').disabled=n>=to;
  $('#stepBack').disabled=n<=from&&adjacent(-1)<0;
  $('#stepNext').disabled=n>=to&&adjacent(1)<0&&!p.loop;
 }
 function rendered(){
  const old=article.querySelector('.speaking');
  if(!session||session.detached||word().id!==here()?.id){old?.classList.remove('speaking');return}
  const item=selected();
  const el=item&&article.querySelectorAll(item.selector)[item.i];
  if(el===old)return;
  old?.classList.remove('speaking');
  if(!el)return;
  el.classList.add('speaking');
  const rect=el.getBoundingClientRect(),y=rect.top-article.getBoundingClientRect().top,h=article.clientHeight;
  if(y>=0&&y<h*.37&&y+rect.height<h*.85)return;
  const top=Math.max(0,article.scrollTop+y-Math.min(h*.26,Math.max(8,h-rect.height-24)));
  article.scrollTo({top,behavior:reduced.matches?'instant':'smooth'});
 }
 function follow(){
  if(!session||session.detached)return;
  if(here()?.id!==word().id||!current())navigate(word());
  rendered();
 }
 function detach(){
  if(!session||session.detached)return;
  session.detached=true;
  article.scrollTo({top:article.scrollTop,behavior:'instant'});
  article.querySelector('.speaking')?.classList.remove('speaking');
  $('#catchUp').hidden=false;
 }
 function stop(){
  if(!session)return;
  interrupt();session=null;wake();rateMenu(false);paint();rendered();
  storage.set('play-timing',JSON.stringify(timing));
  if(panel.contains(document.activeElement))play.focus({preventScroll:true});
 }
 function pause(){
  if(!playing())return;
  interrupt();session.paused=true;wake();paint();
 }
 function finish(){
  const b=session.book;
  storage.set('play-position-'+b,'null');
  stop();toast('再生が終わりました');
 }
 function adjacent(dir){
  const {at,rows,p}=session;
  for(let i=at+dir;i>=0&&i<rows.length;i+=dir)if(enabled(rows[i],p))return i;
  return -1;
 }
 function remember(){
  const {n,book,from,to,pass}=session;
  const item=selected();
  if(item)storage.set('play-position-'+book,JSON.stringify({n,from,to,pass,key:item.key,label:item.label}));
 }
 function advance(dir,auto=false){
  const s=session,item=selected();
  const wait=auto?gapScale(s.p):0;
  if(auto&&item?.kind==='example'&&s.pass<s.p.repeat){
   s.pass++;return cue(s.at,gaps.example*wait);
  }
  s.pass=1;
  const next=adjacent(dir);
  if(next!==-1)return cue(next,item?gaps[item.kind]*wait:0);
  if(dir>0&&s.n>=s.to){
   if(!s.p.loop)return finish();
   return load(s.from,{wait:gaps.page*wait});
  }
  if(dir<0&&s.n<=s.from)return;
  load(s.n+dir,{dir,wait:gaps.page*wait});
 }
 function cue(at,wait=0){
  const s=session;
  s.at=at;remember();paint();follow();wake();
  if(s.paused)return;
  const ticket=version;
  if(wait)delay=setTimeout(()=>speak(ticket),wait);
  else speak(ticket);
 }
 async function speak(ticket){
  if(ticket!==version||!playing())return;
  const s=session,item=selected(),ja=item.kind==='core',rate=s.p.rate;
  const start=performance.now();
  const result=await audio.play(item.text,ja?'ja-JP':'en-US',rate,ja?s.p.ja:s.p.en);
  if(version!==ticket)return;
  if(result==='end'){
   const elapsed=(performance.now()-start)*rate/1000;
   if(elapsed>.2&&elapsed<25){
    const sample=timing[item.kind]??={n:0,sum:0};
    sample.sum+=Math.min(2.5,Math.max(.4,elapsed/units(item.text,item.kind)));sample.n++;
   }
   advance(1,true);
  }else if(ja&&result!=='cancel'&&(s.p.head||s.p.examples!=='none'||groups.some(k=>s.p[k]))){
   s.p={...s.p,core:false};
   toast('日本語音声を再生できないため、今回は英語のみ再生します');
   advance(1,true);
  }else{
   pause();
   if(result!=='cancel')toast(result==='timeout'?'音声の応答がありません。再開を押してください':'音声を再生できません。端末の音声設定を確認してください');
  }
 }
 // Resolve each word independently so skipping, pausing and manual browsing never
 // require building a queue for the whole book. Ignore results from old requests.
 async function load(n,{dir=1,key,wait=0,pass=1,explicit=false}={}){
  const s=session,ticket=++version;
  const {p,from,to,book}=s;
  const before=s.rows.length?{n:s.n,at:s.at,rows:s.rows,pass:s.pass}:null;
  const started=performance.now();
  const wantRelated=groups.some(k=>p[k]);
  let remaining=to-from+1;
  try{
   while(remaining-->0){
    s.n=n;s.rows=[];s.at=-1;s.pass=pass;
    paint();wake();
    const w=word();
    // Trim the shared page cache even when skipping many words with no matching items.
    const preload=s.detached||remaining<to-from?focusPage(index,books[book],n):null;
    const [data,related]=await bounded(Promise.all([
     readLesson(index,w),wantRelated?readRelated(w):null
    ]));
    if(ticket!==version)return;
    const rows=playlist(data,related);
    if(related){
     if(samples.size>=30)samples.delete(samples.keys().next().value);
     samples.set(w.id,rows);
    }
    let at=key?rows.findIndex(r=>r.key===key&&(explicit||enabled(r,p))):-1;
    if(at<0)at=dir===1?rows.findIndex(r=>enabled(r,p)):rows.findLastIndex(r=>enabled(r,p));
    if(at>=0){
     s.found=true;s.rows=rows;
     preload?.();
     return cue(at,Math.max(0,wait-(performance.now()-started)));
    }
    if(n+dir<from||n+dir>to){
     if(dir>0&&p.loop)n=from;
     else break;
    }else n+=dir;
   }
   if(dir<0&&before){
    Object.assign(s,before);
    pause();paint();follow();toast('これより前に読み上げ対象がありません');
   }
   else if(!s.found){stop();toast('範囲内に読み上げ対象がありません')}
   else finish();
  }catch(err){
   if(ticket!==version)return;
   pause();toast('教材の読み込みに失敗しました。再開で再試行できます');
   console.warn(err);
  }
 }
 function begin(w,p,resume){
  if(!audio.available){toast('この端末では読み上げを利用できません');return}
  interrupt();rateMenu(false);
  const book=w.book,max=books[book].length;
  const from=resume?.from??p.from??w.number,to=resume?.to??p.to??max;
  if(from>to||to>max||from<1){toast('再生範囲を設定してください');return}
  session={book,p:{...p},from,to,n:resume?.n??from,rows:[],at:-1,paused:false,detached:false};
  load(session.n,{key:resume?.key,pass:resume?.pass??1});
  $('#togglePlay').focus({preventScroll:true});
 }
 function unpause(){
  if(!session?.paused||document.hidden)return;
  interrupt();session.paused=false;
  if(selected())cue(session.at);
  else load(session.n);
 }
 function skip(dir){
  if(!session)return;
  const n=session.n+dir;
  if(n<session.from||n>session.to)return;
  interrupt();session.detached=false;load(n);
 }
 function step(dir){
  if(!session||$('#'+(dir>0?'stepNext':'stepBack')).disabled)return;
  interrupt();session.detached=false;
  advance(dir);
 }
 function settings(){
  const w=session?word():here();
  if(!w)return;
  rateMenu(false);
  const wasPlaying=playing();
  pause();
  const book=w.book,prefs=preferences(book),last=checkpoint(book);
  const saved=last&&books[book][last.n-1];
  const visible=current();
  if(visible&&here()?.id===w.id&&$('#related[data-ready]')){
   const rows=playlist(visible);
   for(const kind of groups){
    for(const el of article.querySelectorAll('#'+kind+' .term span'))rows.push({kind,text:el.textContent});
   }
   samples.set(w.id,rows);
  }
  const restore=()=>{if(wasPlaying)unpause()};
  openPlaybackSettings({prefs,book,max:books[book].length,current:w.number,
   voices:audio.voices,playing:!!session,
   saved:saved?saved.headword+' · '+last.label:null,
   estimate:p=>{
    const start=p.from??w.number,end=p.to??books[book].length;
    const known=books[book].slice(start-1,end).map(v=>samples.get(v.id));
    return estimateTime(end-start+1,p,stats,timing,known);
   },
   resume:()=>begin(saved,prefs,last),
   cancel:restore,
   apply:(p,playNow)=>{
    savePrefs(book,p);
    if(playNow)return begin(w,p);
    if(!session)return;
    const s=session,changed=p.from!==prefs.from||p.to!==prefs.to;
    const key=selected()?.key;
    s.p={...p};s.paused=!wasPlaying||document.hidden;s.wakeFailed=false;
    if(changed){
     s.from=p.from??w.number;s.to=p.to??books[book].length;
     s.detached=false;
    }
    load(changed?s.from:w.number,{key:changed?null:key});
   }
  });
 }
 $('#togglePlay').onclick=()=>playing()?pause():unpause();
 $('#stop').onclick=stop;
 $('#catchUp').onclick=()=>{session.detached=false;paint();follow()};
 $('#stepBack').onclick=()=>step(-1);
 $('#stepNext').onclick=()=>step(1);
 $('#wordBack').onclick=()=>skip(-1);
 $('#wordNext').onclick=()=>skip(1);
 $('#playOptions').onclick=settings;
 $('#speed').onclick=()=>{
  const menu=$('#rates');
  menu.replaceChildren();
  for(const rate of rates){
   const b=document.createElement('button');
   b.textContent=rate+'×';
   b.setAttribute('aria-pressed',rate===session.p.rate);
   b.onclick=()=>{
    const s=session;
    rateMenu(false);s.p.rate=rate;paint();
    savePrefs(s.book,{...preferences(s.book),rate});
    if(playing()&&selected()){interrupt();cue(s.at)}
   };
   menu.append(b);
  }
  rateMenu(menu.hidden);
 };
 document.addEventListener('pointerdown',e=>{
  if(!$('#rates').hidden&&!e.target.closest('#speed,#rates'))rateMenu(false);
 });
 let hold,held=false;
 function clearHold(){clearTimeout(hold)}
 play.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  held=false;clearHold();
  hold=setTimeout(()=>{held=true;settings()},480);
 };
 play.onpointerup=play.onpointercancel=play.onpointerleave=clearHold;
 play.oncontextmenu=e=>{e.preventDefault();clearHold();held=true;settings()};
 play.onclick=e=>{
  if(held&&e.detail){held=false;return}
  const w=here();
  if(w){
   const p=preferences(w.book);
   const from=p.from??1,to=p.to??books[w.book].length;
   if(w.number>=from&&w.number<=to)begin(w,p,{from:p.from??w.number,to,n:w.number});
   else if(p.from)begin(w,p);
   else settings();
  }
 };
 article.addEventListener('click',e=>{
  if(!session||e.target.closest('button,.phrase,a')||getSelection()?.toString())return;
  const el=e.target.closest('.title h1,.core h2,.example .sentence [lang=en]');
  const data=current(),w=here();
  if(!el||!data||w.book!==session.book)return;
  const target=playlist(data).find(r=>article.querySelectorAll(r.selector)[r.i]===el);
  if(!target)return;
  const s=session;
  interrupt();s.detached=false;s.paused=false;s.pass=1;
  if(w.number<s.from||w.number>s.to){
   s.from=Math.min(w.number,s.from);s.to=Math.max(w.number,s.to);
  }
  load(w.number,{key:target.key,explicit:true});
 });
 article.addEventListener('wheel',detach,{passive:true});
 let touch;
 article.addEventListener('touchstart',e=>{touch=e.touches[0].clientY},{passive:true});
 article.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientY-touch)>6)detach()},{passive:true});
 article.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.offsetX>=article.clientWidth)detach();
 });
 function key(e){
  if(!session)return false;
  if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key))detach();
  if(e.key==='Escape'){$('#rates').hidden?stop():rateMenu(false);return true}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){step(e.key==='ArrowLeft'?-1:1);return true}
  if(e.key===' '&&!e.target.closest('button,.phrase')){
   e.preventDefault();if(!e.repeat)$('#togglePlay').click();return true;
  }
  return false;
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('pagehide',pause);
 return {stop,pause,rendered,detach,skip,key,settings,get active(){return !!session}};
}
