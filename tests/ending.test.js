import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEnding,chooseEnding,advanceEnding,platformTrain,endingPresentation,endingQuestion,endingWords,PLATFORM_TRAIN_Z,ENDING_DURATION} from '../src/ending.js';

test('opening the final question never removes, fades or moves the platform train',()=>{
 const choice=beginEnding();
 assert.deepEqual(platformTrain('station',null),{z:PLATFORM_TRAIN_Z,alpha:1});
 assert.deepEqual(platformTrain('reflection',choice),platformTrain('station',null));
 assert.equal(advanceEnding(choice,900000),choice);
 assert.deepEqual(endingPresentation(choice),{progress:0,fade:0,approach:0});
 for(const phase of ['explore','deciding','after','intro'])assert.equal(platformTrain(phase,choice),null);
});
test('final decision is irreversible even on repeated clicks and skip',()=>{
 for(const choice of ['board','stay']){
  const start=beginEnding(),active=chooseEnding(start,choice);
  assert.notEqual(active,start);assert.equal(active.stage,'transition');
  assert.equal(chooseEnding(active,choice),active);
  assert.equal(chooseEnding(active,choice==='board'?'stay':'board'),active);
  const complete=advanceEnding(active,0,{skip:true});
  assert.equal(complete.stage,'complete');
  assert.equal(chooseEnding(complete,choice),complete);
  assert.equal(advanceEnding(complete,1000),complete);
 }
 assert.equal(chooseEnding(null,'board'),null);
 const start=beginEnding();assert.equal(chooseEnding(start,'invalid'),start);
});
test('remaining on platform departs along the line and fades only in distant mist',()=>{
 let s=chooseEnding(beginEnding(),'stay'),prior=platformTrain('reflection',s);
 for(let i=0;i<60;i++){
  s=advanceEnding(s,100);const t=platformTrain('reflection',s);
  assert.ok(t.z>=prior.z);assert.ok(t.alpha<=prior.alpha+1e-8);
  if(t.z<66)assert.equal(t.alpha,1);
  assert.ok(t.z>=5&&t.z<=111&&t.alpha>=0&&t.alpha<=1);
  prior=t;
 }
 assert.ok(prior.z>95&&prior.alpha<.2);
 s=advanceEnding(s,200);assert.equal(s.stage,'complete');assert.equal(platformTrain('reflection',s),null);
});
test('boarding holds the locomotive in place until the approach is obscured',()=>{
 let s=chooseEnding(beginEnding(),'board'),last=0;
 for(let i=0;i<ENDING_DURATION.board/100-1;i++){
  s=advanceEnding(s,100);
  assert.deepEqual(platformTrain('reflection',s),{z:5,alpha:1});
  const p=endingPresentation(s);assert.ok(p.fade>=last&&p.fade<=1&&p.approach>=0&&p.approach<=1);last=p.fade;
 }
 assert.ok(last>.95);
 assert.equal(advanceEnding(s,100).stage,'complete');
});
test('reduced motion and continue complete either ending with no delay',()=>{
 for(const c of ['board','stay']){
  const s=chooseEnding(beginEnding(),c);
  for(const flag of [{skip:true},{reduced:true}]){
   const f=advanceEnding(s,0,flag);
   assert.equal(f.stage,'complete');assert.equal(f.elapsed,ENDING_DURATION[c]);
   assert.equal(endingPresentation(f).fade,1);
  }
  assert.equal(advanceEnding(s,-100).elapsed,0);
 }
});
test('all sixteen routes receive both endings with accurate survival and evidence references',()=>{
 for(let i=0;i<16;i++){
  const answers=[0,1,2,3].map(j=>({pull:!!(i&(1<<j))}));
  const q=endingQuestion(answers);
  assert.match(q[0],answers[3].pull?/bag is gone/:/bag waits/);
  assert.match(q[1],answers[2].pull?/still open/:/evidence survives/i);
  const board=endingWords('board',answers),stay=endingWords('stay',answers);
  assert.notEqual(board.title,stay.title);assert.notEqual(board.closing,stay.closing);
  assert.match(board.echo,answers[0].pull?/older passenger/:/younger passenger/);
  assert.match(stay.echo,answers[1].pull?/five strangers/:/person you love/);
  assert.equal(board.echo,stay.echo);
 }
});
import {boardingPose,minuteBeat} from '../src/ending.js';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
test('boarding faces the train without unwinding full rotations or passing the platform edge',()=>{
 for(const turns of [-3,-1,0,1,3]){
  const start={x:3.4,z:-14,a:turns*2*Math.PI};
  let prev=start;
  for(let i=0;i<=100;i++){
   const p=boardingPose(start,i/100);
   assert.ok(p.x>=1.64&&p.x<=prev.x&&p.z>=prev.z&&p.z<-6);
   assert.ok(Math.abs(p.a-prev.a)<.05);
   prev=p;
  }
  assert.ok(prev.a-start.a<-.5);
 }
});
test('original ticket question and a single synchronised tick on the visible clock',()=>{
 assert.match(endingQuestion([])[2],/You made your choices. You had your reasons. Would you make them again\?/);
 const code=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 const fn=code.slice(code.indexOf('function updateMinute('),code.indexOf('function updateFinale('));
 for(const reduced of [false,true]){
  let visible=false,ticks=0,label='23:17';
  const mark={isConnected:true,parentElement:{getBoundingClientRect:()=>({top:0,bottom:300})},
   getBoundingClientRect:()=>({top:190,bottom:visible?230:400}),setAttribute:(k,v)=>label=v,classList:{add(){}}};
  const strip={style:{}};
  const env={reduced,minuteBeat,playClockTick:()=>ticks++,lastMinute:{mark,strip,ms:0,ticked:false}};
  const tick=runInNewContext(fn+';updateMinute',env);
  tick(5000);visible=true;tick(4199);
  assert.equal(ticks,0);assert.equal(label,'23:17');
  tick(1);assert.equal(ticks,0);
  tick(430);assert.equal(ticks,1);if(!reduced)assert.equal(strip.style.transform,'translateY(-25%)');
  tick(430);assert.equal(label,'23:18');assert.equal(strip.style.transform,'translateY(-50%)');
  tick(3000);tick(2000);assert.equal(ticks,1);assert.equal(env.lastMinute,null);
 }
});

import {clockStrike} from '../src/soundscape.js';
test('clock tick has a clear attack, bounded peak and silent tail',()=>{
 for(const rate of [32000,44100,48000,96000]){
  const b=new Float32Array(Math.ceil(rate*.14));
  clockStrike(b,rate);
  const peak=b.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
  assert.ok(peak>.3&&peak<.85);
  assert.ok(b.slice(-Math.floor(.02*rate)).every(x=>Math.abs(x)<.0001));
  assert.equal(Math.abs(b[0])+Math.abs(b.at(-1)),0);
 }
});
