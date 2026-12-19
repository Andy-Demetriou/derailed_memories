import test from 'node:test';
import assert from 'node:assert/strict';
import {benchScene,benchDetails} from '../src/keepsakes.js';
import {DOCUMENTS} from '../src/outdoorProps.js';
import {endingWords} from '../src/ending.js';
import {soundscapeMix} from '../src/soundscape.js';
test('the final ticket replaces the report and stays through the choice',()=>{
 assert.equal(DOCUMENTS[benchScene(3,'explore',[]).document].kind,'report');
 for(const phase of ['station','reflection']){
  const scene=benchScene(3,phase,[]);
  assert.equal(DOCUMENTS[scene.document].kind,'ticket');
  assert.deepEqual(scene.items,[]);
 }
});
test('only the photograph has mugs on all 16 routes',()=>{
 for(let n=0;n<16;n++){
  const answers=[0,1,2,3].map(i=>({pull:!!(n&(1<<i))}));
  assert.deepEqual(benchScene(1,'explore',answers).items,['cup','blue']);
  assert.deepEqual(benchScene(0,'explore',answers).items,[]);
  assert.deepEqual(benchScene(2,'explore',answers).items,['pencil']);
  assert.deepEqual(benchScene(3,'explore',answers).items,['flask']);
  assert.match(endingWords('board',answers).reflection,answers[1].pull?/blue cup/:/get home/);
  assert.match(endingWords('stay',answers).reflection,answers[3].pull?/worker sits/:/cold/);
 }
});
test('every bench detail sits on the slats and clears the paper',()=>{
 for(const kind of ['blue','cup','flask','pencil']){
  let count=0;
  benchDetails(kind==='pencil'?[kind]:[kind,kind],{x:0,z:0},.53,(points,colour)=>{
   assert.ok(colour);count++;
   for(const [x,y,z] of points)assert.ok(x>-.7&&x<-.15&&y>=.53&&y<.9&&z>-.27&&z<.18);
  });assert.ok(count>10);
 }
});
test('distant sound recedes during reading and disappears during the aftermath and inside',()=>{
 const scene={phase:'explore',time:12};
 const level=soundscapeMix(scene).distant;
 assert.ok(level>0&&level<=.052);
 assert.ok(soundscapeMix({...scene,reading:true}).distant<level);
 for(const extra of [{carriage:true},{phase:'after',quiet:true},{intensity:1},{phase:'intro'},{phase:'reflection'}])assert.equal(soundscapeMix({...scene,...extra}).distant,0);
});
