import test from 'node:test';
import assert from 'node:assert/strict';
import {winterUnlocked,loadWinter,saveWinter,nextWinter} from '../src/winter.js';
import {emptyArchive} from '../src/memoryProgress.js';

test('a fresh journey ignores legacy winter flags and invalid run counts',()=>{
 for(const n of [undefined,0,-1,NaN,'1',1.2]){
  assert.equal(winterUnlocked(n),false);
  assert.equal(nextWinter(n,true),false);
 }
});
test('first completion queues snow, later replays honour the player choice and reset relocks',()=>{
 const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const data=new Map();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)
 }});
 try{
  const archive=emptyArchive();
  saveWinter(true);
  assert.equal(loadWinter(archive.runs),false);
  archive.runs++;
  assert.ok(winterUnlocked(archive.runs));
  const replay=nextWinter(archive.runs,false);
  assert.equal(replay,true);
  saveWinter(replay);
  assert.equal(loadWinter(1),true);
  saveWinter(false);
  assert.equal(loadWinter(1),false);
  assert.equal(nextWinter(2,false),false);
  assert.equal(nextWinter(3,true),true);
  saveWinter(true);
  assert.equal(loadWinter(emptyArchive().runs),false);
 }finally{
  if(prior)Object.defineProperty(globalThis,'localStorage',prior);
  else delete globalThis.localStorage;
 }
});
