import test from 'node:test';
import assert from 'node:assert/strict';
import { canTurnInPhase, journeyAction } from '../src/journeyControls.js';
test('player can turn before, during and after a committed switch choice',()=>{
  for(const phase of ['ready','deciding','committed','after']){
    assert.equal(canTurnInPhase(phase),true);
    assert.equal(journeyAction(phase,'a'),'turnLeft');
    assert.equal(journeyAction(phase,'d'),'turnRight');
  }
});
test('a committed decision cannot be changed or skipped',()=>{
 for(const key of ['e','x','w','s'])assert.equal(journeyAction('committed',key),null);
 assert.equal(journeyAction('committed','d'),'turnRight');
});
test('turning is shared with touch eligibility and existing movement rules survive',()=>{
  for(const phase of ['intro','waking','reflection']){
    assert.equal(canTurnInPhase(phase),false);assert.equal(journeyAction(phase,'a'),null);
  }
  for(const dir of [0,2])assert.equal(journeyAction('explore','w',{direction:dir}),'walkForward');
  for(const dir of [1,3])assert.equal(journeyAction('explore','w',{direction:dir}),null);
  assert.equal(journeyAction('ready','e'),'interact');
  assert.equal(journeyAction('deciding','e'),'interact');
  assert.equal(journeyAction('deciding','x'),null);
  assert.equal(journeyAction('after','w'),'advance');
  assert.equal(journeyAction('after','s'),null);
});

import {controlKey,photoShift} from '../src/journeyControls.js';
test('arrow keys and Space are equivalent to the original letter shortcuts',()=>{
 for(const [key,alias] of Object.entries({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d',' ':'e',Spacebar:'e'})){
  assert.equal(controlKey(key),alias);
  assert.equal(controlKey(alias.toUpperCase()),alias);
 }
});
test('a standalone Shift flips once, while Shift+Tab, blur and other shortcuts never flip',()=>{
 const shift=photoShift(),key={key:'Shift'};
 shift.down(key,true);shift.down({...key,repeat:true},true);
 assert.ok(shift.up(key));assert.ok(!shift.up(key));
 for(const other of ['Tab','ArrowUp','F','Control']){
  shift.down(key,true);shift.down({key:other},true);assert.ok(!shift.up(key));
 }
 shift.down(key,true);shift.cancel();assert.ok(!shift.up(key));
 shift.down(key,false);assert.ok(!shift.up(key));
});
