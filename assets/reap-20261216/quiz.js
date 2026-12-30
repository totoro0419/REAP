import {initWordQuiz} from './word-quiz.js?v=823ef96db58e';
import {lesson} from './catalog.js?v=823ef96db58e';
import {eligible} from './eligible.js?v=823ef96db58e';
import {mask} from './mask.js?v=823ef96db58e';
import {openDraw} from './draw.js?v=823ef96db58e';

const $=s=>document.querySelector(s);
const modes={both:'単語＋語法',word:'単語のみ',usage:'語法のみ'};
export function initQuiz({books,index,esc,sound,icon,visit,storage,toast,reduced}){
 const stage=$('#stage'),card=$('#card'),undo=$('#undo'),hit=$('#hit'),miss=$('#miss');
 const defaults={book:'main',lo:1,hi:books.main.length,initial:true,ja:true,mode:'both'};
 let cfg=defaults;
 try{
  const c=JSON.parse(storage.get('quiz'));
  if(books[c.book]&&modes[c.mode]&&c.lo>=1&&c.hi>=c.lo&&c.hi<=books[c.book].length)cfg=c;
 }catch{}
 let draw,opening,pool,current,plans,previous,serial=0,ignoreUntil=0;
 const warm=new Map();
 function load(w){
  if(warm.has(w.id)){
   const hit=warm.get(w.id);warm.delete(w.id);warm.set(w.id,hit);return hit;
  }
  const job=lesson(index,w).then(data=>{
   const examples=data.examples.map(e=>({...e,holes:mask(data,e)})).filter(e=>e.holes.word.length);
   return {...data,examples};
  }).catch(()=>{if(warm.get(w.id)===job)warm.delete(w.id);return null});
  if(warm.size>=24)warm.delete(warm.keys().next().value);
  warm.set(w.id,job);
  return job;
 }
 function plan(){
  const w=draw.pick(pool,cfg.mode);
  return {w,job:load(w)};
 }
 function prepare(){
  const {w,e}=current;
  plans=[false,true].map(ok=>draw.preview(w,e,cfg.mode,ok,plan));
 }
 function lock(){hit.disabled=miss.disabled=true}
 function message(text){
  card.innerHTML='<div class="qMessage">'+text+'</div>';
  stage.scrollTop=0;
 }
 // Retain a usable subset when connectivity drops, including partially downloaded packs.
 async function available(){
  const paths=new Set();
  try{
   const cache=await caches.open('reap-reader:'+new URL('./',document.baseURI).href+'823ef96db58e');
   for(const req of await cache.keys())paths.add(new URL(req.url).pathname.split('/data/source/')[1]);
  }catch{}
  return pool.filter(w=>{
   if(warm.has(w.id))return true;
   const file=list=>list.findLast(([n])=>n<=w.number)[1];
   return paths.has(file(index[w.book]))&&paths.has(file(index.core[w.book]))&&
    (!index.usage[w.id]||paths.has('usage/'+w.book+'.json')&&index.usage[w.id].every(f=>paths.has('usage-links/'+f)));
  });
 }
 async function next(planned){
  const token=++serial;
  lock();current=null;
  const timer=setTimeout(()=>{if(token===serial)message('読み込み中…')},130);
  try{
   let candidates=pool,failed=false;
   while(candidates.length&&token===serial){
    const w=planned?.w||draw.pick(candidates,cfg.mode);
    const data=await Promise.race([planned?.job||load(w),new Promise(resolve=>setTimeout(resolve,6000,null))]);
    planned=null;
    if(token!==serial)return;
    const examples=data?.examples.filter(e=>cfg.mode!=='usage'||e.holes.usage.length);
    if(examples?.length){
     current={w:data,e:draw.example(examples,data,cfg.mode),shown:false};
     render();prepare();return;
    }
    if(!data&&!failed){failed=true;candidates=await available()}
    candidates=candidates.filter(x=>x.id!==w.id);
   }
   if(token!==serial)return;
   message(failed?'教材を取得できません。接続を確認してください。<button id="qRetry">再読み込み</button>':
    'この範囲に出題できる例文がありません。<button id="qEdit">出題設定を変更</button>');
  }finally{clearTimeout(timer)}
 }
 const setup=$('#setup'),options=$('#quizOptions');
 const words=initWordQuiz({books,esc,sound,icon,visit,storage,toast,screen,options});
 let wordMode=storage.get('quiz-kind')==='word';
 const active=()=>wordMode?words.current():current;
 function choose(isWord){
  wordMode=isWord;
  storage.set('quiz-kind',isWord?'word':'example');
  configure();
 }
 $('#wordKind').onclick=()=>choose(true);
 $('#exampleKind').onclick=()=>choose(false);
 let paused;
 try{paused=JSON.parse(storage.get('quiz-pause'))}catch{}
 function start(){
  if(!setup.hidden&&!options.firstChild)configure();
 }
 function screen(setting){
  setup.hidden=!setting;
  $('#lap').hidden=setting||!wordMode;
  stage.classList.toggle('wordStage',!setting&&wordMode);
  if(!setting&&!wordMode)undo.disabled=!previous;
  stage.hidden=$('#grades').hidden=setting;
  $('#configure').hidden=setting||$('#quiz').hidden;
 }
 function pause(){
  cancel();window.speechSynthesis?.cancel();serial++;
  if(wordMode)return configure();
  if(current){
   const {w,e,shown}=current;
   paused={id:w.id,key:e.key,en:e.en,shown,scroll:stage.scrollTop};
   storage.set('quiz-pause',JSON.stringify(paused));
  }
  configure();
 }
 async function play(changed){
  if(changed){
   previous=current=paused=null;undo.disabled=true;
   storage.set('quiz-pause','null');
  }
  screen(false);
  if(current){
   render(paused?.scroll||0);
   return;
  }
  const token=++serial;
  message('読み込み中…');
  opening??=openDraw(toast);
  draw=await opening;
  if(token!==serial)return;
  const ids=new Set(eligible[cfg.book]);
  pool=books[cfg.book].slice(cfg.lo-1,cfg.hi).filter(w=>cfg.mode!=='usage'||ids.has(w.number));
  const item=pool.find(w=>w.id===paused?.id);
  if(item){
   const w=await Promise.race([load(item),new Promise(resolve=>setTimeout(resolve,6000,null))]);
   if(token!==serial)return;
   if(!w)return message('中断した問題を読み込めません。<button id="qRetry">再読み込み</button>');
   const e=w.examples.find(e=>e.key===paused.key&&e.en===paused.en);
   if(e&&(cfg.mode!=='usage'||e.holes.usage.length)){
    current={w,e,shown:paused.shown};render(paused.scroll);prepare();return;
   }
  }
  next();
 }
 function sentence(e,shown){
  const word=e.holes.word;
  const parts=[...word,...(cfg.mode==='word'?[]:e.holes.usage)].sort((a,b)=>a[0]-b[0]);
  let html='',end=0;
  for(const part of parts){
   const [a,b]=part,head=word.includes(part),hide=!head||cfg.mode!=='usage';
   const value=e.en.slice(a,b);
   html+=esc(e.en.slice(end,a));
   if(hide){
    const first=head&&cfg.initial&&value.length>1?value[0]:'';
    const width=Math.max(2.1,Math.min(11,value.length*.54));
    html+='<span class="blank" style="min-width:'+width+'em">'+(shown?
     (head?'<a href="#word" data-visit>'+esc(value)+'</a>':esc(value)):esc(first))+'</span>';
   }else html+=shown?'<a href="#word" data-visit>'+esc(value)+'</a>':esc(value);
   end=b;
  }
  return html+esc(e.en.slice(end));
 }
 function render(scroll=0){
  const {w,e,shown}=current;
  let detail='';
  if(shown){
   const core=w.cores.find(c=>c.id===e.core);
   detail='<div id="explain"><div class="termline"><button class="term" data-visit>'+esc(w.headword)+icon('right')+'</button>'+sound(w.headword)+
    '</div><div class="core"><h2>'+esc(core?.image)+'</h2></div><p class="meaning">'+esc(e.interpretation)+' <strong>→ '+esc(e.gloss)+'</strong></p>'+
    (e.usageNote?'<p class="note">'+esc(e.usageNote)+'</p>':'')+
    e.patterns.map(({info:p})=>'<div class="usage"><b>'+esc(p.pattern)+'</b><strong>'+esc(p.meaning)+'</strong><p>'+esc(p.explanation)+'</p></div>').join('')+'</div>';
  }
  card.classList.toggle('answer',shown);
  card.innerHTML='<div id="question" '+(shown?'':'tabindex="0" role="button" aria-label="答えを表示"')+'><div lang="en" id="english">'+sentence(e,shown)+'</div>'+
   (shown||cfg.ja?'<div class="ja">'+esc(e.ja)+'</div>':'')+
   (shown?sound(e.en):'<div class="tap">タップで答えを表示</div>')+'</div>'+detail;
  stage.scrollTop=scroll;
  hit.disabled=miss.disabled=!shown;
  if(!reduced.matches)(shown?$('#explain'):card).animate([{opacity:.25,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:130});
 }
 function reveal(){
  if(wordMode){words.reveal();return}
  if(!current||current.shown||performance.now()<ignoreUntil)return;
  current.shown=true;render(stage.scrollTop);
 }
 function grade(ok){
  if(wordMode)return words.grade(ok);
  if(!current?.shown||hit.disabled)return;
  const {w,e}=current;
  lock();window.speechSynthesis?.cancel();
  if(paused){paused=null;storage.set('quiz-pause','null')}
  previous={current,scroll:stage.scrollTop,revert:draw.grade(w,e,cfg.mode,ok)};
  undo.disabled=false;
  ignoreUntil=performance.now()+230;
  next(plans[+ok]);
 }
 hit.onclick=()=>grade(true);miss.onclick=()=>grade(false);
 undo.onclick=()=>{
  if(wordMode)return words.undo();
  if(!previous)return;
  serial++;previous.revert();current=previous.current;
  render(previous.scroll);prepare();previous=null;undo.disabled=true;
 };
 // On touchscreens the first tap after a fast swipe can lose its click.
 // Each of these actions disables its own button before a native click can follow.
 for(const button of [undo,hit,miss,$('#configure')]){
  let press;
  button.addEventListener('pointerdown',ev=>{
   press=wordMode&&ev.isPrimary&&ev.pointerType==='touch'&&!button.disabled?ev:null;
  });
  button.addEventListener('pointercancel',()=>press=null);
  button.addEventListener('pointerup',ev=>{
   const start=press;press=null;
   if(start?.pointerId===ev.pointerId&&Math.hypot(ev.clientX-start.clientX,ev.clientY-start.clientY)<10){
    button.click();
   }
  });
 }
 stage.onclick=ev=>{
  if(wordMode&&performance.now()<ignoreUntil&&!ev.target.closest('button'))return;
  if(wordMode&&ev.target.closest('button')){
   if(ev.target.closest('[data-visit]'))words.visitWord();
   return;
  }
  if(ev.target.closest('[data-visit]')){
   ev.preventDefault();if(current?.shown&&(ev.target.closest('.term')||performance.now()>=ignoreUntil))visit(current.w,current.e.key);return;
  }
  if(ev.target.closest('#qEdit'))return configure();
  if(ev.target.closest('#qRetry'))return play(false);
  if(!ev.target.closest('button,a'))reveal();
 };
 $('#quiz').addEventListener('keydown',ev=>{
  if(!wordMode||!setup.hidden||ev.altKey||ev.ctrlKey||ev.metaKey||ev.isComposing)return;
  if(ev.key==='Escape'){pause();return}
  if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){
   ev.preventDefault();if(!ev.repeat)grade(ev.key==='ArrowRight');
  }
  if(['Enter',' '].includes(ev.key)&&!ev.target.closest('button')){
   ev.preventDefault();if(!ev.repeat)reveal();
  }
 });
 stage.onkeydown=ev=>{
  if(wordMode)return;
  if(ev.target.id==='question'&&['Enter',' '].includes(ev.key)){ev.preventDefault();reveal()}
 };
 let drag,tap;
 function cancel(){
  tap=drag=null;card.style.transform='';stage.style.background='';card.classList.remove('moving');
 }
 stage.onpointerdown=ev=>{
  if(!ev.isPrimary||ev.button!==0)return cancel();
  const current=active();
  if(wordMode)ignoreUntil=0;
  if(wordMode&&ev.target.closest('button'))return;
  if(current&&!current.shown&&ev.pointerType==='touch'){
   tap={id:ev.pointerId,x:ev.clientX,y:ev.clientY,current};return;
  }
  if(!current?.shown||ev.target.closest('button')||getSelection()?.toString())return;
  drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,t:ev.timeStamp,current};
 };
 stage.onpointermove=ev=>{
  if(drag?.id!==ev.pointerId)return;
  const x=ev.clientX-drag.x,y=ev.clientY-drag.y;
  if(!drag.horizontal){
   if(Math.hypot(x,y)<9)return;
   if(Math.abs(x)<1.6*Math.abs(y))return cancel();
   drag.horizontal=true;stage.setPointerCapture(ev.pointerId);card.classList.add('moving');
  }
  card.style.transform='translate3d('+x+'px,0,0)';
  stage.style.background='rgba('+(x>0?'24,168,92':'222,64,66')+','+Math.min(.16,Math.abs(x)/850)+')';
 };
 stage.onpointercancel=cancel;
 stage.onlostpointercapture=ev=>{if(ev.target===stage)cancel()};
 stage.onpointerup=ev=>{
  if(tap?.id===ev.pointerId){
   if(tap.current===active()&&Math.hypot(ev.clientX-tap.x,ev.clientY-tap.y)<10){
    reveal();ignoreUntil=performance.now()+140;
   }
   tap=null;return;
  }
  if(drag?.id!==ev.pointerId)return;
  const x=ev.clientX-drag.x,dx=Math.abs(x),speed=dx/Math.max(1,ev.timeStamp-drag.t);
  const done=drag.horizontal&&drag.current===active()&&(dx>=Math.min(106,innerWidth*.23)||dx>38&&speed>.58);
  if(drag.horizontal)ignoreUntil=performance.now()+150;
  cancel();if(done)grade(x>0);
 };
 $('#configure').onclick=pause;
 function configure(){
  screen(true);
  $('#wordKind').setAttribute('aria-pressed',wordMode);
  $('#exampleKind').setAttribute('aria-pressed',!wordMode);
  setup.scrollTop=0;
  ignoreUntil=0;
  if(wordMode)return words.configure();
  options.innerHTML=`<form id="options">
   <h2>出題設定</h2>
   <label>単語帳<select name="book"><option value="main">Standard</option><option value="basic">Basic</option></select></label>
   <div class="rangeTitle">出題範囲<button type="button" id="all">全範囲</button></div>
   <div class="bounds"><input name="lo" type="number" inputmode="numeric" required min="1" aria-label="開始番号">〜<input name="hi" type="number" inputmode="numeric" required min="1" aria-label="終了番号"></div>
   <label>穴埋め<select name="mode">${Object.entries(modes).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')}</select></label>
   <label>頭文字を表示<input type="checkbox" name="initial"></label>
   <label>和訳を表示<input type="checkbox" name="ja"></label>
   <button type="submit"></button></form>`;
  const form=$('#options'),{book,mode,lo,hi,initial,ja}=form.elements;
  const changed=()=>cfg.book!==book.value||cfg.mode!==mode.value||cfg.lo!==+lo.value||cfg.hi!==+hi.value;
  function update(){
   hi.setCustomValidity('');
   initial.disabled=mode.value==='usage';
   form.querySelector('[type=submit]').textContent=paused&&!changed()?'続きから再開':'クイズを始める';
  }
  book.value=cfg.book;mode.value=cfg.mode;initial.checked=cfg.initial;ja.checked=cfg.ja;
  const full=()=>{lo.max=hi.max=hi.value=books[book.value].length;lo.value=1;update()};
  full();lo.value=cfg.lo;hi.value=cfg.hi;update();
  $('#all').onclick=book.onchange=full;
  form.oninput=update;
  form.onsubmit=ev=>{
   ev.preventDefault();
   if(+lo.value>+hi.value){hi.setCustomValidity('終了番号は開始番号以上にしてください');hi.reportValidity();return}
   const restart=changed();
   cfg={book:book.value,mode:mode.value,lo:+lo.value,hi:+hi.value,initial:initial.checked,ja:ja.checked};
   storage.set('quiz',JSON.stringify(cfg));
   play(restart);
  };
  setup.scrollTop=0;
 }
 return {start};
}
