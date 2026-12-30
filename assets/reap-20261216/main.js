import {initCoreView} from './core-view.js?v=c75d752818aa';
import {initPlayback} from './playback.js?v=c75d752818aa';
import {initQuiz} from './quiz.js?v=c75d752818aa';
import {settings,startPWA} from './offline.js?v=c75d752818aa';
import {renderRelated} from './related.js?v=c75d752818aa';
import {catalog,readLesson,readRelated,focusPage} from './catalog.js?v=c75d752818aa';
const $=s=>document.querySelector(s);
const list=$('#list'),article=$('article'),search=$('#search'),range=$('#range'),dialog=$('dialog');
const wide=matchMedia('(min-width: 860px)');
const paths={
 index:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 settings:'M4 7h6m4 0h6M4 17h2m4 0h10M10 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',

 sound:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
 edit:'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(4,'0');
const name=b=>b==='basic'?'Basic':'Standard';
const sound=t=>'<button class="sound" data-say="'+esc(t)+'" aria-label="読み上げ '+esc(t)+'">'+icon('sound')+'</button>';
const storage={get(k){try{return localStorage.getItem('reap-'+k)}catch{}},set(k,v){try{localStorage.setItem('reap-'+k,v)}catch{}}};
const themes=[
 ['green','緑','#086849'],['blue','青','#235eac'],['purple','紫','#7241a6'],
 ['rose','ローズ','#ad365e'],['amber','琥珀','#94500b'],['slate','グレー','#475569']
];
function applyTheme(id){
 const [key,,color]=themes.find(t=>t[0]===id)||themes[0];
 const root=document.documentElement;
 root.dataset.theme=key;
 root.style.setProperty('--green',color);
}
applyTheme(storage.get('theme'));
function openSettings(){
 player?.pause();
 settings(dialog,index,books);
 const choices=themes.map(([id,label,color])=>
  '<label><input type="radio" name="theme" value="'+id+'"'+(document.documentElement.dataset.theme===id?' checked':'')+'><span style="--sample:'+color+'">'+label+'</span></label>'
 ).join('');
 $('#sheet').insertAdjacentHTML('afterbegin','<fieldset id="themes"><legend>テーマ色</legend>'+choices+'</fieldset>');
 $('#themes').onchange=e=>{applyTheme(e.target.value);storage.set('theme',e.target.value)};
 if(number){
  const play=document.createElement('button');
  play.textContent='連続再生の設定';
  play.onclick=()=>{dialog.close();player.settings()};
  $('#sheet').prepend(play);
 }
 $('#sheet').scrollTop=0;
}
const books={main:[],basic:[]},views={main:{q:'',y:0},basic:{q:'',y:0}};
let player,book,number,index,current,filtered=[],epoch=0,timer;
const words=()=>books[book];
const last=()=>Number(storage.get('last-'+book))||1;
const notice=$('#toast');
let drag;
function dismiss(){
 clearTimeout(timer);drag=null;notice.hidden=true;notice.style.translate='';
 notice.replaceChildren();
}
function toast(text,undo){
 dismiss();
 const label=document.createElement('span');
 label.textContent=text;
 notice.append(label);
 function control(title,action){
  const b=document.createElement('button');
  b.textContent=title;
  b.onclick=()=>{dismiss();action?.()};
  notice.append(b);
  return b;
 }
 if(undo)control('元に戻す',undo);
 control('×').setAttribute('aria-label','通知を閉じる');
 notice.hidden=false;
 timer=setTimeout(dismiss,undo?6000:3500);
}
notice.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 clearTimeout(timer);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 e.target.setPointerCapture(e.pointerId);
};
notice.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(dx)>8)drag.moved=true;
 notice.style.translate=dx+'px';
};
notice.onpointerup=notice.onpointercancel=e=>{
 if(e.pointerId!==drag?.id)return;
 const dx=Math.abs(e.clientX-drag.x);
 if(e.type==='pointerup'&&dx>=42&&dx>Math.abs(e.clientY-drag.y))return dismiss();
 // A short drag ending on Undo must not activate the button.
 if(drag.moved||dx>8){
  const block=ev=>ev.stopImmediatePropagation();
  notice.addEventListener('click',block,true);
  setTimeout(()=>notice.removeEventListener('click',block,true),300);
 }
 drag=null;notice.style.translate='';timer=setTimeout(dismiss,3500);
};

