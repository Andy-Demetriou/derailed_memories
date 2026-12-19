import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { branchX, routeDistance, locomotivePose, locomotivePoint } from '../src/locomotive.js';
test('straight route preserves front location, bogie spacing and lamp anchors',()=>{
  for(const z of [-75,-6,0,5,26,100]){
    const p=locomotivePose(z,false);
    assert.equal(p.x,0); assert.ok(Math.abs(p.z-z)<1e-9);
    assert.ok(Math.abs(p.bogies[0].z-(z-2.05))<1e-9);
    assert.ok(Math.abs(p.bogies[1].z-(z-8.65))<1e-9);
    assert.deepEqual(locomotivePoint(p,.78,1.85,0).slice(0,2),[.78,1.85]);
  }
});
test('both bogies follow curved and diagonal track with finite transforms',()=>{
  let previous=-Infinity;
  for(let z=-75;z<100;z+=.125){
    const p=locomotivePose(z,true);
    assert.ok(p.wheelAngle>=previous);previous=p.wheelAngle;
    assert.ok(Number.isFinite(p.yaw)&&p.stretch>.8&&p.stretch<=1.000001);
    for(const [i,b] of p.bogies.entries()){
      assert.ok(Math.abs(b.x-branchX(b.z))<1e-9);
      assert.ok(Math.abs(routeDistance(z,true)-routeDistance(b.z,true)-[2.05,8.65][i])<1e-7);
      const q=locomotivePoint(p,0,0,-[2.05,8.65][i]);
      assert.ok(Math.hypot(q[0]-b.x,q[2]-b.z)<1e-8);
    }
  }
});
test('GLB includes body, two bogies and four wheel pivots within asset budget',()=>{
  const b=readFileSync(new URL('../public/assets/railway_locomotive.glb',import.meta.url));
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  for(const n of ['LocomotiveBody','Bogie0','Bogie1','Axle0_0','Axle0_1','Axle1_0','Axle1_1'])
    assert.ok(j.nodes.some(o=>o.name===n),n);
  assert.ok(b.length<1_500_000);
  assert.ok(j.meshes.reduce((n,m)=>n+m.primitives.reduce((k,p)=>k+j.accessors[p.indices].count/3,0),0)<25000);
});

import {coachPoses,DOOR_OFFSET} from '../src/locomotive.js';
import {coachPanels} from '../src/coaches.js';
import {boardingPose,PLATFORM_TRAIN_Z} from '../src/ending.js';
test('four coaches follow both rails independently through the junction',()=>{
 for(const turn of [false,true])for(let z=-75;z<=111;z+=.5){
  const cars=coachPoses(z,turn);
  assert.equal(cars.length,4);
  for(const car of cars)for(const b of car.bogies)
   assert.ok(Math.abs(b.x-(turn?branchX(b.z):0))<1e-6);
  if(!turn)assert.ok(Math.abs(cars[3].z-10.7-(z-58.3))<1e-6);
 }
});
test('boarding sightline meets the first coach door',()=>{
 const [car]=coachPoses(PLATFORM_TRAIN_Z,false);
 const [x,,z]=locomotivePoint(car,1.26,1.65,-DOOR_OFFSET);
 const p=boardingPose({x:3.4,z:-14,a:0},1);
 assert.ok(Math.abs(Math.atan2(x-p.x,z-p.z)-p.a)<1e-6);
 assert.ok(coachPanels(0).some(f=>f.side===1&&f.points.every(v=>Math.abs(v[2]+DOOR_OFFSET)<.36)&&f.color==='#cfb582'));
});

import {inTrainView} from '../src/locomotive.js';
test('train culling keeps every visible corner through turns, the split and departure',()=>{
 let skipped=0;
 for(const turn of [false,true])for(let z=-75;z<=111;z+=2){
  const train=[locomotivePose(z,turn),...coachPoses(z,turn)];
  for(let i=0;i<24;i++)for(const p of train){
   const cam={x:3.4,z:-2,a:i*Math.PI/12},c=Math.cos(cam.a),s=Math.sin(cam.a);
   if(inTrainView(p,cam,.9))continue;
   skipped++;
   for(const x of [-1.35,0,1.35])for(const dz of [-11.6,-5,0,1.46]){
    const [X,,Z]=locomotivePoint(p,x,0,dz),dx=X-cam.x,d=Z-cam.z;
    const depth=dx*s+d*c;
    assert.ok(depth<.18||Math.abs(dx*c-d*s)>depth*.9);
   }
  }
 }
 assert.ok(skipped>1000);
});
