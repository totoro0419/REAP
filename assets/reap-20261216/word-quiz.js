import {counts,createRound,nextId,gradeRound} from './rounds.js?v=0dc1b99e0497';

const $=q=>document.querySelector(q);
const fmt=new Intl.NumberFormat('ja-JP').format;
const title=dir=>dir==='en'?'英語 → 日本語':'日本語 → 英語';
const lapName=r=>r.complete?'自由復習':'第'+r.number+'周';
const progress=r=>fmt(r.done)+' / '+fmt(r.total)+'問';
const key=dir=>'word-quiz-v1-'+dir;

// Only disambiguate identical Japanese cues in the selected range.
function makeCards(book,glosses,lo,hi,dir){
 const cards=new Map(),duplicates=new Map();
 for(const w of book.slice(lo-1,hi)){
  const meanings=glosses[w.number-1];
  if(dir==='en'){
   cards.set(w.id,{w,prompt:w.headword,answers:meanings});
   continue;
  }
  meanings.forEach((prompt,i)=>{
   const card={w,prompt,answers:[w.headword]};
   cards.set(w.id+':'+i,card);
   if(!duplicates.has(prompt))duplicates.set(prompt,[]);
   duplicates.get(prompt).push(card);
  });
 }
 for(const group of duplicates.values())if(group.length>1){
  for(const card of group){
   const word=card.w.headword;
   let n=1;
   while(n<word.length-1&&group.some(c=>c!==card&&c.w.headword.startsWith(word.slice(0,n))))n++;
   card.hint=word.slice(0,n)+'…';
  }
 }
 return cards;
}

function stats(ids,history,r){
 const {newCount,unsure,passed}=counts(ids,history);
 const total=ids.length,answered=total-newCount;
 const groups=[['passed','合格',passed],['unsure','不安',unsure],['new','未学習',newCount]];
 return '<div class="wordRow"><h2>学習状況</h2><span>解答済み <b>'+fmt(answered)+'</b> / '+fmt(total)+'問</span></div>'+
  '<div class="wordBar" aria-hidden="true">'+groups.map(([id,,n])=>'<i class="'+id+'" style="width:'+100*n/total+'%"></i>').join('')+'</div>'+
  '<div class="wordCounts">'+groups.map(([id,label,n])=>'<div><span><i class="'+id+'"></i>'+label+'</span><b data-count="'+id+'">'+fmt(n)+'</b></div>').join('')+'</div>'+
  '<div class="wordRow wordLap"><strong>'+(r.complete?'全問合格':lapName(r))+'</strong><span>'+(r.complete?'自由復習　':'')+progress(r)+'</span></div>';
}

