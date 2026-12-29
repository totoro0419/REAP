// Keep a sentence as one playback item even when the voice needs shorter utterances.
function parts(text,lang,rate){
 const ja=lang.startsWith('ja');
 const limit=ja?50:145;
 const maxWords=Math.min(22,Math.floor(20*rate));
 const result=[];
 while(text){
  let cut=Math.min(text.length,limit);
  if(!ja){
   const words=[...text.slice(0,cut).matchAll(/\S+/g)];
   if(words.length>maxWords)cut=words[maxWords].index;
  }
  if(cut<text.length){
   const s=text.slice(0,cut);
   const clause=s.search(/[、。！？,.:;!?](?=\s|$|[^\x00-\x7f])[^、。！？,.:;!?]*$/);
   if(clause>=cut/2)cut=clause+1;
   else if(!ja&&s.lastIndexOf(' ')>0)cut=s.lastIndexOf(' ');
   if(/[\uD800-\uDBFF]/.test(text[cut-1]))cut--;
  }
  result.push(text.slice(0,cut).trim());
  text=text.slice(cut).trimStart();
 }
 return result;
}

const locale=s=>String(s).replaceAll('_','-').toLowerCase();
export function createSpeech(){
 const synth=globalThis.speechSynthesis;
 const Utterance=globalThis.SpeechSynthesisUtterance;
 const available=!!(synth?.speak&&synth.cancel&&Utterance);
 let active=null;

 function voices(lang){
  const target=locale(lang),base=target.split('-')[0];
  const score=v=>(v.localService?4:0)+(locale(v.lang)===target?2:0)+(v.default?1:0);
  try{
   return synth.getVoices().filter(v=>locale(v.lang).split('-')[0]===base)
    .sort((a,b)=>score(b)-score(a));
  }catch{return []}
 }

 function cancel(){
  // Some engines deliver no event on cancel. Retire our handlers first.
  active?.finish('cancel');
  try{synth?.cancel()}catch{}
 }

 function play(text,lang='en-US',rate=1,voiceURI=''){
  if(!available)return Promise.resolve('unavailable');
  if(active||synth.speaking||synth.pending)cancel();
  text=String(text??'').trim();
  if(!text)return Promise.resolve('error');
  rate=Math.max(.5,Math.min(2,Number(rate)||1));
  const options=voices(lang);
  const offline=globalThis.navigator?.onLine===false;
  const voice=options.find(v=>voiceURI&&v.voiceURI===voiceURI&&(!offline||v.localService))
   ||options.find(v=>!offline||v.localService);
  // An empty voice list during startup is normal. Let the OS resolve the language.
  const queue=parts(text,lang,rate);
  return new Promise(resolve=>{
   let timer;
   const job=active={finish,utterance:null};
   function finish(result){
    if(active!==job)return;
    clearTimeout(timer);
    active=null;
    resolve(result);
   }
   function next(){
    if(active!==job)return;
    const line=queue.shift();
    if(!line)return finish('end');
    try{
     const u=job.utterance=new Utterance(line);
     u.lang=voice?.lang||lang;
     u.rate=rate;
     if(voice)u.voice=voice;
     const current=()=>active===job&&job.utterance===u;
     const seconds=lang.startsWith('ja')?line.length*.4:line.split(/\s+/).length;
     timer=setTimeout(()=>{
      if(!current())return;
      finish('timeout');
      cancel();
     },Math.min(35000,8000+1000*seconds/rate));
     u.onend=()=>{
      if(!current())return;
      clearTimeout(timer);
      job.utterance=null;
      if(queue.length)queueMicrotask(next);
      else finish('end');
     };
     u.onerror=e=>{
      if(!current())return;
      if(['canceled','interrupted'].includes(e.error))return finish('cancel');
      if(['language-unavailable','voice-unavailable','synthesis-unavailable'].includes(e.error))return finish('unavailable');
      finish('error');
     };
     if(synth.paused)synth.resume?.();
     synth.speak(u);
    }catch{finish('error')}
   }
   // Directly from the tap handler: no awaits before the first speak().
   next();
  });
 }
 return {available,voices,play,cancel};
}
