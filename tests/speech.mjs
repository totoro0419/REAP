import assert from 'node:assert/strict';
import {createSpeech} from '../app/speech.js';

const absent=createSpeech();
assert.equal(absent.available,false);
assert.deepEqual(absent.voices('ja-JP'),[]);
assert.equal(await absent.play('agree'),'unavailable');

const utterances=[],timers=new Map();
const last=()=>utterances.at(-1);
const globalKeys=['navigator','setTimeout','clearTimeout','speechSynthesis','SpeechSynthesisUtterance'];
const original=new Map(globalKeys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const install=(k,value)=>Object.defineProperty(globalThis,k,{configurable:true,value});
const local=(lang,voiceURI)=>({lang,voiceURI,localService:true});
const remote={lang:'en-US',voiceURI:'cloud',default:true,localService:false};
const us=local('en-US','us'),uk=local('en-GB','uk'),jp=local('ja-JP','jp');
let voices=[],cancels=0;
const synth={
 getVoices:()=>voices,
 speak:u=>utterances.push(u),
 cancel:()=>{cancels++}
};
try{
 install('navigator',{onLine:true});
 install('SpeechSynthesisUtterance',class {constructor(text){this.text=text}});
 install('speechSynthesis',synth);
 install('setTimeout',(callback,delay)=>{timers.set(callback,delay);return callback});
 install('clearTimeout',id=>timers.delete(id));

 const engine=createSpeech();
 assert.equal(engine.available,true);
 const first=engine.play(' agree ','en-US',1.2);
 assert.equal(last().text,'agree');
 assert.equal(last().rate,1.2);
 assert.equal(last().lang,'en-US');
 assert.equal(last().voice,undefined);
 last().onend();
 assert.equal(await first,'end');

 voices=[remote,uk,jp,us];
 assert.deepEqual(engine.voices('en-US'),[us,uk,remote]);
 assert.deepEqual(engine.voices('ja-JP'),[jp]);
 const second=engine.play('気持ちが合う','ja-JP',1,'us');
 const stale=last();
 assert.equal(stale.voice,jp);
 const third=engine.play('Agree to disagree.','en-US',1,'uk');
 assert.equal(await second,'cancel');
 assert.equal(last().voice,uk);
 stale.onerror({error:'network'});
 stale.onend();
 assert.equal(timers.size,1);
 last().onend();
 assert.equal(await third,'end');
 assert.equal(timers.size,0);

 const online=engine.play('one','en-US',1,'cloud');
 assert.equal(last().voice,remote);
 engine.cancel();
 assert.equal(await online,'cancel');
 navigator.onLine=false;
 const offline=engine.play('two','en-US',1,'cloud');
 assert.equal(last().voice,us);
 last().onerror({error:'voice-unavailable'});
 assert.equal(await offline,'unavailable');

 const initial=cancels;
 const hung=engine.play('test');
 const [timeout,delay]=[...timers][0];
 assert.ok(delay>0&&delay<40000);
 timeout();
 assert.equal(await hung,'timeout');
 assert.equal(cancels,initial+1);
 assert.equal(timers.size,0);
 last().onend();

 for(const [error,result] of [['interrupted','cancel'],['network','error']]){
  const item=engine.play('test');
  last().onerror({error});
  assert.equal(await item,result);
 }

 const long='She agreed to take the train, but she asked to leave earlier. '.repeat(6).trim();
 const start=utterances.length;
 const item=engine.play(long,'en-US',.75);
 const old=last();
 old.onend();
 await Promise.resolve();
 assert.notEqual(old,last());
 old.onend();
 old.onerror({error:'network'});
 for(let i=0;timers.size&&i<30;i++){
  last().onend();
  await Promise.resolve();
 }
 assert.equal(await item,'end');
 assert.equal(utterances.slice(start).map(u=>u.text).join(' '),long);

 const aborted=engine.play(long);
 const before=utterances.length;
 last().onend();
 engine.cancel();
 assert.equal(await aborted,'cancel');
 assert.equal(utterances.length,before);
 assert.equal(timers.size,0);

 synth.speak=()=>{throw Error('voice failure')};
 assert.equal(await engine.play('test'),'error');
 assert.equal(timers.size,0);
 console.log('Web Speech tests passed');
}finally{
 for(const [k,descriptor] of original){
  if(descriptor)Object.defineProperty(globalThis,k,descriptor);
  else delete globalThis[k];
 }
}