export function initWordQuiz({books,esc,sound,icon,visit,storage,toast,screen,options}){
 const stage=$('#stage'),card=$('#card'),lap=$('#lap'),undo=$('#undo');
 const book=books.main,limit=book.length;
 let dir=storage.get('word-direction')==='ja'?'ja':'en';
 let glosses,cards,current,previous,state,warning=false;
 const saved={};
 // A second window may advance the same direction while this one is idle.
 window.addEventListener('storage',ev=>{
  for(const d of ['en','ja']){
   if(ev.key!==null&&ev.key!=='reap-'+key(d))continue;
   delete saved[d];
   if(dir!==d||!$('#wordOptions'))continue;
   if(!stage.hidden){
    screen(true);
    toast('別の画面で記録が更新されました。続きから再開できます。');
   }
   previous=current=state=null;
   setup();
  }
 });
 function read(d){
  if(saved[d])return saved[d];
  try{
   const s=JSON.parse(storage.get(key(d)));
   if(s?.history?.items&&s.lo>=1&&s.hi<=limit&&s.lo<=s.hi)return saved[d]=s;
  }catch{}
  return saved[d]={lo:1,hi:limit,history:{turn:0,items:{}}};
 }
 function save(){
  const data=JSON.stringify(state);
  storage.set(key(dir),data);
  if(!warning&&storage.get(key(dir))!==data){
   warning=true;
   toast('学習記録を端末に保存できません。この画面では続けられます。');
  }
 }
 function configure(){
  if(glosses)return setup();
  options.innerHTML='<p class="qMessage" role="status">単語を読み込み中…</p>';
  const loading=options.firstChild;
  import('./word-glosses.js?v=0dc1b99e0497').then(module=>{
   glosses=module.default;
   if(loading.isConnected)setup();
  }).catch(()=>{
   if(!loading.isConnected)return;
   loading.innerHTML='単語を読み込めません。接続を確認してください。<button>再読み込み</button>';
   loading.querySelector('button').onclick=()=>location.reload();
  });
 }
 function setup(){
  options.innerHTML=`<form id="wordOptions">
   <section id="wordStats" aria-live="polite" aria-atomic="true"></section>
   <div class="directions" role="group" aria-label="出題方向">
    <button type="button" id="toJapanese">${title('en')}</button>
    <button type="button" id="toEnglish">${title('ja')}</button>
   </div>
   <div class="wordRow"><strong>出題範囲 <small>Standard</small></strong><button type="button" id="wordAll">全範囲</button></div>
   <div class="bounds"><input name="lo" type="number" inputmode="numeric" required min="1" max="${limit}" aria-label="開始番号">〜<input name="hi" type="number" inputmode="numeric" required min="1" max="${limit}" aria-label="終了番号"></div>
   <p id="wordRule"></p>
   <button type="submit"></button>
  </form>`;
  const form=$('#wordOptions'),{lo,hi}=form.elements,submit=form.querySelector('[type=submit]');
  const selected=read(dir);
  lo.value=selected.lo;hi.value=selected.hi;
  let preview;
  function update(){
   const s=read(dir);
   $('#toJapanese').setAttribute('aria-pressed',dir==='en');
   $('#toEnglish').setAttribute('aria-pressed',dir==='ja');
   $('#wordRule').textContent=(dir==='en'?'全訳語が言えたら○。':'訳語ごとに1問。')+'2回連続正解で合格。';
   hi.setCustomValidity(+hi.value&&+lo.value>+hi.value?'終了番号は開始番号以上にしてください':'');
   submit.disabled=!form.checkValidity();
   if(submit.disabled){
    $('#wordStats').textContent='1〜'+fmt(limit)+'の範囲で開始番号と終了番号を指定してください。';
    submit.textContent='クイズを始める';preview=null;return;
   }
   const deck=makeCards(book,glosses,+lo.value,+hi.value,dir);
   const ids=[...deck.keys()];
   const resume=s.lo===+lo.value&&s.hi===+hi.value&&s.round?.ids?.length===ids.length&&
    s.round.ids.every((id,i)=>ids[i]===id)&&deck.has(nextId(s.round));
   const round=resume?s.round:createRound(ids,s.history);
   preview={deck,round,resume};
   $('#wordStats').innerHTML=stats(ids,s.history,round);
   submit.textContent=round.complete?'自由復習を始める':resume?'続きから再開':'クイズを始める';
  }
  function direction(next){
   if(dir===next)return;
   dir=next;storage.set('word-direction',dir);
   const dest=read(dir);
   if(dest.round){lo.value=dest.lo;hi.value=dest.hi}
   update();
  }
  $('#toJapanese').onclick=()=>direction('en');
  $('#toEnglish').onclick=()=>direction('ja');
  $('#wordAll').onclick=()=>{lo.value=1;hi.value=limit;update()};
  form.oninput=update;
  form.onsubmit=ev=>{
   ev.preventDefault();
   if(!preview)return;
   const {deck,round,resume}=preview;
   const s=read(dir);
   if(!resume||s!==state)previous=null;
   state=s;cards=deck;
   if(!resume)Object.assign(state,{lo:+lo.value,hi:+hi.value,round,shown:false,finished:false});
   state.finished=false;
   screen(false);save();render();
  };
  update();
 }
 function meaning(text){
  // Separate grammatical cues from the gloss without hiding usage information.
  const parts=text.match(/^\(([a-zA-Z][^()]*)\)(.+)$/);
  return parts?'<span class="wordCue">'+esc(parts[1])+'</span> '+esc(parts[2]):esc(text);
 }
 function render(){
  const {round:r,shown,finished}=state;
  const en=dir==='en';
  current=finished?null:{...cards.get(nextId(r)),shown};
  $('#hit').disabled=$('#miss').disabled=!current?.shown;
  undo.disabled=!previous;
  stage.scrollTop=0;
  card.classList.toggle('answer',shown||finished);
  lap.innerHTML='<div class="wordRow"><b>'+title(dir)+'</b><span>'+(finished?'全問合格':lapName(r)+'　'+progress(r))+'</span></div>'+
   '<div class="lapTrack"><i style="width:'+(finished?100:100*r.done/r.total)+'%"></i></div>';
  if(finished){
   card.innerHTML='<div id="wordComplete"><h2>全問合格</h2><p>選んだ範囲の'+fmt(r.ids.length)+'問すべてに、2回連続で正解しました。</p><button id="freeReview">自由復習を始める</button><button id="wordBackSetup">出題設定に戻る</button></div>';
   $('#freeReview').onclick=()=>{state.finished=false;save();render()};
   $('#wordBackSetup').onclick=()=>$('#configure').click();
   $('#freeReview').focus({preventScroll:true});
   return;
  }
  const {w,prompt,answers,hint}=current;
  const detail=shown?'<div class="wordAnswer" lang="'+(en?'ja':'en')+'">'+
   answers.map(a=>'<div>'+(en?meaning(a):esc(a))+'</div>').join('')+'</div>'+
   '<div class="wordActions"><button data-visit aria-label="単語帳で開く">No.'+w.number+'　単語帳'+icon('right')+'</button>'+sound(w.headword)+'</div>':
   '<p class="tap">タップで答えを表示</p>';
  card.innerHTML='<div id="wordFace" tabindex="0" '+(shown?'role="group"':'role="button" aria-description="タップで答えを表示"')+'>'+
   (r.bonus?'<p class="bonus">合格済みの復習</p>':'')+
   '<div class="wordPrompt" lang="'+(en?'en':'ja')+'">'+(en?esc(prompt):meaning(prompt))+'</div>'+
   (hint&&!shown?'<div class="wordHint" lang="en">'+esc(hint)+'</div>':'')+detail+'</div>';
  $('#wordFace').focus({preventScroll:true});
 }
 function reveal(){
  if(!current||state.shown)return;
  state.shown=true;save();render();
 }
 function grade(ok){
  if(!current?.shown)return;
  window.speechSynthesis?.cancel();
  const {round,history}=state,id=nextId(round);
  previous={round:{...round,deck:round.deck.slice()},id,row:history.items[id],turn:history.turn};
  gradeRound(round,history,ok);
  state.finished=!previous.round.complete&&round.complete;
  state.shown=false;
  save();render();
 }
 function revert(){
  if(!previous)return;
  const {round,id,row,turn}=previous;
  state.history.turn=turn;
  if(row)state.history.items[id]=row;
  else delete state.history.items[id];
  Object.assign(state,{round,shown:true,finished:false});
  previous=null;save();render();
 }
 return {configure,reveal,grade,undo:revert,current:()=>current,visitWord(){if(current?.shown)visit(current.w)}};
}
