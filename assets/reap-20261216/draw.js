// One row per word and per sentence within a mode. A wording change must not
// silently assign a previous answer to a new sentence with the same sense ID.
const wordKey=(w,mode)=>mode+'|'+w.id;
const sentenceKey=(id,e)=>id+'|'+JSON.stringify([e.key,e.en]);

function connect(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('reap-quiz',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('history',{keyPath:'id'});
  req.onblocked=()=>reject();
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   const read=db.transaction('history').objectStore('history').getAll();
   read.onsuccess=()=>resolve([db,read.result]);
   read.onerror=()=>reject(read.error);
  };
 });
}

function answer(id,prior,turn,correct,parent){
 const streak=prior?.streak||0;
 return {id,parent,last:turn,streak:correct?Math.max(0,streak)+1:Math.min(0,streak)-1};
}

export async function openDraw(onFailure=()=>{}){
 let db,rows=[],warned=false;
 function warn(){
  if(!warned)onFailure('学習履歴を保存できません。この画面では続けられます。');
  warned=true;
 }
 try{[db,rows]=await connect()}catch{warn()}
 const history=new Map(),misses=new Map(),available=new Map();
 function set(id,row){
  const parent=row?.parent||history.get(id)?.parent;
  if(parent){
   if(row?.streak<0){
    if(!misses.has(parent))misses.set(parent,new Map());
    misses.get(parent).set(id,row);
   }else misses.get(parent)?.delete(id);
  }
  if(row)history.set(id,row);
  else history.delete(id);
 }
 for(const row of rows)set(row.id,row);
 let turn=history.get('turn')?.last||0;
 function save(ids){
  if(!db)return;
  try{
   const tx=db.transaction('history','readwrite'),store=tx.objectStore('history');
   tx.onabort=warn;
   store.put({id:'turn',last:turn});
   for(const id of ids){
    if(history.has(id))store.put(history.get(id));
    else store.delete(id);
   }
  }catch{warn()}
 }

 // One slot in three prefers the oldest due miss, one prefers unseen items.
 // The remaining slot always uses the full weighted pool. Both stages share
 // the same turn so a selected review word leads to the exact failed example.
 function choose(items,key,words){
  if(items.length<2)return items[0];
  const gap=Math.min(4,Math.ceil(items.length/3));
  const pool=[];
  let sum=0,due=Infinity,review;
  function consider(item,row){
   if(row?.streak<0&&turn-row.last>=4+row.last%2&&row.last<due){
    due=row.last;
    review=item;
   }
  }
  const novel=[];
  for(const item of items){
   const id=key(item),row=history.get(id);
   const age=row?turn-row.last:Infinity;
   if(age<gap)continue;
   if(turn%3===0){
    if(!words)consider(item,row);
    else if(misses.has(id)){
     const active=available.get(id);
     for(const miss of misses.get(id).values()){
      if(!active||active.has(miss.id))consider(item,miss);
     }
    }
   }
   let weight=1;
   if(!row)novel.push(item);
   else if(row.streak<0)weight=row.streak===-1?3:5;
   else{
    const base=.5**Math.min(3,row.streak);
    weight=base+(1-base)*Math.min(1,age/(3*items.length));
   }
   sum+=weight;
   pool.push([item,sum]);
  }
  if(review)return review;
  if(turn%3===1&&novel.length)return novel[Math.floor(Math.random()*novel.length)];
  const target=Math.random()*sum;
  return pool.find(([,total])=>total>target)?.[0]||items[0];
 }
 function apply(w,e,mode,correct){
  const id=wordKey(w,mode),key=sentenceKey(id,e),ids=[id,key];
  const prev=history.get(id),example=history.get(key),at=++turn;
  set(id,answer(id,prev,turn,correct));
  set(key,answer(key,example,turn,correct,id));
  return {ids,restore(){
   if(at!==turn)return false;
   turn--;
   set(id,prev);
   set(key,example);
   return true;
  }};
 }
 return {
  pick:(words,mode)=>choose(words,w=>wordKey(w,mode),true),
  example(examples,w,mode){
   const id=wordKey(w,mode),key=e=>sentenceKey(id,e);
   if(misses.has(id))available.set(id,new Set(examples.map(key)));
   return choose(examples,key,false);
  },
  preview(w,e,mode,correct,callback){
   const change=apply(w,e,mode,correct);
   try{return callback()}finally{change.restore()}
  },
  grade(w,e,mode,correct){
   const change=apply(w,e,mode,correct);
   save(change.ids);
   return ()=>{if(change.restore())save(change.ids)};
  }
 };
}
