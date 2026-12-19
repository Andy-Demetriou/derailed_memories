import test from 'node:test';
import assert from 'node:assert/strict';
import {fillRain,sceneLevel,soundscapeMix} from '../src/soundscape.js';

test('rain has quiet gaps and a silent loop seam at common device rates',()=>{
 for(const rate of [32000,44100,48000]){
  const b=new Float32Array(13*rate);
  let seed=2317;
  fillRain(b,rate,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
  assert.ok(b.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
  const silent=b.reduce((n,x)=>n+(x===0),0)/b.length;
  assert.ok(silent>.25&&silent<.75);
  assert.ok(b.slice(0,rate*.05).every(x=>x===0));
  assert.ok(b.slice(-rate*.04).every(x=>x===0));
 }
});
test('weather yields to the approaching train, including in The Truth',()=>{
 for(const phase of ['deciding','committed','after']){
  let prior=soundscapeMix({phase,weather:1});
  for(let i=1;i<=100;i++){
   const m=soundscapeMix({phase,weather:1,intensity:i/100});
   assert.ok(m.air<prior.air&&m.wind<prior.wind&&m.rumble>prior.rumble);
   prior=m;
  }
  assert.ok(prior.wind<.03&&prior.air<.015);
 }
});
test('early skips fade the train to zero before the next chapter fades in',()=>{
 const scene={out:1800,into:1400,elapsed:0,swapped:false};
 assert.equal(sceneLevel(null),1);
 let previous=1;
 for(let elapsed=0;elapsed<=3200;elapsed+=20){
  Object.assign(scene,{elapsed,swapped:elapsed>=1800});
  const transition=sceneLevel(scene);
  assert.ok(scene.swapped?transition>=previous||elapsed===1800:transition<=previous);
  if(elapsed===1800)for(const phase of ['after','explore']){
   const m=soundscapeMix({phase,weather:1,intensity:phase==='after'?1:0,transition});
   for(const k of ['wind','air','rail','rumble','distant'])assert.equal(m[k],0);
  }
  previous=transition;
 }
 assert.equal(previous,1);
 assert.deepEqual(soundscapeMix({carriage:true,transition:0}),soundscapeMix({carriage:true}));
});
