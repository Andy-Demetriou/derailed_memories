import test from 'node:test';
import assert from 'node:assert/strict';
import {lampPair,relicVisibility,relicHeight} from '../src/carriageAtmosphere.js';
import {sanitizeArchive} from '../src/memoryProgress.js';
import {memoryNames,relicDescriptions,relicLocations} from '../src/story.js';
import {readFileSync,readdirSync} from 'node:fs';
test('the two lights hand off smoothly, with no lit fixture jumping bays',()=>{
 let previous;
 for(let step=0;step<=2100;step++){
  const pair=lampPair(step*.01);
  assert.ok(Math.abs(pair[0].gain+pair[1].gain-1)<1e-6);
  for(let i=0;i<2;i++){
   const light=pair[i];assert.ok(light.z>=1.25&&light.z<=21.25);
   if(!previous)continue;
   assert.ok(Math.abs(light.gain-previous[i].gain)<.007);
   if(light.z!==previous[i].z)assert.ok(light.gain+previous[i].gain<.0001);
  }
  previous=pair;
 }
});
test('memories fade with distance and centre symmetrically when turned towards',()=>{
 let opacity=1;
 for(let i=0;i<120;i++){
  const level=relicVisibility(i/10);
  assert.equal(level,relicVisibility(-i/10));assert.ok(level<=opacity&&level>=0&&opacity-level<.035);
  opacity=level;
 }
 assert.equal(opacity,0);assert.equal(relicVisibility(0),1);
 for(const small of [false,true]){
  assert.equal(relicHeight(Math.PI/2,small),relicHeight(-Math.PI/2,small));
  assert.ok(Math.abs(relicHeight(Math.PI/2,small)-1.6)<.05);
 }
});
test('one malformed list does not discard unrelated progress',()=>{
 const saved={found:['wake'],routes:['0110'],runs:2,details:{wake:{journey:1}}};
 assert.deepEqual(sanitizeArchive({...saved,routes:null},memoryNames).details,saved.details);
 assert.deepEqual(sanitizeArchive({...saved,found:null},memoryNames).routes,saved.routes);
});
test('all memory seats have captions, locations and a matching intact model',()=>{
 const src=readFileSync(new URL('../src/carriage3d.js',import.meta.url),'utf8');
 const files=new Map(Array.from(src.matchAll(/(\w+):'([\w]+\.glb)'/g),m=>[m[1],m[2]]));
 assert.equal(files.size,17);
 const root=new URL('../public/assets/',import.meta.url);
 const assets=readdirSync(root);
 for(const id of Object.keys(memoryNames)){
  assert.ok(relicDescriptions[id]&&relicLocations[id]);
  assert.ok(assets.includes(files.get(id)),id);
 }
 for(const name of assets.filter(x=>x.endsWith('.glb'))){
  const data=readFileSync(new URL(name,root));assert.equal(data.toString('ascii',0,4),'glTF');
  assert.equal(data.readUInt32LE(8),data.length);
  const json=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
  assert.ok(json.meshes.length>0);
  for(const a of json.accessors)if(a.min)assert.ok([...a.min,...a.max].every(Number.isFinite));
 }
});

import {Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {relicSurfaces,fadeRelic} from '../src/carriageAtmosphere.js';
test('hourglass keeps its smoky glass and opaque frame across repeated aisle fades',async()=>{
 const b=readFileSync(new URL('../public/assets/hourglass.glb',import.meta.url));
 const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
 const mats=[];
 gltf.scene.traverse(o=>{if(o.isMesh)mats.push(...[].concat(o.material))});
 const surfaces=relicSurfaces([...mats,...mats]);
 assert.equal(surfaces.length,new Set(mats).size);
 assert.ok(surfaces.some(x=>x.transparent&&Math.abs(x.opacity-.24)<.001));
 assert.ok(surfaces.some(x=>!x.transparent));
 for(const level of [1,.7,.2,0,.5,1,.9,1]){
  fadeRelic(surfaces,level);
  for(const s of surfaces){
   assert.equal(s.material.opacity,s.opacity*level);
   assert.equal(s.material.transparent,s.transparent||level<1);
  }
 }
});
test('all railway meshes decode with finite vertices and valid indices',async()=>{
 // Node has no browser image decoder. Check embedded PNG headers and
 // use empty texture objects while Three.js decodes the actual geometry.
 const loader=new GLTFLoader().register(parser=>({
  name:'testEmbeddedTextures',
  async loadTexture(i){
   const json=parser.json,image=json.images[json.textures[i].source];
   const bytes=new Uint8Array(await parser.getDependency('bufferView',image.bufferView));
   assert.equal(image.mimeType,'image/png');
   assert.deepEqual([...bytes.slice(0,8)],[137,80,78,71,13,10,26,10]);
   return new Texture();
  }
 }));
 const folder=new URL('../public/assets/',import.meta.url);
 for(const name of readdirSync(folder).filter(f=>f.endsWith('.glb'))){
  const b=readFileSync(new URL(name,folder));
  const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
  scene.traverse(o=>{
   if(!o.isMesh)return;
   const {attributes,index}=o.geometry;
   assert.ok(attributes.position.array.every(Number.isFinite),name);
   if(index)assert.ok(index.array.every(i=>i<attributes.position.count),name);
  });
 }
});
