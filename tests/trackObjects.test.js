import {branchX as branch} from "../src/locomotive.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
test('only The Sacrifice places the suitcase on the alternate track',()=>{
 const env={branch,world:[],woodlandLayout:()=>[],buildingLayout:()=>[],WORLD_MIN:-100,WORLD_MAX:100,archive:{found:[]}};
 const make=game.match(/function makeWorld\(\).*?\}makeWorld\(\);/)[0];
 for(const [chapter,type] of ['person','person','crate','suitcase'].entries()){
  env.chapter=chapter;
  runInNewContext(make,env);
  assert.equal(env.world.find(o=>o.route===1).type,type);
 }
 const item=env.world.find(o=>o.type==='suitcase');
 const filter=game.match(/visibleWorld\(\).filter\([^;]+/)[0];
 for(const [pull,trainZ,visible] of [[true,18,true],[true,20,false],[false,20,true]]){
  assert.equal(runInNewContext(filter,{visibleWorld:()=>[item],phase:'after',trainZ,answers:[{pull}]}).includes(item),visible);
 }
 runInNewContext(game.match(/world=world.filter\(o=>!\['person'[^;]+/)[0],env);
 assert.ok(!env.world.includes(item));
});
test('both track renderers keep the case at luggage scale on the sleepers',async()=>{
 const T=await import('three');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {scene:root}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(new URL('../public/assets/suitcase.glb',import.meta.url))).buffer,'');
 const env={branch,chapter:3,world:[],woodlandLayout:()=>[],buildingLayout:()=>[],WORLD_MIN:-100,WORLD_MAX:100,archive:{found:[]}};
 runInNewContext(game.match(/function makeWorld\(\).*?\}makeWorld\(\);/)[0],env);
 const o=env.world.find(item=>item.type==='suitcase');
 const gpu=readFileSync(new URL('../src/railway3d.js',import.meta.url),'utf8');
 runInNewContext(gpu.split("else if(o.type==='suitcase'){")[1].split("}else")[0],{root,T,o});
 const canvas=new T.Box3();
 function box(x,X,y,Y,z,Z){canvas.expandByPoint(new T.Vector3(x,y,z));canvas.expandByPoint(new T.Vector3(X,Y,Z))}
 runInNewContext(game.split("else if(o.type==='suitcase'){")[1].split("}else")[0],{o,poly(){},drawRailwayProp:()=>false,mesh3d:f=>f(null,box)});
 for(const b of [canvas,new T.Box3().setFromObject(root)]){
  assert.ok(Math.abs(b.min.y-.10)<.001);
  assert.ok(Math.abs(b.max.y-.64)<.001);
  assert.ok(b.max.x-b.min.x<.8);
 }
});
test('only a surviving suitcase returns beside the ticket, above the platform paving',async()=>{
 const {stationLayers}=await import('../src/platform.js');
 for(const pull of [true,false]){
  const env={chapter:3,answers:[{},{},{},{pull}],world:[{type:'suitcase',route:1}],nextWeather(){},render(){}};
  runInNewContext(game.slice(game.indexOf('function advanceNow()'),game.indexOf('function restartJourney()'))+';advanceNow()',env);
  const layers=stationLayers(env.world,null);
  const cases=layers.filter(o=>o.type==='suitcase');
  assert.equal(cases.length,pull?0:1);
  if(!pull){
   const bag=cases[0];
   assert.ok(layers.indexOf(bag)>layers.findIndex(o=>o.type==='platform'));
   assert.equal(bag.h,.54);assert.equal(bag.base,.021);
   assert.ok(bag.x<3.4&&bag.x>2.6);
   for(const [w,h] of [[390,844],[1280,720],[2048,749]]){
    const f=Math.min(w*.85,h*1.05);
    const y=height=>h*.46+f*(1.65-height)/(bag.z+14);
    assert.ok(y(bag.base)<h&&y(bag.base+bag.h)>h*.5);
   }
  }
 }
});