const colors={red:'赤',blue:'青',yellow:'黄'};
const keys=Object.keys(colors);
const marks={};
function loadMarks(){
 let saved;
 try{saved=JSON.parse(storage.get('bookmarks'))}catch{}
 for(const c of keys){
  const id=saved?.[c];
  marks[c]=typeof id==='string'&&/^(main|basic):[1-9]\d*$/.test(id)&&markedWord(id)?id:null;
 }
}
function markedWord(id){
 if(!id)return;
 const [b,n]=id.split(':');
 return books[b][n-1];
}
function ribbon(c){
 return '<svg class="ribbon '+(c||'')+'" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17L5 22Z"/></svg>';
}
function refreshMarks(){
 const here=keys.filter(c=>marks[c]===book+':'+number);
 const btn=$('#bar .marks');
 btn.innerHTML=here.map(ribbon).join('')||ribbon();
 btn.setAttribute('aria-label','しおり'+here.map(c=>' '+colors[c]).join(''));
 list.querySelectorAll('.flags').forEach(el=>el.remove());
 const ticks=$('#ticks');
 ticks.replaceChildren();
 const points=[];
 for(const c of keys){
  const w=markedWord(marks[c]);
  if(!w||w.book!==book)continue;
  const row=$('#r'+w.number+' button');
  if(row){
   if(!row.querySelector('.flags'))row.insertAdjacentHTML('beforeend','<span class="flags"></span>');
   row.querySelector('.flags').insertAdjacentHTML('beforeend',ribbon(c));
  }
  const p=(w.number-1)/(words().length-1);
  const level=points.filter(x=>Math.abs(x-p)<.05).length;
  points.push(p);
  ticks.insertAdjacentHTML('beforeend','<i class="'+c+'" style="left:'+100*p+'%;bottom:'+level*4+'px"></i>');
 }
}
function saveMark(c,id){
 marks[c]=id;
 const json=JSON.stringify(marks);
 storage.set('bookmarks',json);
 refreshMarks();
 if(storage.get('bookmarks')!==json){
  toast('端末に保存できません。今回のみ反映します');
  return false;
 }
 return true;
}
function openMarks(detail){
 player?.pause();
 const here=detail&&number?book+':'+number:null;
 $('dialog strong').textContent='しおり';
 $('#sheet').innerHTML='<div class="markSheet">'+keys.map(c=>{
  const w=markedWord(marks[c]);
  const same=w&&here===marks[c];
  const remove=!here||same;
  const action=remove?'外す':w?'ここに移す':'ここに挟む';
  return '<div class="markRow"><button class="destination" data-go="'+c+'" '+(w?'':'disabled')+'>'+ribbon(c)+
   '<span><b>'+esc(w?.headword||'未設定')+'</b><small>'+colors[c]+(w?' · '+name(w.book)+' '+w.number:'')+(same?' · 現在地':'')+'</small></span></button>'+
   (w||here?'<button class="place" data-place="'+c+'" aria-label="'+colors[c]+'のしおりを'+action+'">'+action+'</button>':'')+'</div>';
 }).join('')+'</div>';
 for(const b of dialog.querySelectorAll('[data-go]'))b.onclick=()=>{
  const w=markedWord(marks[b.dataset.go]);
  dialog.close();
  if(w&&!(w.book===book&&w.number===number))route(w.book,w.number);
 };
 for(const b of dialog.querySelectorAll('[data-place]'))b.onclick=()=>{
  const c=b.dataset.place,old=marks[c],next=here===old?null:here;
  dialog.close();
  if(saveMark(c,next))toast(colors[c]+'のしおりを'+(!next?'外しました':old?'移動しました':'挟みました'),()=>saveMark(c,old));
 };
 dialog.showModal();$('#sheet').scrollTop=0;
}
function resume(){
 const w=words()[last()-1];
 $('#resume').hidden=!w||!storage.get('last-'+book);
 if(w)$('#resume').innerHTML='続きから　'+esc(w.headword)+icon('right');
}
function rows(){
 const q=search.value.trim().toLowerCase();
 filtered=words().filter(w=>/^\d+$/.test(q)?w.number===+q:w.headword.toLowerCase().includes(q));
 list.innerHTML=filtered.map(w=>'<div class="row" id="r'+w.number+'"><button data-n="'+w.number+'"><small>'+pad(w.number)+'</small><b lang="en">'+esc(w.headword)+'</b></button>'+sound(w.headword)+'</div>').join('')||'<p>該当する単語がありません</p>';
 highlight();refreshMarks();
}
function highlight(){
 $('.active')?.classList.remove('active');
 $('#r'+number)?.classList.add('active');
}
let originBook;
function snapshot(){
 return {...history.state,scroll:article.scrollTop,originBook};
}
function route(b,n,mode='pushState',state={}){
 if(!books[b])return;
 if(!state.playback)player?.stop();
 if(mode==='pushState')history.replaceState(snapshot(),'',number?'#/'+book+'/'+number:'#/'+book);
 const previous=number;
 const changed=book!==b;
 if(book&&changed&&(!number||wide.matches))views[book]={q:search.value,y:list.scrollTop};
 originBook=state.originBook||b;
 book=b;
 number=n?Math.max(1,Math.min(words().length,n)):null;
 if(mode)history[mode]({originBook,canReturn:mode==='pushState'||!!history.state?.canReturn},'','#/'+b+(number?'/'+number:''));
 $('#return').disabled=!history.state?.canReturn;
 if(!number&&wide.matches){
  number=words()[last()-1]?last():1;
  history.replaceState(history.state,'','#/'+book+'/'+number);
 }
 storage.set('book',b);
 document.body.classList.toggle('reading',!!number);
 if(changed){
  search.value=views[b].q;
  document.querySelectorAll('[data-book]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.book===b));
  rows();list.scrollTop=views[b].y;
 }
 if(!changed)refreshMarks();
 highlight();resume();
 if(!state.playback){dialog.close();window.speechSynthesis?.cancel()}
 epoch++;
 if(number){
  if(wide.matches)$('#r'+number)?.scrollIntoView({block:'nearest'});
  return show(words()[number-1],epoch,state.scroll,changed||!previous?0:Math.sign(number-previous),state.exampleKey);
 }else{
  focusPage(index,words(),null);
  document.title='REAP｜'+name(book);
  if(!changed)list.scrollTop=views[b].y;
 }
}
function openWord(n){
 if(!number||wide.matches)views[book]={q:search.value,y:list.scrollTop};
 const fromList=!number||$('aside').matches(':focus-within');
 search.blur();route(book,n,number===n?'replaceState':'pushState',fromList?{}:{originBook});
}
let quiz,core;
function tab(mode,save=true){
 player?.pause();
 dialog.close();window.speechSynthesis?.cancel();
 if(!$('#coreView').hidden&&mode!=='core')core.leave();
 for(const [key,selector] of [['reader','#reader'],['quiz','#quiz'],['core','#coreView']]){
  $(selector).hidden=key!==mode;
  $('#'+key+'Tab').setAttribute('aria-pressed',key===mode);
 }
 $('#configure').hidden=mode!=='quiz'||!$('#setup').hidden;
 if(save)history.replaceState({...history.state,quiz:mode==='quiz',core:mode==='core'},'');
 if(mode==='quiz')quiz.start();
 if(mode==='core')core.start(book,number,!save);
}
function visit(w,key){
 tab('reader',false);
 route(w.book,w.number,'pushState',{exampleKey:key});
}
function parse(){
 player?.stop();
 const mode=history.state?.core?'core':history.state?.quiz?'quiz':'reader';
 tab('reader',false);
 if(mode!=='reader')queueMicrotask(()=>tab(mode,false));
 const m=location.hash.match(/^#\/(main|basic)(?:\/(\d+))?/);
 if(m&&+m[2]===number&&m[1]===book&&current&&history.state?.scroll!=null){
  dialog.close();article.scrollTop=history.state.scroll;$('#return').disabled=!history.state.canReturn;return;
 }
 route(m?.[1]||(storage.get('book')==='basic'?'basic':'main'),+m?.[2],null,history.state||{});
}
function back(){
 if(wide.matches){search.focus();return}
 route(originBook,null,'replaceState');
}
function marked(text,head,e,i){
 const h=head.toLowerCase(),forms=new Set([h,h+'s',h+'ed',h+'ing',h+'es',h+'d']);
 if(h.endsWith('e'))forms.add(h.slice(0,-1)+'ing');
 if(h.endsWith('y'))for(const s of ['ies','ied'])forms.add(h.slice(0,-1)+s);
 if(/[aeiou][bdfgmnprst]$/.test(h))for(const s of ['ed','ing'])forms.add(h+h.at(-1)+s);
 if(h.length<3||['preposition','pronoun','conjunction','definite article','indefinite article','adverb'].includes(e.pos)){forms.clear();forms.add(h)}
 const irregular={be:'is are am was were been being',have:'has had',do:'did done',go:'went gone',take:'took taken',get:'got gotten',make:'made',give:'gave given',see:'saw seen',say:'said',think:'thought',come:'came',write:'wrote written',know:'knew known',find:'found',buy:'bought',teach:'taught',bring:'brought',feel:'felt',pay:'paid',tell:'told',leave:'left'};
 irregular[h]?.split(' ').forEach(s=>forms.add(s));
 const render=t=>t.split(/([a-z]+(?:-[a-z]+)*)/i).map(s=>forms.has(s.toLowerCase())?'<mark>'+esc(s)+'</mark>':esc(s)).join('');
 const cuts=[...new Set([0,text.length,...e.patterns.flatMap(p=>p.ranges.flat())])].sort((a,b)=>a-b);
 return cuts.slice(1).map((end,k)=>{
  const start=cuts[k],body=render(text.slice(start,end));
  const ids=e.patterns.flatMap((p,j)=>p.ranges.some(([a,b])=>a<=start&&end<=b)?[j]:[]);
  if(!ids.length)return body;
  return '<span role="button" tabindex="0" class="phrase" aria-expanded="false" aria-controls="usage'+i+'" data-ids="'+ids.join(',')+'" data-example="'+i+'">'+body+'</span>';
 }).join('');
}
function toggleUsage(el){
 const i=el.dataset.example,box=document.getElementById('usage'+i);
 const open=el.getAttribute('aria-expanded')!=='true';
 for(const part of el.closest('.sentence').querySelectorAll('.phrase')){
  part.setAttribute('aria-expanded',String(open&&part.dataset.ids===el.dataset.ids));
 }
 box.hidden=!open;
 if(!open)return;
 box.innerHTML=el.dataset.ids.split(',').map(j=>{
  const {pattern,meaning,explanation}=current.examples[i].patterns[j].info;
  return '<div><b lang="en">'+esc(pattern)+'</b><strong>'+esc(meaning)+'</strong><p>'+esc(explanation)+'</p></div>';
 }).join('');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  box.animate([{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'});
}
article.addEventListener('keydown',ev=>{
 const el=ev.target.closest('.phrase');
 if(el&&['Enter',' '].includes(ev.key)){ev.preventDefault();if(!ev.repeat)toggleUsage(el)}
});
function coreHTML(c,i){
 const parts=c.origin.parts.map(p=>'<b>'+esc(p.form)+'</b>（'+esc(p.meaning)+'）').join(' ＋ ');
 const origin='<div>'+parts+'<br>→ '+esc(c.origin.meaning)+'</div>';
 const detail=c.origin.detail?'<p class="history">'+esc(c.origin.detail)+'</p>':'';
 return '<section class="core"><h2>'+esc(c.image)+'</h2><div class="origin">'+origin+(c.bridge?'<p>'+esc(c.bridge)+'</p>':'')+'</div>'+detail+'</section>';
}
function example(e,i){
 const c=current.cores.find(c=>c.id===e.core);
 const note=[e.usageNote].filter(Boolean).map(t=>'<p class="note">'+esc(t)+'</p>').join('');
 const hint=[current.cores.length>1&&c?.image,e.usage].filter(Boolean).join(' · ');
 const head=typeof e.derivedForm==='string'&&e.derivedForm||current.headword;
 const content='<div class="sentence"><div lang="en">'+marked(e.en,head,e,i)+'</div>'+sound(e.en)+'</div>'+
 (e.patterns.length?'<div hidden class="usage" id="usage'+i+'"></div>':'')+
 (hint?'<div class="context">'+esc(hint)+'</div>':'')+
 (e.gloss?'<div class="meaning">'+esc(e.interpretation)+' <strong>→ '+esc(e.gloss)+'</strong></div>':'')+
 note+'<div class="ja" lang="ja" id="ja'+i+'">'+esc(e.ja)+'</div>';
 return '<section id="ex'+i+'" class="example">'+content+'</section>';
}
function follow(to){
 const [b,n]=to.split(':');
 route(b,+n,'pushState',{originBook});
}
async function appendRelated(w,id,scroll=0){
 const panel=$('#related');
 panel.textContent='読み込み中…';
 try{
  const data=await readRelated(w);
  if(epoch!==id)return;
  panel.innerHTML=renderRelated(data,{esc,sound,icon});
  panel.dataset.ready='1';
  player?.rendered();
  if(scroll)article.scrollTop=scroll;
 }catch{
  if(epoch===id)panel.innerHTML='<button id="retryRelated">関連語を再読み込み</button>';
 }
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let pageMotion;
async function show(w,id,scroll,direction,exampleKey){
 pageMotion?.cancel();
 const preload=focusPage(index,words(),number);
 current=null;article.scrollTop=0;
 const heading=name(book)+'   /   '+pad(number);
 $('#location').textContent=heading;
 article.onscroll=()=>{$('#location').textContent=article.scrollTop>85?w.headword+'  ·  '+pad(w.number):heading};
 $('#jumpIndex').disabled=true;
 $('#prev').disabled=number===1;$('#next').disabled=number===words().length;
 range.max=words().length;range.value=number;slider(false);
 $('#jump').innerHTML=number+' / '+words().length+icon('edit');
 document.title=w.headword+' · REAP';
 article.innerHTML='<div class="title"><h1 lang="en">'+esc(w.headword)+'</h1>'+sound(w.headword)+'</div><div id="body">読み込み中…</div>';
 try{
  const data=await readLesson(index,w);
  if(epoch!==id)return;
  current=data;storage.set('last-'+book,number);resume();
  $('#body').innerHTML=current.cores.map(coreHTML).join('')+
   (current.examples.length?'<section id="examples"><h2>例文 <small>'+current.examples.length+'</small></h2>'+current.examples.map(example).join('')+'</section>':'')+
   '<div id="related"></div>';
  $('#jumpIndex').disabled=false;
  if(!reduced.matches&&scroll==null){
   pageMotion=article.animate([
    {opacity:.72,transform:direction?'translateX('+direction*14+'px)':'translateY(6px)'},
    {opacity:1,transform:'none'}
   ],{duration:165,easing:'cubic-bezier(.2,.75,.25,1)'});
  }
  if(exampleKey){
   const target=$('#ex'+current.examples.findIndex(e=>e.key===exampleKey));
   target?.scrollIntoView({block:'center'});
   if(target&&!reduced.matches)target.animate([{background:'var(--pale)'},{background:'var(--pale)'},{background:'transparent'}],{duration:1550});
  }
  player?.rendered();
  preload();
  await appendRelated(w,id,scroll);
 }catch(err){
  if(epoch===id)$('#body').innerHTML='教材を読み込めませんでした。<button id="retry">再読み込み</button>';
  console.error(err);
 }
}
function sheet(jump){
 player?.pause();
 if(!jump&&!current)return;
 $('dialog strong').textContent=jump?'番号で移動':current.headword+' の索引';
 $('#sheet').innerHTML=jump?'<form><input aria-label="番号" type="number" inputmode="numeric" min="1" max="'+words().length+'" required placeholder="1〜'+words().length+'"><button>移動</button></form>':
 '<button data-link="top">先頭に戻る</button>'+current.examples.map((e,i)=>'<button data-link="ex'+i+'">'+esc(e.gloss||e.en)+'</button>').join('')+[...document.querySelectorAll('.group')].map(el=>'<button data-link="'+el.id+'">'+esc(el.querySelector('h2').textContent)+'</button>').join('');
 dialog.showModal();$('#sheet').scrollTop=0;
 if(jump){$('#sheet form input').focus();$('#sheet form').onsubmit=e=>{e.preventDefault();openWord(+$('#sheet form input').value)}}
}
function slider(preview){
 range.style.setProperty('--fill',100*(range.value-1)/(range.max-1)+'%');
 $('output').hidden=!preview;
 $('output').textContent=range.value+'　'+words()[range.value-1].headword;
}
function speak(t){
 if(!window.speechSynthesis)return toast('この端末では読み上げが使えません');
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';
 u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('英語の音声を再生できませんでした')};
 speechSynthesis.speak(u);
}
const actions={return:()=>{if(history.state?.canReturn)history.back()},resume:()=>openWord(last()),prev:()=>openWord(number-1),next:()=>openWord(number+1),back,jump:()=>sheet(true),jumpIndex:()=>sheet(false),close:()=>dialog.close(),retry:()=>openWord(number)};
document.onclick=e=>{
 const phrase=e.target.closest('.phrase');
 if(phrase)return toggleUsage(phrase);
 const b=e.target.closest('button');
 if(!b){if(e.target===dialog)dialog.close();return}
 const {say,n,book:dest,link}=b.dataset;
 if(b.matches('.settings'))return openSettings();
 if(say){player?.pause();speak(say)}
 else if(b.dataset.to)follow(b.dataset.to);
 else if(b.id==='retryRelated')appendRelated(words()[number-1],epoch);
 else if(n)openWord(+n);
 else if(dest&&dest!==book&&index)route(dest,null);
 else if(link){
  dialog.close();
  player?.detach();
  const previous=snapshot();
  if(link==='top')article.scrollTop=0;else $('#'+link).scrollIntoView({block:'start'});
  if(previous.scroll!==article.scrollTop){
   history.replaceState(previous,'','#/'+book+'/'+number);
   history.pushState({...snapshot(),canReturn:true},'');
   $('#return').disabled=false;
  }
 }
 else actions[b.id]?.();
};
search.oninput=()=>{list.scrollTop=0;rows()};
search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&filtered.length)openWord((filtered.find(w=>w.headword.toLowerCase()===search.value.trim().toLowerCase())||filtered[0]).number)};
range.oninput=()=>slider(true);range.onchange=()=>openWord(+range.value);
range.onpointerup=()=>slider(false);range.onpointercancel=()=>{range.value=number;slider(false)};
document.onkeydown=e=>{
 if($('#reader').hidden||!number||document.querySelector('dialog[open]')||e.target.matches('input')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(player?.key(e))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')openWord(number+(e.key==='ArrowLeft'?-1:1));
 if(e.key==='Escape')back();
};
let start;
article.ontouchstart=e=>{const t=e.touches[0];start=e.touches.length===1&&t.clientX>28&&t.clientX<innerWidth-28?[t.clientX,t.clientY,Date.now()]:null};
article.ontouchcancel=()=>start=null;
article.ontouchend=e=>{
 if(!start||getSelection().toString())return;
 const t=e.changedTouches[0],x=t.clientX-start[0],y=t.clientY-start[1];
 if(Math.abs(x)>85&&Math.abs(x)>3*Math.abs(y)&&Date.now()-start[2]<550){
  if(player?.active)player.skip(x<0?1:-1);
  else openWord(number+(x<0?1:-1));
 }
 start=null;
};
for(const [id,k] of [['#prev','left'],['#return','left'],['#back','list'],['#jumpIndex','index'],['#find','search']])$(id).insertAdjacentHTML('afterbegin',icon(k));
for(const b of document.querySelectorAll('.settings'))b.innerHTML=icon('settings');
for(const b of [$('#back'),$('#jumpIndex')])b.title=b.textContent;
$('#next').insertAdjacentHTML('beforeend',icon('right'));
async function init(){
 try{
  const [all,pack]=await catalog();
  if(pack.build!=='c75d752818aa')throw Error('version');
  index=pack.index;
  for(const w of all)books[w.book].push(w);
  player=initPlayback({article,storage,toast,icon,reduced,index,books,stats:pack.stats,
   here:()=>words()[number-1],current:()=>current,
   navigate:w=>route(w.book,w.number,'replaceState',{playback:true,originBook})});
  loadMarks();
  window.addEventListener('storage',e=>{
   if(e.key==='reap-bookmarks'||!e.key){
    dismiss();loadMarks();refreshMarks();
    if(dialog.open&&dialog.querySelector('.markSheet'))dialog.close();
   }
  });
  for(const b of document.querySelectorAll('.marks')){
   b.innerHTML=ribbon();
   b.onclick=()=>openMarks(!!b.closest('#bar'));
  }
  startPWA(index,books,toast);
  quiz=initQuiz({books,index,esc,sound,icon,visit,dialog,storage,toast,reduced});
  core=initCoreView({books,index,esc,icon,visit,dialog,storage});
  for(const key of ['reader','core','quiz']){
   const button=$('#'+key+'Tab');
   button.disabled=false;
   button.onclick=()=>tab(key);
  }
  parse();window.onpopstate=parse;wide.onchange=()=>{if(!number&&wide.matches)parse()};
 }catch{list.innerHTML='<p>単語帳を読み込めませんでした。</p><button id="reload">再読み込み</button>';$('#reload').onclick=()=>location.reload()}
}
init();
