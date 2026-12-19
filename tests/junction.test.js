import test from 'node:test';
import assert from 'node:assert/strict';
import {branchX,coachPoses,locomotivePoint,junctionLayers,journeyTrainAlpha} from '../src/locomotive.js';
import {woodlandLayout} from '../src/landscape.js';

const cam={x:3.4,z:-2};
test('coaches occlude all five people on the main line after the engine has passed',()=>{
 const people=Array.from({length:5},(_,i)=>({type:'person',x:(i-2)*.45,z:19+i*.7,route:0}));
 // Sample lines of sight at eye height against the actual sides of the coaches.
 for(const person of people){
  let covered=0;
  for(let z=23;z<80;z+=.5){
   const train={type:'train',route:true,z};
   const [first,last]=junctionLayers([person],train,cam);
   assert.equal(first,person);assert.equal(last,train);
   const slope=(person.x-cam.x)/(person.z-cam.z);
   for(const car of coachPoses(z,true)){
    const edge=d=>{
     const [x,,depth]=locomotivePoint(car,1.22,1.65,d);
     return {offset:x-cam.x-slope*(depth-cam.z),depth};
    };
    const a=edge(0),b=edge(-10.7);
    if(a.offset*b.offset>0)continue;
    const depth=a.depth+(b.depth-a.depth)*a.offset/(a.offset-b.offset);
    if(depth<=cam.z||depth>=person.z)continue;
    covered++;
    assert.equal(journeyTrainAlpha((z+6)/.019),1);
   }
  }
  assert.ok(covered>20);
 }
});
test('trees beyond the siding stay behind the train in every chapter, preserving foreground order',()=>{
 const train={type:'train',route:true,z:40};
 for(let chapter=0;chapter<4;chapter++){
  const trees=woodlandLayout(chapter).filter(o=>o.type==='tree');
  const lever={type:'lever',x:4.55,z:0};
  const items=[...trees,lever],layers=junctionLayers(items,train,cam);
  const index=layers.indexOf(train);
  assert.ok(index>0&&index<trees.length);
  assert.deepEqual(layers.slice(0,index),trees.filter(o=>o.x<branchX(o.z)));
  assert.deepEqual(layers.slice(index+1),items.filter(o=>o.x>branchX(o.z)));
 }
});
test('straight line keeps the other route in view and the fade waits for the tail',()=>{
 const other={x:branchX(19),z:19,route:1},train={type:'train',route:false,z:34};
 assert.deepEqual(junctionLayers([other],train,cam),[train,other]);
 for(const route of [false,true]){
  const tail=coachPoses(-6+4600*.019,route).at(-1);
  assert.ok(locomotivePoint(tail,0,0,-10.7)[2]>21.8);
 }
 assert.equal(journeyTrainAlpha(4600),1);assert.equal(journeyTrainAlpha(5500),0);
});
