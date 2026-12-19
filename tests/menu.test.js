import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
test('menus omit options and the countdown while decisions retain 12 seconds',()=>{
 assert.doesNotMatch(html,/Settings|untimed|visible countdown|reduced motion|id="timer"|id="leave"|type="checkbox"/i);
 assert.doesNotMatch(code,/untimed|pauseOptions|pauseSettings/);
 assert.match(code,/phase='deciding';trainZ=-75;remaining=12000/);
 assert.match(code,/if\(!remaining\)resolve\(false,true\)/);
});
test('all static controls referenced by the game exist after menu removal',()=>{
 const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]));
 for(const [,id] of code.matchAll(/\$\('([a-zA-Z]+)'\)/g))if(id!=='reflection')assert.ok(ids.has(id),id);
 for(const id of ['winter','titleAudio','pianoVolume','pauseQuit','resumeGame','resetConfirm'])assert.ok(ids.has(id));
});
import {runInNewContext} from 'node:vm';
test('carriage unlocks after completion and returns to pause without spending decision time',()=>{
 const controls={};
 const $=id=>controls[id]??={hidden:true,focus(){env.focus=id},querySelector(){return $('resumeGame')},classList:{remove(){}},replaceChildren(){}};
 const noop=()=>{};
 const env={$,flipShift:{cancel:noop},piano:{reset(){env.reset=true}},archive:{runs:0},phase:'deciding',paperClosing:false,document:{hidden:false},ac:null,
  showArchive(){ $('memoryArchive').hidden=false },releaseCarriage:null,gpuCarriage:null,
  cancelAnimationFrame:noop,carriageFrame:0,updateAudio:noop,requestAnimationFrame:noop,render:noop,
  last:10,audioAt:0,remaining:9300,performance:{now:()=>60000},muted:true};
 const part=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
 runInNewContext(part('let paused=false','function setMuted')+part("$('archiveClose').onclick=",'let secretHit')+
  part('function draw(t)','let piano=null')+';this.isPaused=()=>paused',env);
 for(const runs of [0,1,2,0]){
  env.archive.runs=runs;
  env.openPause();
  assert.equal($('pauseCarriage').hidden,!runs);
  $('pauseCarriage').onclick();
  assert.equal($('memoryArchive').hidden,!runs);
  assert.equal($('pauseMenu').hidden,!!runs);
  env.draw(30000);
  if(runs){
   $('archiveClose').onclick();
   assert.equal(env.focus,'pauseCarriage');
   assert.ok(env.reset);env.reset=false;
  }
  env.draw(50000);
  assert.ok(env.isPaused());
  assert.equal($('pauseMenu').hidden,false);
  assert.equal(env.remaining,9300);
  $('resumeGame').onclick();
  assert.equal(env.last,60000);
  assert.ok(!env.isPaused());
 }
});
test('title Memories requires a completed journey even after collecting an object',()=>{
 assert.match(html,/<button id="archiveOpen" hidden>/);
 const controls={archiveOpen:{},resetProgress:{}};
 const archive={runs:0,found:[],routes:[]};
 const sync=runInNewContext(code.slice(code.indexOf('function syncTitleProgress(){'),code.indexOf('\nsyncTitleProgress();'))+';syncTitleProgress',{archive,$:id=>controls[id]});
 sync();
 assert.equal(controls.archiveOpen.hidden,true);
 archive.found.push('wake');
 sync();
 assert.equal(controls.archiveOpen.hidden,true);
 assert.equal(controls.resetProgress.hidden,false);
 for(const runs of [1,2,0]){
  archive.runs=runs;
  sync();
  assert.equal(controls.archiveOpen.hidden,runs===0);
 }
});
