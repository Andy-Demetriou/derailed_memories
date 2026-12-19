// Exercise the real game module, frame loop and input handlers with a virtual
// clock. Canvas is a no-op here. This tests behaviour, not the rendered image.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('complete journeys, watch the clock, revisit memories and replay',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const ids={},listeners={},storage=new Map(),timers=new Map(),frames=new Map();
 let now=1,seq=0;
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(4*w*h)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),measureText:s=>({width:s.length*6})},
  {get:(obj,k)=>obj[k]??noop});
 const listen=(type,fn,capture)=>{if(type==='keydown'||type==='keyup')(listeners[type]??=[]).push({fn,capture})};
 function element(tag='div'){
  return {cloneNode:()=>element(tag),tagName:tag.toUpperCase(),children:[],style:{setProperty:noop,removeProperty:noop},dataset:{},
   classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},textContent:'',isConnected:true,
   getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:800,height:500,bottom:500}),
   clientWidth:800,clientHeight:500,addEventListener:noop,focus(){document.activeElement=this},blur:noop,
   append(...nodes){for(const node of nodes)if(typeof node==='object'){this.children.push(node);node.parentElement=this;if(node.id)ids[node.id]=node}},
   replaceChildren(){this.children=[]},remove(){delete ids[this.id];this.isConnected=false},click(){this.onclick?.()},
   removeAttribute:noop,setAttribute(k,v){this[k]=v},querySelector(s){return this.children.find(x=>x.tagName==='BUTTON')||element()},querySelectorAll:()=>[]};
 }
 for(const [,tag,id,attrs] of html.matchAll(/<(\w+)[^>]*?\bid="([^"]+)"([^>]*)>/g))ids[id]=Object.assign(element(tag),{id,hidden:attrs.includes('hidden')});
 ids.aliceClosing.content={cloneNode:()=>element()};
 Object.assign(globalThis,{window:globalThis,innerWidth:800,innerHeight:500,devicePixelRatio:1,
  location:{search:'?renderer=canvas'},performance:{now:()=>now},addEventListener:listen,focus:noop,
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  document:{body:element(),createElement:element,createTextNode:text=>({textContent:text}),getElementById:id=>ids[id],querySelectorAll:()=>[],addEventListener:noop},
  matchMedia:q=>({matches:false,addEventListener:noop}),
  setTimeout:(fn,ms)=>{timers.set(++seq,{fn,at:now+ms});return seq},clearTimeout:id=>timers.delete(id),
  requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq},cancelAnimationFrame:id=>frames.delete(id)});
 function step(count=1){while(count--){
  now+=250;
  for(const [id,t] of timers)if(now>=t.at){timers.delete(id);t.fn()}
  const batch=[...frames.values()];frames.clear();for(const fn of batch)fn(now);
 }}
 let primary=true;
 function press(key){
  if(primary)key=({w:'ArrowUp',s:'ArrowDown',a:'ArrowLeft',d:'ArrowRight',e:' '})[key]??key;
  let stop=false;
  for(const {fn} of listeners.keydown.slice().sort((a,b)=>Number(!!b.capture)-Number(!!a.capture))){
   fn({key,target:ids.world,preventDefault:noop,stopImmediatePropagation(){stop=true}});if(stop)break;
  }
  for(const {fn} of listeners.keyup)fn({key,preventDefault:noop,stopImmediatePropagation:noop});
  step();
 }
 await import('../src/game.js');
 step();ids.begin.click();
 for(const choice of ['Board the train','Remain on the platform']){
  primary=choice==='Board the train';
  ids.skipWake.click();step();
  for(let i=0;i<4;i++){
   if(choice==='Board the train'){
    press('a');step(7);press('e');assert.equal(ids.document.hidden,false);press('e');step(3);press('d');step(7);
   }
   for(let j=0;j<2;j++){
    press('e');assert.equal(ids.document.hidden,false);press('e');step(3);press('w');step(10);
   }
   press('e');press('e');if((i%2)===Number(choice==='Board the train'))press('e');
   if(choice!=='Board the train'&&i===0){
    press('Escape');ids.pauseCarriage.click();step(3);press('Escape');
    assert.equal(ids.pauseMenu.hidden,false);ids.resumeGame.click();
   }
   step(162);press('w');step(42);
  }
  press('e');
  const click=text=>ids.reflection.children.flatMap(x=>x.children).find(x=>x.textContent===text).click();
  click(choice);step(choice==='Board the train'?59:79);
  const clock=ids.reflection.children.find(c=>c.className==='ending-clock');
  assert.equal(clock['aria-label'],'23:17');step(96);assert.equal(clock['aria-label'],'23:18');
  click('Memories');step();press('a');step(8);press('e');
  const flip=document.activeElement;
  assert.equal(flip.dataset.flip,'true');
  for(const name of ['Shift','f']){
   let turns=0;
   const original=flip.onclick;
   flip.onclick=()=>{turns++;original()};
   press(name);assert.equal(turns,1);
   flip.onclick=original;
  }
  press('e');assert.equal(ids.memoryArchive.hidden,false);press('Escape');
  assert.equal(ids.memoryArchive.hidden,true);
  click('Begin again');step();
 }
 const saved=JSON.parse(storage.get('derailed.memories.v1'));
 assert.equal(saved.runs,2);
 assert.equal(saved.found.length,17);
 assert.equal(saved.details.final.journey,2);
 assert.equal(new Set(saved.routes).size,2);
});
