import test from 'node:test';
import assert from 'node:assert/strict';
import {soundscapeMix,crossedRailJoint,carriageJointInterval} from '../src/soundscape.js';
import {emptyArchive,sanitizeArchive} from '../src/memoryProgress.js';
import {windowPalette,windowShift,windowTime,WINDOW_SPEEDS,WINDOW_PERIOD} from '../src/carriageAtmosphere.js';
import {memoryNames} from '../src/story.js';

test('title and completed ending have no environmental sound bed',()=>{
 for(const phase of ['intro','reflection']){
  const m=soundscapeMix({phase});
  for(const k of ['wind','rumble','rail','air'])assert.equal(m[k],0);
 }
});
test('carriage has its own centred, muffled ambience regardless of earlier journey',()=>{
 const m=soundscapeMix({carriage:true,phase:'after',intensity:1,finalGain:1,weather:1});
 assert.deepEqual(m,soundscapeMix({carriage:true,phase:'intro'}));
 assert.ok(m.windHz<soundscapeMix({phase:'explore'}).windHz);
 assert.ok(m.rail>0&&m.rumble>0&&m.pan===0);
});
test('inspection ducks sound; mute, background and pause silence master',()=>{
 const full=soundscapeMix({carriage:true}),quiet=soundscapeMix({carriage:true,reading:true});
 for(const k of ['wind','air'])assert.equal(full[k]+quiet[k],0);
 for(const k of ['rail','rumble'])assert.ok(quiet[k]<full[k]&&full[k]<=.012);
 for(const key of ['muted','hidden','paused'])assert.equal(soundscapeMix({carriage:true,[key]:true}).master,0);
});
test('weather and train arrival affect layers; winter avoids rain hiss',()=>{
 assert.ok(soundscapeMix({phase:'explore',weather:1}).air>0);
 assert.equal(soundscapeMix({phase:'explore',weather:1,winter:true}).air,0);
 assert.ok(soundscapeMix({phase:'deciding',intensity:1}).rail>soundscapeMix({phase:'deciding',intensity:.25}).rail);
 assert.ok(soundscapeMix({phase:'reflection',finalGain:.5,departing:true}).rail>soundscapeMix({phase:'reflection',finalGain:.5}).rail);
});
test('rail joint timing is distance-based with no duplicate or catch-up burst',()=>{
 assert.equal(crossedRailJoint(4.7,4.9),true);
 assert.equal(crossedRailJoint(4.9,5.3),false);
 assert.equal(crossedRailJoint(-5,-4),true);
 for(const [a,b] of [[null,5],[10,2],[1,100],[4.8,4.8]])assert.equal(crossedRailJoint(a,b),false);
 for(let t=0;t<100;t+=.2)assert.ok(carriageJointInterval(t)>=1&&carriageJointInterval(t)<=1.54);
});
test('old saved progress and documented artifact metadata survive migration',()=>{
 const id=Object.keys(memoryNames)[0];
 const value={found:[id],routes:['1010'],runs:2,last:'1010',details:{[id]:{date:'2026-12-18T18:00:00.000Z',journey:2}}};
 assert.deepEqual(sanitizeArchive(value,memoryNames),value);
 assert.deepEqual(sanitizeArchive({...value,details:undefined},memoryNames).found,[id]);
});
test('invalid progress entries and malformed metadata cannot pollute recovered memories',()=>{
 const id=Object.keys(memoryNames)[0];
 const bad={found:[id,id,'__proto__','unknown',7],routes:['0000','0000','bad',1],runs:-4,last:'bad',details:{[id]:{date:'not a date',journey:-1}}};
 assert.deepEqual(sanitizeArchive(bad,memoryNames),{found:[id],routes:['0000'],runs:0,last:'',details:{}});
 assert.deepEqual(sanitizeArchive(null,memoryNames),emptyArchive());
});
test('window drift is continuous, bounded, layered and reduced-motion friendly',()=>{
 assert.equal(windowTime(72),50);assert.equal(windowTime(99),50);assert.equal(windowTime(100),100);
 assert.equal(windowTime(100000,true),0);
 assert.ok(WINDOW_SPEEDS[0]<WINDOW_SPEEDS[1]&&WINDOW_SPEEDS[1]<WINDOW_SPEEDS[2]);
 for(let i=0;i<3;i++){assert.ok(windowShift(1e8,i)<WINDOW_PERIOD);assert.ok(windowShift(-50,i)>=0)}
 assert.notDeepEqual(windowPalette(false),windowPalette(true));
});
