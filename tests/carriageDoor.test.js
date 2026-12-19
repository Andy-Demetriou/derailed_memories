import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

test('walnut rails, door frame and panels retain distinct depths from the aisle',async()=>{
 const bytes=readFileSync(new URL('../public/assets/carriage_end_door.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');
 const ray=new T.Raycaster();
 for(const end of [0,22.5]){
  const inward=end===0?1:-1;
  scene.position.z=end+.15*inward;
  scene.rotation.y=end===0?0:Math.PI;
  scene.updateMatrixWorld(true);
  for(const z of [1,3.5,6,16,18.5,21]){
   const eye=new T.Vector3(0,1.6,z);
   for(const y of [.103,1.161,1.986,2.011]){
    const point=scene.localToWorld(new T.Vector3(.014,y,y<1.2&&y>1?.0785:.0845));
    ray.set(eye,point.sub(eye).normalize());
    const hits=ray.intersectObject(scene,true);
    assert.ok(hits.length>=2);
    assert.ok(hits[1].distance-hits[0].distance>.004,'coincident panels at '+y+' from '+z);
   }
  }
 }
});
