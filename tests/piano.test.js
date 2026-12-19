import test from 'node:test';
import assert from 'node:assert/strict';
import {createPiano,pianoCue,pianoLevels} from '../src/piano.js';
test('outside Memories only the title and completed ending invite the piano',()=>{
 assert.equal(pianoCue('intro'),'title');
 assert.equal(pianoCue('reflection','complete'),'ending');
 for(const p of ['waking','explore','ready','deciding','committed','after','station','reflection']){
  for(const stage of ['choice','transition'])assert.equal(pianoCue(p,stage),null);
 }
 for(let i=1;i<4;i++){
  const flags=[false,false,false,false];flags[i]=true;
  for(const p of ['intro','reflection'])assert.equal(pianoCue(p,'complete',...flags),null);
 }
 assert.ok(pianoLevels.title.gain>pianoLevels.ending.gain);
 assert.ok(pianoLevels.ending.fade>pianoLevels.title.fade);
});
function audio(){
 const voices=[],ramps=[];
 const ctx={state:'running',currentTime:0,
  createBufferSource(){return {connect:n=>n,start(){voices.push(this)},stop(t){this.stopped=t}}},
  createGain(){return {connect(){},gain:{value:.2,setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(...args){ramps.push(args)}}}}
 };
 return {ctx,voices,ramps};
}
test('a late audio download cannot start during gameplay',async()=>{
 const {ctx,voices}=audio();
 let done;const pending=new Promise(resolve=>{done=resolve});
 const piano=createPiano(ctx,{},()=>pending);
 const playing=piano.set('title');await piano.set(null);done({});await playing;
 assert.equal(voices.length,0);
});
test('music starts once, fades into the scene and returns quietly after either ending',async()=>{
 const {ctx,voices,ramps}=audio();
 let loads=0;
 const piano=createPiano(ctx,{},async()=>({id:++loads}));
 await piano.set('title');await piano.set('title');
 assert.equal(voices.length,1);assert.ok(voices[0].loop);
 ctx.currentTime=5;await piano.set(null);assert.equal(voices[0].stopped,undefined);
 const tail=ramps.slice(-32);
 assert.equal(tail[15][0],pianoLevels.title.gain/2);
 assert.deepEqual(tail.at(-1),[0,8.2]);
 assert.ok(tail.every(([v],i)=>!i||v<tail[i-1][0]));
 ctx.currentTime=8.25;await piano.set(null);assert.equal(voices[0].stopped,8.25);
 ctx.currentTime=150;await piano.set('ending');assert.equal(voices.length,2);
 assert.deepEqual(ramps.at(-1),[pianoLevels.ending.gain,158]);
 ctx.currentTime=159;await piano.set(null);assert.deepEqual(ramps.at(-1),[0,162.2]);
 assert.equal(loads,1);
});
import {readPianoVolume} from '../src/piano.js';
test('new players get quieter music, saved zero is respected and invalid values reset',()=>{
 for(const invalid of [null,undefined,'','bad',-1,101])assert.equal(readPianoVolume(invalid),65);
 for(const n of [0,1,65,100])assert.equal(readPianoVolume(String(n)),n);
});
test('changing music level trims the piano branch without restarting playback',async()=>{
 const {ctx,voices}=audio(),gains=[],targets=[];
 const make=ctx.createGain;
 ctx.createGain=()=>{const node=make();node.gain.setTargetAtTime=(v,t,r)=>targets.push([v,t,r]);gains.push(node);return node};
 const master={gain:{value:.43}};
 const music=createPiano(ctx,master,async()=>({}));
 assert.equal(gains[0].gain.value,.65);
 await music.set('title');music.setVolume(30);music.setVolume(0);music.setVolume(55);
 assert.deepEqual(targets.map(t=>t[0]),[.3,0,.55]);
 assert.equal(master.gain.value,.43);assert.equal(voices.length,1);
});
import {soundscapeMix} from '../src/soundscape.js';
test('leaving during the first phrase and returning mid-fade keeps one continuous voice',async()=>{
 const {ctx,voices,ramps}=audio();
 const levels=[];
 const gain=ctx.createGain;
 ctx.createGain=()=>{const node=gain();node.gain.setValueAtTime=v=>levels.push(v);return node};
 const piano=createPiano(ctx,{},async()=>({}));
 await piano.set('title');
 ctx.currentTime=1.2;await piano.set(null);
 assert.equal(levels.at(-1),.155);
 ctx.currentTime=2.8;await piano.set('title');
 assert.ok(Math.abs(levels.at(-1)-.0775)<1e-8);
 assert.equal(voices.length,1);assert.equal(voices[0].stopped,undefined);
 assert.equal(ramps.at(-1)[0],.31);
});
test('opening ambience builds smoothly under the last notes before the horn',()=>{
 const mix=wakeElapsed=>soundscapeMix({phase:'waking',weather:.9,wakeElapsed});
 for(const key of ['wind','distant','air']){
  assert.equal(mix(0)[key],0);
  assert.equal(mix(1600)[key],mix(3200)[key]/2);
  assert.equal(mix(3400)[key],soundscapeMix({phase:'explore',weather:.9})[key]);
 }
});
test('Memories carries the same phrase through entry, inspection and return',async()=>{
 const {ctx,voices,ramps}=audio();
 const piano=createPiano(ctx,{},async()=>({}));
 await piano.set('title');
 for(const [t,cue] of [[4,'carriage'],[8,'inspecting'],[10,'carriage'],[14,'title']]){
  ctx.currentTime=t;
  await piano.set(pianoCue('intro',null,cue!=='title',false,false,false,cue==='inspecting'));
  assert.deepEqual(ramps.at(-1),[pianoLevels[cue].gain,t+pianoLevels[cue].fade]);
 }
 assert.equal(voices.length,1);
 assert.ok(pianoLevels.inspecting.gain<pianoLevels.carriage.gain&&pianoLevels.carriage.gain<pianoLevels.ending.gain);
});
test('Memories can play over a paused journey while respecting mute and hidden tabs',()=>{
 for(const paused of [false,true]){
  assert.equal(pianoCue('explore',null,true,false,false,paused),'carriage');
  assert.equal(pianoCue('explore',null,true,true,false,paused),null);
  assert.equal(pianoCue('explore',null,true,false,true,paused),null);
  assert.equal(pianoCue('explore',null,false,false,false,paused),null);
 }
});
test('closing Memories to pause clears the frozen release and invalidates pending decodes',async()=>{
 const {ctx,voices}=audio();
 let finish;
 const piano=createPiano(ctx,{},()=>new Promise(r=>finish=r));
 const first=piano.set('carriage');
 piano.reset();finish({});await first;
 assert.equal(voices.length,0);
 await piano.set('carriage');
 ctx.currentTime=9;await piano.set(null);piano.reset();
 assert.equal(voices[0].stopped,9);
 await piano.set('carriage');assert.equal(voices.length,2);
});
