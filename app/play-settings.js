// Playback settings are a draft until the user saves or starts playback.
export function openPlaybackSettings({prefs,book,max,current,voices,saved,estimate,apply,resume,playing,cancel}){
 const existing=document.querySelector('#playSettings');
 if(existing)return existing;
 const d=document.createElement('dialog'), $=s=>d.querySelector(s);
 d.id='playSettings';
 d.setAttribute('aria-labelledby','ps-title');
 const draft={...prefs};
 const checks={head:'見出し語',core:'コアイメージ',family:'関連語',synonyms:'類義語',antonyms:'対義語',loop:'範囲を繰り返す',wake:'再生中は画面を消灯しない'};
 const check=k=>`<label><input name="${k}" type="checkbox" ${draft[k]?'checked':''}>${checks[k]}</label>`;
 function choices(key,title,options){
  return `<div class="ps-choice" role="radiogroup" aria-label="${title}">${options.map(item=>{
   const [v,t]=Array.isArray(item)?item:[item,item];
   return `<label><input name="${key}" type="radio" value="${v}" ${draft[key]===v?'checked':''}><span>${t}</span></label>`;
  }).join('')}</div>`;
 }
 const fromEnd='現在地から最後まで';
 d.innerHTML=`
  <header><strong id="ps-title" tabindex="-1" autofocus>再生設定</strong><button id="ps-close" aria-label="閉じる">✕</button></header>
  <div class="ps-body">
   <button id="ps-resume" hidden>前回の続きから<span></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
   <div class="ps-between"><b>${book==='basic'?'Basic':'Standard'} の範囲</b><button id="ps-reset">${fromEnd}</button></div>
   <div class="ps-bounds">
    <input name="from" type="number" inputmode="numeric" min="1" max="${max}" aria-label="開始番号" placeholder="現在地 ${current}">
    〜
    <input name="to" type="number" inputmode="numeric" min="1" max="${max}" aria-label="終了番号" placeholder="最後 ${max}">
   </div>
   <b>再生速度</b>
   ${choices('rate','再生速度',[0.75,1,1.2,1.5,1.75,2].map(v=>[v,v+'×']))}
   <b>読み上げ対象</b>
   <div class="ps-checks">${check('head')}${check('core')}</div>
   <div class="ps-between">例文${choices('examples','例文',[['all','すべて'],['usage','語法付き'],['none','なし']])}</div>
   <div class="ps-checks">${check('family')}${check('synonyms')}${check('antonyms')}</div>
   <details id="ps-more"><summary>音声・間隔・繰り返しなど</summary>
    <div class="ps-between">間隔${choices('gap','読み上げ間隔',[['short','短い'],['normal','標準'],['long','長い']])}</div>
    <div class="ps-between">例文の再生回数${choices('repeat','例文の再生回数',[1,2,3].map(v=>[v,v+'回']))}</div>
    ${check('loop')}${check('wake')}
    <details id="ps-en"><summary>英語<span></span></summary><div></div></details>
    <details id="ps-ja"><summary>日本語<span></span></summary><div></div></details>
   </details>
  </div>
  <footer><p aria-live="polite"></p><button id="ps-save">${playing?'適用':'保存'}</button><button id="ps-play">再生</button></footer>`;
 const from=$('[name=from]'),to=$('[name=to]'),info=$('footer p');
 from.value=draft.from??'';to.value=draft.to??'';
 for(const input of [from,to])input.onfocus=()=>input.select();
 function refresh(){
  draft.from=from.value===''?null:from.valueAsNumber;
  draft.to=to.value===''?null:to.valueAsNumber;
  const start=draft.from??current, end=draft.to??max;
  let error='';
  if(!from.validity.valid||!to.validity.valid)error='1〜'+max+' の整数を入力してください';
  else if(start>end)error='終了番号は開始番号以上にしてください';
  else if(draft.examples==='none'&&!['head','core','family','synonyms','antonyms'].some(k=>draft[k]))error='読み上げ対象を選んでください';
  $('#ps-play').disabled=$('#ps-save').disabled=!!error;
  info.classList.toggle('ps-error',!!error);
  info.textContent=error||((end-start+1).toLocaleString('ja-JP')+'語 · '+estimate({...draft}));
 }
 $('#ps-reset').onclick=()=>{from.value=to.value='';refresh()};
 d.oninput=e=>{
  const el=e.target,k=el.name;
  if(el.type==='radio')draft[k]=k==='rate'||k==='repeat'?Number(el.value):el.value;
  if(el.type==='checkbox')draft[k]=el.checked;
  refresh();
 };
 function listVoices(){
  for(const lang of ['en','ja']){
   const list=$('#ps-'+lang+' div'), summary=$('#ps-'+lang+' span');
   const choices=[['','自動（端末内を優先）'],...voices(lang==='en'?'en-US':'ja-JP').map(v=>[v.voiceURI,v.name+(v.localService?' · 端末内':'')])];
   if(!choices.some(([uri])=>uri===draft[lang]))choices.push([draft[lang],'選択済みの音声（現在は利用不可）']);
   list.replaceChildren();
   for(const [uri,name] of choices){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='radio';input.name=lang;input.value=uri;
    input.checked=draft[lang]===uri;
    if(input.checked)summary.textContent=name;
    input.onchange=()=>{summary.textContent=name;list.closest('details').open=false};
    label.append(input,name);list.append(label);
   }
  }
 }
 const synth=window.speechSynthesis;
 synth?.addEventListener?.('voiceschanged',listVoices);
 listVoices();
 for(const section of d.querySelectorAll('details')){
  section.ontoggle=()=>{
   if(section.open&&d.open){
    const body=$('.ps-body');
    const top=section.getBoundingClientRect().top-body.getBoundingClientRect().top;
    if(top>0)body.scrollTop+=Math.min(top,Math.max(0,section.offsetHeight+top-body.clientHeight));
   }
  };
 }
 // Run the chosen action in the same gesture as the tap for mobile audio.
 let closed=false;
 function finish(action){
  if(closed)return;
  closed=true;
  synth?.removeEventListener?.('voiceschanged',listVoices);
  d.close();d.remove();action?.();
 }
 if(saved){
  $('#ps-resume').hidden=false;
  $('#ps-resume span').textContent=saved;
  $('#ps-resume').onclick=()=>finish(resume);
 }
 $('#ps-play').onclick=()=>finish(()=>apply(draft,true));
 $('#ps-save').onclick=()=>finish(()=>apply(draft,false));
 $('#ps-close').onclick=()=>finish(cancel);
 d.onclose=()=>finish(cancel);
 d.onkeydown=e=>e.stopPropagation();
 d.onclick=e=>{e.stopPropagation();if(e.target===d)finish(cancel)};
 const grip=$('header');
 let drag;
 grip.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  grip.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,y:e.clientY};
 };
 grip.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  d.style.translate='0 '+Math.max(0,e.clientY-drag.y)+'px';
 };
 grip.onpointerup=grip.onpointercancel=e=>{
  if(drag?.id!==e.pointerId)return;
  const delta=e.clientY-drag.y;
  drag=null;d.style.translate='';
  if(e.type==='pointerup'&&delta>58)finish(cancel);
 };
 refresh();
 document.body.append(d);d.showModal();
 return d;
}
