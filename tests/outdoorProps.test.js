import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { switchPose, SWITCH_PIVOT, SWITCH_LENGTH, SWITCH_THROW, DOCUMENTS, BENCH_SEAT, SECRET_MODELS } from '../src/outdoorProps.js';
const glb=name=>{
 const b=readFileSync(new URL('../public/assets/'+name+'.glb',import.meta.url));
 assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
 return {length:b.length,json:JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))};
};
test('one lever pivots continuously and point rod remains synchronized',()=>{
 let previous=-Infinity;
 for(let i=0;i<=100;i++){
  const p=switchPose(i/100);
  assert.ok(Math.abs(Math.hypot(p.x,p.y-SWITCH_PIVOT)-SWITCH_LENGTH)<1e-10);
  assert.ok(p.x>=previous);previous=p.x;
  assert.equal(p.rodTravel,i/100*.085);
 }
 assert.ok(Math.abs(switchPose(0).x+SWITCH_THROW)<1e-10);
 assert.ok(Math.abs(switchPose(1).x-SWITCH_THROW)<1e-10);
 assert.deepEqual(switchPose(-1),switchPose(0));assert.deepEqual(switchPose(2),switchPose(1));
});
test('exported outdoor switch uses named stationary base and true arm pivot',()=>{
 const {length,json:j}=glb('railway_switch_stand');
 const arm=j.nodes.find(n=>n.name==='SwitchArm');
 assert.ok(j.nodes.some(n=>n.name==='SwitchStand'));
 assert.ok(arm&&Math.abs(arm.translation[1]-SWITCH_PIVOT)<1e-6);
 const parts=j.meshes[arm.mesh].primitives.map(p=>j.accessors[p.attributes.POSITION]);
 assert.ok(Math.abs(Math.max(...parts.map(p=>p.max[1]))-(SWITCH_LENGTH+.081))<.002);
 assert.ok(length<300_000);
});
test('bench and real hidden objects exist, four documents fit the bench seat',()=>{
 const {json:j}=glb('station_bench');
 const positions=j.meshes.flatMap(m=>m.primitives.map(p=>j.accessors[p.attributes.POSITION]));
 const width=Math.max(...positions.map(p=>p.max[0]))-Math.min(...positions.map(p=>p.min[0]));
 assert.ok(width<1.5&&BENCH_SEAT>.50&&BENCH_SEAT<.55);
 assert.equal(DOCUMENTS.length,4);
 for(const d of DOCUMENTS){assert.ok(d.w<=.35&&d.d<=.24);}
 for(const n of SECRET_MODELS)glb(n);
});
