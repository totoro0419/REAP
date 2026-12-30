import {readCore,readExamples,published,exampleKey} from './catalog.js?v=823ef96db58e';
import {coreNotes} from './core-notes.js?v=823ef96db58e';

// A gloss alone is not a sense ID. Never lose the keys behind a shared row.
export function groupMeanings(data,hidden){
 const groups=data.cores.map(c=>({...c,rows:new Map()}));
 const byId=new Map(groups.map(g=>[g.id,g]));
 for(const e of data.examples){
  if(hidden.has(data.id+'/'+e.key))continue;
  const text=coreNotes[data.id]?.[e.key]||e.interpretation;
  const rows=byId.get(e.core).rows;
  const id=JSON.stringify([text,e.gloss]);
  if(!rows.has(id))rows.set(id,{text,gloss:e.gloss,keys:[]});
  rows.get(id).keys.push(e.key);
 }
 return groups.map(({image,rows})=>({image,rows:[...rows.values()]})).filter(g=>g.rows.length);
}

export function initCoreView({books,index,esc,icon,visit,dialog,storage}){
 const $=s=>document.querySelector(s),view=$('#coreView'),list=$('#coreList'),toggle=$('#coreGloss');
 const volumes=view.querySelectorAll('[data-volume]');
 const hidden=new Set(index.hiddenExamples);
 const pad=n=>String(n).padStart(4,'0');
 const caret='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
 const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>';
 const keys=new WeakMap();
 let book,session,frame,saveTimer,previousReader;
 let masked=storage.get('core-mask')==='1';
 function mask(){
  view.classList.toggle('masked',masked);
  toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>'+
   (masked?'<path d="M3 3l18 18"/>':'')+'</svg>'+(masked?'訳語を表示':'訳語を隠す');
 }
 toggle.onclick=()=>{
  masked=!masked;
  if(masked){
   const y=list.getBoundingClientRect().top;
   for(const button of list.querySelectorAll('[aria-expanded=true]')){
    const box=button.nextElementSibling,rect=box.getBoundingClientRect();
    button.setAttribute('aria-expanded',false);
    box.hidden=true;
    if(rect.top<y)list.scrollTop-=Math.min(y-rect.top,rect.height);
   }
  }
  storage.set('core-mask',masked?'1':'0');
  mask();
 };
 mask();
 function wordHTML(w,data){
  const groups=groupMeanings(data,hidden);
  const label=esc(w.headword);
  const el=document.createElement('div');
  el.className='coreWord';
  el.dataset.num=w.number;
  const ids=[];
  el.innerHTML=groups.map(({image,rows},i)=>{
   const position=groups.length>1?'<small>'+(i+1)+' / '+groups.length+'</small>':'';
   return '<section class="coreGroup"><h2><button class="coreHead" aria-label="'+label+' を単語帳で開く"><small>'+pad(w.number)+'</small><span lang="en">'+label+'</span>'+
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></button>'+
    '<span class="coreImage">'+esc(image)+position+'</span></h2>'+
    rows.map(row=>{
     ids.push(row.keys);
     return '<div class="coreLine"><button class="coreMeaning" aria-expanded="false" title="例文を確認"><span>'+esc(row.text)+'</span>'+arrow+
      '<span class="coreAnswer"><strong>'+esc(row.gloss)+'</strong></span>'+caret+'</button><div class="coreExamples" hidden></div></div>';
    }).join('')+'</section>';
  }).join('');
  el.querySelectorAll('.coreLine').forEach((line,i)=>keys.set(line,ids[i]));
  return el;
 }
 async function examples(line,w){
  const box=line.lastElementChild;
  const top=line.getBoundingClientRect().top;
  box.innerHTML='<p role="status">例文を読み込み中…</p>';
  try{
   const data=await readExamples(index,w);
   const source=new Map(published(data).map(e=>[exampleKey(e),e]));
   box.innerHTML=keys.get(line).map(key=>{
    const e=source.get(key);
    return '<p lang="en">'+esc(e.en)+'</p><p lang="ja">'+esc(e.ja)+'</p>';
   }).join('');
   box.dataset.ready='1';
  }catch{
   box.innerHTML='<button class="coreRetry">例文を再読み込み</button>';
  }
  // Do not pull the reader back if they moved while the request was pending.
  if(!box.hidden&&Math.abs(line.getBoundingClientRect().top-top)<2)reveal(line);
 }
 function reveal(line){
  const row=line.getBoundingClientRect(),viewport=list.getBoundingClientRect();
  const header=line.closest('.coreGroup').firstElementChild.offsetHeight;
  const move=Math.min(row.bottom-viewport.bottom+8,row.top-viewport.top-header);
  if(move>0)list.scrollTop+=move;
 }
 list.onclick=e=>{
  const b=e.target.closest('button'),el=b?.closest('.coreWord');
  if(!el)return;
  const w=books[book][el.dataset.num-1];
  if(b.matches('.coreHead')){previousReader=w.id;return visit(w)}
  const line=b.closest('.coreLine');
  if(b.matches('.coreRetry'))return examples(line,w);
  const box=line.lastElementChild;
  b.setAttribute('aria-expanded',box.hidden);
  box.hidden=!box.hidden;
  if(!box.hidden)box.dataset.ready?reveal(line):examples(line,w);
 };

 // Keep only a small window. Measure the actual height of prepended/removed
 // words so wrapped text and open examples never cause a jump.
 function position(){
  if(!session?.ready||view.hidden)return;
  const y=list.getBoundingClientRect().top;
  for(const el of list.querySelectorAll('.coreWord')){
   const r=el.getBoundingClientRect();
   if(r.bottom>y+1)return {n:+el.dataset.num,offset:Math.max(0,Math.round(y-r.top))};
  }
 }
 function remember(){
  clearTimeout(saveTimer);
  const p=position();
  if(p)storage.set('core-pos-'+book,JSON.stringify(p));
 }
 function saved(b){
  let p;
  try{p=JSON.parse(storage.get('core-pos-'+b))}catch{}
  return Number.isInteger(p?.n)&&books[b][p.n-1]?p:{n:1};
 }
 function queue(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(check);
 }
 function check(){
  if(view.hidden||!session)return;
  if(!session.ready)return extend(session,1);
  const near=Math.max(800,list.clientHeight*1.6);
  if(list.scrollTop<near)extend(session,-1);
  if(list.scrollHeight-list.scrollTop-list.clientHeight<near)extend(session,1);
 }
 function edge(s,dir){
  return dir<0?s.top:s.bottom;
 }
 async function extend(s,dir){
  const marker=edge(s,dir);
  if(marker.hidden||marker.childElementCount||marker.busy)return;
  const initial=!s.ready;
  const n=dir<0?s.lo-1:s.hi+1;
  const words=books[book];
  if(!words[n-1]){marker.hidden=true;return}
  marker.busy=true;
  marker.textContent='読み込み中…';
  try{
   // Stay within a single pack so a slow neighbouring pack cannot block the target.
   const packs=index.core[book];
   const pack=packs.findLastIndex(([first])=>first<=n);
   const lo=dir<0?Math.max(n-3,packs[pack][0]):n;
   const hi=dir<0?n:Math.min(n+(initial?1:3),(packs[pack+1]?.[0]??words.length+1)-1);
   const batch=words.slice(lo-1,hi);
   const data=await Promise.all(batch.map(w=>readCore(index,w)));
   if(session!==s||view.hidden)return;
   const page=document.createElement('div');
   page.className='corePage';
   page.append(...batch.map((w,i)=>wordHTML(w,data[i])));
   const oldHeight=list.scrollHeight;
   if(dir<0){marker.after(page);s.lo=lo}else{marker.before(page);s.hi=hi}
   marker.textContent='';
   marker.hidden=dir<0?lo===1:hi===words.length;
   if(initial){
    s.ready=true;
    list.scrollTop=page.offsetTop+Math.min(s.offset,page.firstChild.offsetHeight-1);
   }else if(dir<0)list.scrollTop+=list.scrollHeight-oldHeight;
   while(list.childElementCount>10){
    const other=dir<0?s.bottom.previousElementSibling:s.top.nextElementSibling;
    const bounds=other.getBoundingClientRect(),rect=list.getBoundingClientRect();
    if(dir<0?bounds.top<rect.bottom+1000:bounds.bottom>rect.top-1000)break;
    if(other.contains(document.activeElement))list.focus({preventScroll:true});
    const before=list.scrollHeight;
    if(dir<0)s.hi=+other.firstChild.dataset.num-1;
    else s.lo=+other.lastChild.dataset.num+1;
    other.remove();
    const far=edge(s,-dir);
    far.hidden=false;
    far.replaceChildren();
    if(dir>0)list.scrollTop-=before-list.scrollHeight;
   }
   queue();
  }catch{
   if(session!==s)return;
   const retry=document.createElement('button');
   retry.textContent='教材を再読み込み';
   retry.onclick=()=>{marker.replaceChildren();extend(s,dir)};
   marker.replaceChildren(retry);
  }finally{marker.busy=false}
 }
 function open(b,{n,offset=0}){
  remember();
  book=b;
  storage.set('core-book',b);
  for(const btn of volumes)btn.setAttribute('aria-pressed',btn.dataset.volume===book);
  const top=document.createElement('div'),bottom=document.createElement('div');
  for(const m of [top,bottom]){m.className='coreEdge';m.setAttribute('role','status')}
  top.hidden=n===1;
  list.replaceChildren(top,bottom);
  list.scrollTop=0;
  session={top,bottom,lo:n,hi:n-1,offset};
  extend(session,1);
 }
 function start(b,n,restore){
  const reader=b+':'+(n||0);
  if(!session){
   const storedBook=storage.get('core-book');
   const target=restore&&['basic','main'].includes(storedBook)?storedBook:b;
   open(target,restore||!n?saved(target):{n});
  }else if(!restore&&reader!==previousReader&&(b!==book||n&&n!==position()?.n)){
   open(b,n?{n}:saved(b));
  }
  previousReader=reader;
  queue();
 }
 for(const b of volumes)b.onclick=()=>{
  const dest=b.dataset.volume;
  if(dest!==book)open(dest,saved(dest));
 };
 list.onscroll=()=>{
  if(view.hidden)return;
  queue();
  clearTimeout(saveTimer);
  saveTimer=setTimeout(remember,180);
 };
 window.addEventListener('pagehide',remember);
 new ResizeObserver(queue).observe(list);
 const find=$('#coreFind');
 find.innerHTML=icon('search');
 find.onclick=()=>{
  dialog.querySelector('strong').textContent=(book==='basic'?'Basic':'Standard')+' 内を移動';
  const sheet=$('#sheet');
  sheet.innerHTML='<form id="coreForm"><input type="search" autocomplete="off" aria-label="英単語・番号" placeholder="英単語・番号"><button>移動</button></form><div id="coreResults"></div>';
  const field=sheet.querySelector('input'),results=$('#coreResults');
  let first;
  function search(){
   const q=field.value.trim().toLowerCase();
   const words=books[book];
   const matches=/^\d+$/.test(q)?words.filter(w=>w.number===+q):words.filter(w=>w.headword.toLowerCase().includes(q));
   const exact=matches.find(w=>w.headword.toLowerCase()===q);
   first=exact||matches[0];
   sheet.querySelector('form button').disabled=!first;
   const shown=exact?[exact,...matches.filter(w=>w!==exact)]:matches;
   results.innerHTML=shown.slice(0,40).map(w=>'<button data-goto="'+w.number+'"><small>'+pad(w.number)+'</small><span lang="en">'+esc(w.headword)+'</span></button>').join('')||'<p role="status">該当する単語がありません</p>';
   if(shown.length>40)results.insertAdjacentHTML('beforeend','<p>先頭40件を表示中。入力して絞り込めます。</p>');
   results.scrollTop=0;
  }
  function jump(n){
   dialog.close();
   open(book,{n});
   if(find.matches(':focus-visible'))list.focus({preventScroll:true});
  }
  field.oninput=search;
  $('#coreForm').onsubmit=e=>{e.preventDefault();if(first)jump(first.number)};
  results.onclick=e=>{const button=e.target.closest('button');if(button)jump(+button.dataset.goto)};
  search();dialog.showModal();field.focus();
 };
 return {start,leave:remember};
}
