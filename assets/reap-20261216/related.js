const categories={forms:'品詞違い',derivatives:'派生語',synonyms:'類義語',antonyms:'対義語'};
const rank=p=>'名動形副前接代間助数限冠'.indexOf(p[0]);

// Keep senses of one spelling together even when their parts of speech differ.
function order(rows){
 const groups=new Map();
 for(const r of rows){
  if(!groups.has(r.word))groups.set(r.word,[]);
  groups.get(r.word).push(r);
 }
 const compare=(a,b)=>rank(a.pos)-rank(b.pos);
 return [...groups.values()].map(g=>g.sort(compare)).sort((a,b)=>compare(a[0],b[0])).flat();
}
export function renderRelated(data,{esc,sound,icon}){
 const keys=Object.keys(categories).filter(k=>data[k].length);
 if(!keys.length)return '<p class="empty">この見出し語には掲載している関連語がありません。</p>';
 const jumps=keys.length>1&&keys.reduce((n,k)=>n+data[k].length,0)>=7
  ?'<div class="jumps">'+keys.map(k=>'<button data-link="'+k+'">'+categories[k]+'</button>').join('')+'</div>':'';
 function comparison(text){
  return text.split(/([A-Za-z]+(?:[’' -][A-Za-z]+)*)/g).map((s,i)=>i%2?'<b lang="en">'+esc(s)+'</b>':esc(s)).join('');
 }
 function item(r,k){
  const term='<span lang="en">'+esc(r.word)+'</span>';
  const label=r.to?'<button class="term" data-to="'+esc(r.to)+'">'+term+icon('right')+'</button>':'<strong class="term">'+term+'</strong>';
  const form=k==='forms'||k==='derivatives';
  const pos=form?'<small>'+esc(r.pos)+'</small>':'';
  const gloss=form?' <span class="gloss">→&nbsp;'+esc(r.gloss.join('、'))+'</span>':'';
  const cue=r.sourceImage?'<div class="cue">見出し語の意味 · '+esc(r.sourceImage)+'</div>':'';
  const contrast=r.contrast?'<p class="contrast">'+comparison(r.contrast)+'</p>':'';
  return '<div class="relative">'+cue+'<div class="termline">'+label+pos+sound(r.word)+'</div><p class="image">'+esc(r.image)+gloss+'</p>'+contrast+'</div>';
 }
 return jumps+keys.map(k=>{
  const rows=k==='forms'||k==='derivatives'?order(data[k]):data[k];
  return '<section class="group" id="'+k+'"><h3>'+categories[k]+' <small>'+rows.length+'</small></h3>'+rows.map(r=>item(r,k)).join('')+'</section>';
 }).join('');
}
