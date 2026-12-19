import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {stationLayers,drawPlatform} from '../src/platform.js';
import {buildingLayout} from '../src/architecture.js';
import {platformTrain} from '../src/ending.js';

test('the shelter and far platform stay behind the stopped and departing train',()=>{
 const items=[{type:'memory'},...buildingLayout(3),{type:'pole',z:0}];
 for(const elapsed of [0,1200,3700,5200]){
  const train=platformTrain('reflection',{stage:'transition',choice:'stay',elapsed});
  const layers=stationLayers(items,train);
  assert.ok(layers.findIndex(o=>o.style==='shelter')>=0);
  assert.ok(layers.filter(o=>o.type==='building').every(o=>layers.indexOf(o)<layers.indexOf(train)));
  assert.deepEqual(layers.slice(-4),[{type:'oppositeDeck'},train,{type:'platform'},items[0]]);
 }
 assert.equal(stationLayers(items,null).length,6);
});
test('platform rendering uses finite coordinates on turns and during boarding',()=>{
 const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 for(const [W,H] of [[2048,749],[390,844]])for(const winter of [false,true]){
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5,-.25,.58]){
   const cam=a===-.25?{x:2.65,z:-9.3,a}:{x:3.4,z:-14,a};
   let signs=0,depth=0;
   const g=new Proxy({createRadialGradient:()=>({addColorStop(){}}),save(){depth++},restore(){depth--},fillText(){signs++}},
    {get:(o,k)=>o[k]??((...args)=>assert.ok(args.every(Number.isFinite)))});
   const env={W,H,F:Math.min(W*.85,H*1.05),cam,g};
   runInNewContext(src.slice(src.indexOf('let cachedAngle='),src.indexOf('function mesh3d(')),env);
   for(const opposite of [true,false])drawPlatform(opposite,{...env,winter});
   assert.equal(depth,0);
   if(a===0)assert.equal(signs,1);
  }
 }
});
