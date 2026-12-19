import test from 'node:test';
import assert from 'node:assert/strict';
import {groundHeight,clearance,woodlandLayout} from '../src/landscape.js';
import {branchX} from '../src/locomotive.js';
test('elevation remains flat beneath both rail routes and player movement corridor',()=>{
  for(let z=-155;z<145;z+=.5){
    for(const x of [0,1.18,-1.18,3.4,4.55,branchX(z),branchX(z)+1.18,branchX(z)-1.18]){
      if(x===3.4||x===4.55){if(z>2)continue;}
      assert.equal(groundHeight(x,z),-.24);
    }
  }
});
test('woodland is stable within a chapter and varies across chapters',()=>{
  const a=woodlandLayout(0);assert.deepEqual(a,woodlandLayout(0));assert.notDeepEqual(a,woodlandLayout(1));
  for(let c=0;c<4;c++){
    const w=woodlandLayout(c);assert.ok(w.length<1900&&w.length>500);
    const species=new Set();
    for(const o of w){
      assert.ok(Number.isFinite(o.y)&&o.y===groundHeight(o.x,o.z));
      assert.ok(clearance(o.x,o.z)>6.2);
      if(o.type==='tree'){assert.ok(clearance(o.x,o.z)>6.2+o.width*.5);species.add(o.sprite);}
      else assert.ok(o.h<1);
    }
    assert.equal(species.size,12);
  }
});
test('banks transition gradually beyond clearance and never exceed terrain envelope',()=>{
  let min=Infinity,max=-Infinity;
  for(let x=-100;x<=100;x+=1)for(let z=-150;z<=150;z+=3){
    const y=groundHeight(x,z);min=Math.min(min,y);max=Math.max(max,y);
    assert.ok(Math.abs(groundHeight(x+.1,z)-y)<.035);
  }
  assert.ok(min>=-.24&&max<1&&max>.5);
});
