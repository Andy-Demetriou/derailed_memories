import test from 'node:test';
import assert from 'node:assert/strict';
import {boardingAccess,BOARDING_Z,beginEnding,chooseEnding,platformTrain,PLATFORM_TRAIN_Z,boardingPose} from '../src/ending.js';
import {drawBoardingSteps,drawPocketDoor} from '../src/platform.js';
import {coachPanels} from '../src/coaches.js';
import {DOOR_OFFSET} from '../src/locomotive.js';

test('only the first coach has an opening, and only on the platform side at the ending',()=>{
 const blocked=(panels,s)=>panels.some(({side,points})=>{
  if(side!==s||!points.every(p=>p[0]*s>=1.2))return false;
  const zs=points.map(p=>p[2]),ys=points.map(p=>p[1]);
  return Math.min(...zs)<-DOOR_OFFSET&&Math.max(...zs)>-DOOR_OFFSET&&Math.min(...ys)<1.65&&Math.max(...ys)>1.65;
 });
 assert.ok(blocked(coachPanels(0),1));
 assert.ok(blocked(coachPanels(0,true),-1));
 assert.ok(!blocked(coachPanels(0,true),1));
 for(let i=1;i<=3;i++)assert.deepEqual(coachPanels(i,true),coachPanels(i));
 assert.equal(boardingAccess('after',null),null);
 for(const state of [beginEnding(),chooseEnding(beginEnding(),'board')])
  assert.deepEqual(boardingAccess('reflection',state),{door:1,steps:1});
});
test('four treads bridge the door sill to the paving and the camera stops in front',()=>{
 const pts=[];
 drawBoardingSteps(v=>pts.push(...v),BOARDING_Z,1);
 const y=pts.map(p=>p[1]);
 assert.ok(Math.abs(Math.min(...y)-.019)<1e-8);
 assert.ok(Math.abs(Math.max(...y)-.89)<1e-8);
 const foot=pts.find(([x,h])=>x>2.3&&Math.abs(h-.019)<1e-8);
 const end=boardingPose({x:3.4,z:-14,a:0},1);
 assert.ok(foot&&end.x>foot[0]&&Math.abs(end.z-BOARDING_Z)<.1);
});
test('the door shuts, steps retract and only then does the train move',()=>{
 const state=chooseEnding(beginEnding(),'stay');
 let previous={door:1,steps:1};
 for(let elapsed=0;elapsed<6200;elapsed+=10){
  state.elapsed=elapsed;
  const access=boardingAccess('reflection',state);
  const train=platformTrain('reflection',state);
  if(!access){assert.equal(train.z>=PLATFORM_TRAIN_Z,true);continue}
  assert.equal(train.z,PLATFORM_TRAIN_Z);
  assert.ok(access.door<=previous.door&&access.steps<=previous.steps);
  if(access.steps<1)assert.equal(access.door,0);
  drawPocketDoor(points=>assert.ok(points.every(p=>Math.abs(p[2]-BOARDING_Z)<.52)),BOARDING_Z,access.door);
  previous=access;
 }
 assert.equal(previous.door,0);assert.ok(previous.steps<.001);
});
