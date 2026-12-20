import {catalog,lesson} from './catalog.js?v=5b696352e298';
const $=s=>document.querySelector(s);
const list=$('#list'),article=$('article'),search=$('#search'),range=$('#range'),dialog=$('dialog');
const wide=matchMedia('(min-width: 860px)');
const paths={
 sound:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
 down:'M5 9l7 7 7-7',edit:'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(4,'0');
const name=b=>b==='basic'?'Basic':'Standard';
const sound=t=>'<button class="sound" data-say="'+esc(t)+'" aria-label="読み上げ '+esc(t)+'">'+icon('sound')+'</button>';
const storage={get(k){try{return localStorage.getItem('reap-'+k)}catch{}},set(k,v){try{localStorage.setItem('reap-'+k,v)}catch{}}};
const books={main:[],basic:[]},views={main:{q:'',y:0},basic:{q:'',y:0}};
let book,number,index,current,filtered=[],epoch=0,translations=storage.get('ja')!=='off',timer;
const words=()=>books[book];
const last=()=>Number(storage.get('last-'+book))||1;
function toast(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2100)}
function resume(){
 const w=words()[last()-1];
 $('#resume').hidden=!w||!storage.get('last-'+book);
 if(w)$('#resume').innerHTML='続きから　'+esc(w.headword)+icon('right');
}
function rows(){
 const q=search.value.trim().toLowerCase();
 filtered=words().filter(w=>/^\d+$/.test(q)?w.number===+q:w.headword.toLowerCase().includes(q));
 list.innerHTML=filtered.map(w=>'<div class="row" id="r'+w.number+'"><button data-n="'+w.number+'"><small>'+pad(w.number)+'</small><b lang="en">'+esc(w.headword)+'</b></button>'+sound(w.headword)+'</div>').join('')||'<p>該当する単語がありません</p>';
 highlight();
}
function highlight(){
 $('.active')?.classList.remove('active');
 $('#r'+number)?.classList.add('active');
}
function route(b,n,mode='pushState'){
 if(!books[b])return;
 const changed=book!==b;
 if(book&&changed)views[book]={q:search.value,y:list.scrollTop};
 book=b;
 number=n?Math.max(1,Math.min(words().length,n)):null;
 if(mode)history[mode]({},'','#/'+b+(number?'/'+number:''));
 if(!number&&wide.matches)number=words()[last()-1]?last():1;
 storage.set('book',b);
 document.body.classList.toggle('reading',!!number);
 if(changed){
  search.value=views[b].q;
  document.querySelectorAll('[data-book]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.book===b));
  rows();list.scrollTop=views[b].y;
 }
 highlight();resume();dialog.close();window.speechSynthesis?.cancel();epoch++;
 if(number){
  if(wide.matches)$('#r'+number)?.scrollIntoView({block:'nearest'});
  show(words()[number-1],epoch);
 }else{
  document.title='REAP｜'+name(book);
  if(!changed)list.scrollTop=views[b].y;
 }
}
function openWord(n){
 if(!number||wide.matches)views[book].y=list.scrollTop;
 search.blur();route(book,n,number?'replaceState':'pushState');
}
function parse(){
 const m=location.hash.match(/^#\/(main|basic)(?:\/(\d+))?/);
 route(m?.[1]||(storage.get('book')==='basic'?'basic':'main'),+m?.[2],null);
}
function back(){
 if(wide.matches){search.focus();return}
 route(book,null,'replaceState');
}
const pos={noun:'名詞',vi:'自動詞',vt:'他動詞',adjective:'形容詞',adverb:'副詞',preposition:'前置詞',pronoun:'代名詞',conjunction:'接続詞','auxiliary verb':'助動詞',verb:'動詞',abbreviation:'略語',interjection:'間投詞','definite article':'定冠詞','indefinite article':'不定冠詞',prefix:'接頭辞',suffix:'接尾辞'};
function label(e){return e.usage?'補完 · '+e.usage:(pos[e.examplePos||e.pos]||e.examplePos||e.pos)+'　'+e.entry+'–'+e.sense+(e.definitionIndex?' ('+e.definitionIndex+')':'')}
function marked(text,head,e){
 const h=head.toLowerCase(),forms=new Set([h,h+'s',h+'ed',h+'ing',h+'es',h+'d']);
 if(h.endsWith('e'))forms.add(h.slice(0,-1)+'ing');
 if(h.endsWith('y'))for(const s of ['ies','ied'])forms.add(h.slice(0,-1)+s);
 if(/[aeiou][bdfgmnprst]$/.test(h))for(const s of ['ed','ing'])forms.add(h+h.at(-1)+s);
 if(h.length<3||['preposition','pronoun','conjunction','definite article','indefinite article','adverb'].includes(e.pos)){forms.clear();forms.add(h)}
 const irregular={be:'is are am was were been being',have:'has had',do:'did done',go:'went gone',take:'took taken',get:'got gotten',make:'made',give:'gave given',see:'saw seen',say:'said',think:'thought',come:'came',write:'wrote written',know:'knew known',find:'found',buy:'bought',teach:'taught',bring:'brought',feel:'felt',pay:'paid',tell:'told',leave:'left'};
 irregular[h]?.split(' ').forEach(s=>forms.add(s));
 return text.split(/([a-z]+(?:-[a-z]+)*)/i).map(s=>forms.has(s.toLowerCase())?'<mark>'+esc(s)+'</mark>':esc(s)).join('');
}
function coreHTML(c,i){
 const parts=c.origin.parts.map(p=>'<b>'+esc(p.form)+'</b>（'+esc(p.meaning)+'）').join(' ＋ ');
 const multi=current.cores.length>1;
 const summary=multi?'<span>'+(i+1)+'</span>'+esc(c.image):(c.bridge?'語源とつながり':'語源');
 const origin='<div>'+parts+'<br>→ '+esc(c.origin.meaning)+'</div>';
 const detail=c.origin.detail?'<details class="history"><summary>語源の補足'+icon('down')+'</summary><div>'+esc(c.origin.detail)+'</div></details>':'';
 const content='<details'+(multi?'':' open')+'><summary>'+summary+icon('down')+'</summary>'+origin+(c.bridge?'<p>'+esc(c.bridge)+'</p>':'')+detail+'</details>';
 return multi?content:'<section class="core"><div class="kicker">コアイメージ</div><h2>'+esc(c.image)+'</h2>'+content+'</section>';
}
function example(e,i){
 const c=current.cores.find(c=>c.id===e.core);
 const note=[e.usageNote,e.note,e.review,e.reason].filter(Boolean).map(t=>'<p class="note">'+esc(t)+'</p>').join('');
 const content='<div class="meta"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(label(e))+(c&&current.cores.length>1?' · '+esc(c.image):'')+'</div>'+
 (e.gloss?'<div class="meaning">'+esc(e.interpretation)+' <strong>→ '+esc(e.gloss)+'</strong></div>':'')+
 '<div class="sentence"><div lang="en">'+marked(e.en,e.derivedForm||current.headword,e)+'</div>'+sound(e.en)+'</div><div class="ja">'+esc(e.ja)+'</div>'+note;
 return '<section id="ex'+i+'" class="example">'+(e.exampleStatus==='draft'?'<details class="draft"><summary>確認中の例文を表示</summary>'+content+'</details>':content)+'</section>';
}
function toggleText(){
 article.classList.toggle('hide',!translations);
 $('#translate').textContent=translations?'和訳を隠す':'和訳を表示';
}
async function show(w,id){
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
  const data=await lesson(index,w);
  if(epoch!==id)return;
  current=data;storage.set('last-'+book,number);resume();
  $('#body').innerHTML=(current.cores.length>1?'<section class="core multi"><div class="kicker">コアイメージ · タップで語源を表示</div>'+current.cores.map(coreHTML).join('')+'</section>':current.cores.map(coreHTML).join(''))+
   '<div class="sub"><h3>'+(data.cores.length?'意味と例文':'例文')+' <small>'+data.examples.length+'</small></h3><button id="translate"></button></div>'+
   data.examples.map(example).join('')+
   '<details class="sources"><summary>出典・参考資料</summary>'+data.sources.map(url=>'<a rel="noopener" target="_blank" href="'+esc(url)+'">'+esc(decodeURI(url))+'</a>').join('')+'<a href="./assets/reap-20261216/data/source/SOURCES.md">Basic 単語リストの出典</a></details>';
  toggleText();$('#jumpIndex').disabled=false;
 }catch(err){
  if(epoch===id)$('#body').innerHTML='教材を読み込めませんでした。<button id="retry">再読み込み</button>';
  console.error(err);
 }
}
function sheet(jump){
 if(!jump&&!current)return;
 $('dialog strong').textContent=jump?'番号で移動':current.headword+' の索引';
 $('#sheet').innerHTML=jump?'<form><input aria-label="番号" type="number" inputmode="numeric" min="1" max="'+words().length+'" required placeholder="1〜'+words().length+'"><button>移動</button></form>':
 '<button data-link="top">先頭に戻る</button>'+current.examples.map((e,i)=>'<button data-link="ex'+i+'"><small>'+(i+1)+'　'+esc(label(e))+'</small>'+esc(e.exampleStatus==='draft'?'確認中':e.gloss||e.en)+'</button>').join('');
 dialog.showModal();$('#sheet').scrollTop=0;
 if(jump){$('form input').focus();$('form').onsubmit=e=>{e.preventDefault();openWord(+$('form input').value)}}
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
const actions={resume:()=>openWord(last()),prev:()=>openWord(number-1),next:()=>openWord(number+1),back,jump:()=>sheet(true),jumpIndex:()=>sheet(false),close:()=>dialog.close(),retry:()=>openWord(number),translate:()=>{translations=!translations;storage.set('ja',translations?'on':'off');toggleText()}};
document.onclick=e=>{
 const b=e.target.closest('button');
 if(!b){if(e.target===dialog)dialog.close();return}
 const {say,n,book:dest,link}=b.dataset;
 if(say)speak(say);
 else if(n)openWord(+n);
 else if(dest&&dest!==book&&index)route(dest,null);
 else if(link){dialog.close();if(link==='top')article.scrollTop=0;else $('#'+link).scrollIntoView({block:'start'})}
 else actions[b.id]?.();
};
search.oninput=()=>{list.scrollTop=0;rows()};
search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&filtered.length)openWord((filtered.find(w=>w.headword.toLowerCase()===search.value.trim().toLowerCase())||filtered[0]).number)};
range.oninput=()=>slider(true);range.onchange=()=>openWord(+range.value);
range.onpointerup=()=>slider(false);range.onpointercancel=()=>{range.value=number;slider(false)};
document.onkeydown=e=>{
 if(!number||dialog.open||e.target.matches('input')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')openWord(number+(e.key==='ArrowLeft'?-1:1));
 if(e.key==='Escape')back();
};
let start;
article.ontouchstart=e=>{const t=e.touches[0];start=e.touches.length===1&&t.clientX>28&&t.clientX<innerWidth-28?[t.clientX,t.clientY,Date.now()]:null};
article.ontouchcancel=()=>start=null;
article.ontouchend=e=>{
 if(!start||getSelection().toString())return;
 const t=e.changedTouches[0],x=t.clientX-start[0],y=t.clientY-start[1];
 if(Math.abs(x)>85&&Math.abs(x)>3*Math.abs(y)&&Date.now()-start[2]<550)openWord(number+(x<0?1:-1));
 start=null;
};
for(const [id,k] of [['#prev','left'],['#back','left'],['#jumpIndex','list'],['#find','search']])$(id).insertAdjacentHTML('afterbegin',icon(k));
$('#next').insertAdjacentHTML('beforeend',icon('right'));
async function init(){
 try{
  const [all,pack]=await catalog();
  if(pack.build!=='5b696352e298')throw Error('version');
  index=pack.index;
  for(const w of all)books[w.book].push(w);
  parse();window.onpopstate=parse;wide.onchange=parse;
 }catch{list.innerHTML='<p>単語帳を読み込めませんでした。</p><button id="reload">再読み込み</button>';$('#reload').onclick=()=>location.reload()}
}
init();
