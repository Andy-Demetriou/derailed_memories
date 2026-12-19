import test from 'node:test';
import assert from 'node:assert/strict';
import { groundBeamStrength, createGroundHeadlights } from '../src/headlights.js';
test('headlight beam feathers smoothly at its start, end and side edges',()=>{
  for(const x of [-20,-.78,0,.78,20]){
    assert.equal(groundBeamStrength(0,x),0);assert.equal(groundBeamStrength(-1,x),0);assert.equal(groundBeamStrength(46,x),0);
    assert.ok(groundBeamStrength(.001,x)<1e-5);assert.ok(groundBeamStrength(45.999,x)<1e-4);
  }
  for(let z=1;z<46;z++){
    const edge=.78+.63+z*.10;
    assert.ok(groundBeamStrength(z,edge)<1e-12);
    assert.ok(groundBeamStrength(z,edge-.001)<1e-5);
    for(let x=-6;x<=6;x+=.25){
      const a=groundBeamStrength(z,x);
      assert.ok(a>=0&&a<=1);assert.ok(Math.abs(a-groundBeamStrength(z,-x))<1e-10);
    }
  }
  assert.ok(groundBeamStrength(6,.78)>groundBeamStrength(30,.78));
});
test('ground mask projects correctly for both forward and rotated cameras, reuses static mask',()=>{
  let pixels=null,uploads=0;const cv={width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:p=>{pixels=p.data;uploads++;}})};
  const old=globalThis.document;globalThis.document={createElement:()=>cv};
  try{
    const mask=createGroundHeadlights(),g={save(){},restore(){},drawImage(){}},W=800,H=600,F=600,pose={x:0,z:-20,yaw:0},cam={x:0,z:0,a:Math.PI};
    mask.draw(g,cam,W,H,F,pose,1);assert.equal(uploads,1);
    const row=Math.floor(cv.height*.5),col=Math.floor(cv.width*.5);
    const alpha=pixels[(row*cv.width+col)*4+3];assert.ok(alpha>0);
    mask.draw(g,cam,W,H,F,pose,1);assert.equal(uploads,1);
    mask.draw(g,{...cam,a:0},W,H,F,pose,1);assert.equal(uploads,2);
    // Looking away from the train, only a finite, fading portion may remain.
    assert.ok(pixels.every((v,i)=>i%4!==3||v<=168));
    mask.draw(g,{x:0,z:0,a:Math.PI},W,H,F,pose,0);assert.equal(uploads,2);
  }finally{globalThis.document=old;}
});
