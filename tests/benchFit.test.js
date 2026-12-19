import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeatItem,seatSpots} from '../src/keepsakes.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
test('mug feet land on actual slats and clear iron supports and paper',async()=>{
 const file=await readFile(new URL('../public/assets/station_bench.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 scene.rotation.y=Math.PI;scene.position.y=.493;scene.updateMatrixWorld(true);
 scene.traverse(m=>{if(m.isMesh)m.material.side=T.DoubleSide});
 for(const [i,kind] of ['cup','blue','flask'].entries()){
  const item=createSeatItem(T,kind),spot=seatSpots[i%2];
  item.position.set(spot.x,.521,spot.z);
  const bounds=new T.Box3().setFromObject(item,true);
  assert.ok(bounds.min.x>-.465&&bounds.max.x<-.16);
  for(let j=0;j<16;j++){
   const r=.034,a=j*Math.PI/8;
   const origin=new T.Vector3(spot.x+r*Math.cos(a),1,spot.z+r*Math.sin(a));
   const hit=new T.Raycaster(origin,new T.Vector3(0,-1,0)).intersectObject(scene,true)[0];
   assert.ok(Math.abs(hit.point.y-bounds.min.y)<.001,kind+' '+hit.point.y);
  }
 }
});

test('pencil lies inside the wooden slat and clear of the statement',()=>{
 const pencil=createSeatItem(T,'pencil');
 pencil.position.set(seatSpots[0].x,.521,seatSpots[0].z);
 const b=new T.Box3().setFromObject(pencil,true);
 assert.ok(b.min.x>-.465&&b.max.x<-.16);
 assert.ok(b.min.z>.036&&b.max.z<.103);
 assert.ok(Math.abs(b.min.y-.521)<.001&&b.max.y<.533);
});
