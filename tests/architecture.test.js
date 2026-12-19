import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingLayout,buildingMesh,drawBuilding,outsideBuildingLots,architectureViewKey} from '../src/architecture.js';
import {clearance,groundHeight,woodlandLayout} from '../src/landscape.js';
test('unique chapter-specific railway buildings maintain track and woodland clearance',()=>{
 assert.equal(buildingLayout(0).length,0);
 const styles=new Set();
 for(let chapter=1;chapter<4;chapter++){
  const lots=buildingLayout(chapter);
  assert.equal(lots.length,3);
  for(const o of lots){
   styles.add(o.style);
   for(let x=o.x-o.halfX;x<=o.x+o.halfX;x+=.25)for(let z=o.z-o.halfZ;z<=o.z+o.halfZ;z+=.25)assert.ok(clearance(x,z)>2.3,o.style);
  }
  for(const o of woodlandLayout(chapter))assert.ok(outsideBuildingLots(chapter,o.x,o.z,o.type==='tree'?o.width*.5:0));
 }
 assert.equal(styles.size,9);
});
test('cached architecture contains finite opaque geometry and fits declared footprints',()=>{
 for(let n=1;n<4;n++)for(const o of buildingLayout(n)){
  const faces=buildingMesh(o.style);
  assert.equal(faces,buildingMesh(o.style));assert.ok(faces.length>=10&&faces.length<120);
  let maxY=0;
  for(const f of faces)for(const p of [f,...f.details]){
   assert.match(p.c,/^#[0-9a-f]{6}$/);
   for(const [x,y,z] of p.p){assert.ok([x,y,z].every(Number.isFinite));assert.ok(Math.abs(x)<=o.halfX+.01&&Math.abs(z)<=o.halfZ+.01,o.style);maxY=Math.max(y,maxY);}
  }
  assert.ok(maxY<=o.h+.13,o.style);
 }
});
test('building renderer emits opaque clipped-projection-ready faces from all four sides',()=>{
 for(let n=1;n<4;n++)for(const o of buildingLayout(n))for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const cam={x:o.x+Math.cos(a)*15,z:o.z+Math.sin(a)*15};let count=0;
  const local=(x,z)=>[x-cam.x,z-cam.z];
  drawBuilding(o,cam,local,(points,col)=>{assert.ok(points.every(p=>p.every(Number.isFinite)));assert.match(col,/^#[0-9a-f]{6}$/);count++;},'#a4ada4',15,groundHeight);
  assert.ok(count>10,o.style);
 }
});

test('theme changes invalidate stationary architecture raster and change atmospheric tint without moving geometry',()=>{
 const cam={x:3.4,z:-14,a:0};
 const key=winter=>architectureViewKey(2,cam,900,600,630,winter);
 assert.equal(key(false),key(false));assert.notEqual(key(false),key(true));
 assert.equal(key(true),key(true));
 const o=buildingLayout(2)[0],local=(x,z)=>[x-cam.x,z-cam.z];
 const render=fog=>{const result=[];drawBuilding(o,cam,local,(points,color)=>result.push({points,color}),fog,30,groundHeight);return result;};
 const normal=render('#a0aba8'),winter=render('#a6b9cc');
 assert.ok(normal.length>10);
 assert.deepEqual(normal.map(f=>f.points),winter.map(f=>f.points));
 assert.notDeepEqual(normal.map(f=>f.color),winter.map(f=>f.color));
});
test('entrances meet terrain and the signal box stair wall has no ground doorway',()=>{
 for(let n=1;n<=3;n++)for(const b of buildingLayout(n)){
  const faces=buildingMesh(b.style);
  const doors=faces.flatMap(f=>f.details.filter(d=>d.p[0][1]===0&&d.p[2][1]>1.5&&Math.abs(d.p[2][0]-d.p[0][0])+Math.abs(d.p[2][2]-d.p[0][2])>.6));
  if(b.style!=='shelter')assert.ok(doors.length,b.style);
  if(b.style==='signalBox')assert.ok(doors.every(d=>d.p.every(p=>p[0]===-2.1)));
  assert.ok(!faces.some(f=>f.n[1]<0&&f.p.every(p=>p[1]>2)));
 }
});
