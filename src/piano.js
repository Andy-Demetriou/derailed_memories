// Last Service. The environmental mix and the piano share a master volume.
export function pianoCue(phase,stage,carriage,muted,hidden,paused,reading=false){
 if(muted||hidden)return null;
 // Opening Memories from Pause keeps the underlying journey paused.
 if(carriage)return reading?'inspecting':'carriage';
 if(paused)return null;
 if(phase==='intro')return 'title';
 if(phase==='reflection'&&stage==='complete')return 'ending';
 return null;
}
export const PIANO_RELEASE=3.2;
// Piecewise linear Web Audio ramps follow a gentle S curve. Both scheduling
// and interrupted transitions use the same interpolation, including Safari.
const steps=32;
function point(from,to,k){
 const u=k/steps;
 return from+(to-from)*u*u*(3-2*u);
}
function levelAt(envelope,time){
 const {from,to,start,duration}=envelope;
 const pos=Math.min(steps,Math.max(0,(time-start)*steps/duration));
 const k=Math.min(steps-1,Math.floor(pos)),a=point(from,to,k);
 return a+(point(from,to,k+1)-a)*(pos-k);
}
export const pianoLevels={
 title:{gain:.31,fade:2.4},
 ending:{gain:.19,fade:8},
 carriage:{gain:.14,fade:3.6},
 inspecting:{gain:.085,fade:1.4}
};
export function readPianoVolume(value){
 if(value==null||!/^\d{1,3}$/.test(String(value))||Number(value)>100)return 65;
 return Number(value);
}
export function createPiano(context,master,load,initial=65){
 const trim=context.createGain();
 trim.gain.value=readPianoVolume(initial)/100;
 trim.connect(master);
 function setVolume(percent){
  trim.gain.setTargetAtTime(readPianoVolume(percent)/100,context.currentTime,.045);
 }
 let cue=null,voice=null,clip=null,generation=0;
 function fade(to,duration){
  const t=context.currentTime,gain=voice.volume.gain;
  const from=voice.envelope?levelAt(voice.envelope,t):0;
  gain.cancelScheduledValues(t);
  gain.setValueAtTime(from,t);
  for(let i=1;i<=steps;i++){
   gain.linearRampToValueAtTime(i===steps?to:point(from,to,i),t+duration*i/steps);
  }
  voice.envelope={from,to,start:t,duration};
 }
 function retire(){
  voice.source.stop(context.currentTime);
  voice=null;
 }
 async function set(next){
  // The mix refreshes every frame cycle. Reuse a fading voice on a quick
  // return to the menu, so the phrase continues without a second piano.
  if(voice&&!cue&&context.currentTime>=voice.envelope.start+voice.envelope.duration)retire();
  if(next===cue)return;
  cue=next;
  const ticket=++generation;
  if(!next){
   if(voice)fade(0,PIANO_RELEASE);
   return;
  }
  const settings=pianoLevels[next];
  if(voice){
   fade(settings.gain,settings.fade);
   return;
  }
  try{
   clip??=load();
   const buffer=await clip;
   if(ticket!==generation||context.state!=='running')return;
   const source=context.createBufferSource(),volume=context.createGain();
   const t=context.currentTime;
   source.buffer=buffer;source.loop=true;

   source.connect(volume).connect(trim);
   source.onended=()=>{source.disconnect();volume.disconnect()};
   voice={source,volume};fade(settings.gain,settings.fade);source.start(t);
  }catch(error){
   clip=null;
   console.warn('Piano unavailable',error);
  }
 }
 // The audio clock freezes while suspended. Discard a carriage release
 // before resuming gameplay so it cannot surface seconds or minutes later.
 function reset(){
  generation++;cue=null;
  if(voice)retire();
 }
 return {set,setVolume,reset};
}
