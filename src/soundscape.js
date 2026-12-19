// Environmental audio only. Scene rules are pure; the Web Audio graph is
// owned by the game. The separate piano module handles the menu, carriage and closing scene.
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(value)?value:min));
export function soundscapeMix({phase='intro',wakeElapsed=3200,carriage=false,reading=false,winter=false,weather=0,time=0,transition=1,intensity=0,finalGain=0,departing=false,quiet=false,muted=false,hidden=false,paused=false}={}){
 intensity=clamp(intensity);finalGain=clamp(finalGain);
 const comfort=reading ? .58 : 1;
 const gust=.86+.10*Math.sin(time*.31)+.04*Math.sin(time*.83+.8);
 const silent=muted||hidden||paused;
 const mix={master:silent?0:.43,wind:0,distant:0,rumble:0,rail:0,air:0,windHz:410,railHz:240,pan:0};
 if(carriage){
  // The walls muffle the landscape; a low, gentle wheel bed remains under the memories.
  mix.rumble=.012;mix.rail=.003;mix.windHz=220;mix.railHz=135;
 }else if(phase!=='intro'&&phase!=='reflection'||finalGain>0){
  const progress=clamp(wakeElapsed/3200);
  const waking=progress*progress*(3-2*progress);
  const exterior=quiet ? 0 : phase==='waking'?waking : (phase==='station'||phase==='reflection') ? .42 : 1;
  // Distant resonance in the rails rises intermittently in the gaps between trains.
  const swell=Math.max(0,Math.sin(time*.18-.7))**3;
  mix.distant=.052*swell*exterior*(1-intensity)*(1-finalGain);
  const wet=!winter&&weather>=.58;
  const space=1-.82*Math.max(intensity,finalGain);
  mix.wind=(winter ? .16 : wet ? .135 : .18)*gust*exterior*space;
  mix.air=wet ? .075*exterior*space : 0;
  mix.windHz=winter?380:wet?355:445;
  mix.rumble=intensity*intensity*.65+finalGain*.36;
  mix.rail=intensity*intensity*.30+finalGain*(departing ? .22 : .045);
  mix.railHz=220+intensity*610+finalGain*360;
 }
 const level=carriage?1:clamp(transition);
 for(const name of ['wind','distant','rumble','rail','air'])mix[name]=clamp(mix[name]*comfort*level);
 return mix;
}
// Rail joints are driven by travelled distance, not by frame rate or a musical
// beat. Do not emit a burst after a route reset, a pause or a large jump.
export function crossedRailJoint(previous,current,spacing=4.8){
 if(!Number.isFinite(previous)||!Number.isFinite(current)||spacing<=0||current<=previous||current-previous>spacing*2)return false;
 return Math.floor(previous/spacing)!==Math.floor(current/spacing);
}
export function carriageJointInterval(time=0){
 return 1.28+.18*Math.sin(time*.43)+.07*Math.sin(time*.91);
}

// One reusable loop of brief impacts on wet timber. The silent margins
// keep the loop seam quiet without scheduling per-drop audio nodes.
export function fillRain(samples,rate,random){
 const duration=samples.length/rate;
 for(let t=.06;t<duration-.12;t+=.018+.105*random()){
  const start=Math.floor(t*rate),length=Math.floor((.025+.045*random())*rate);
  const strength=.22+.48*random()**2;
  let soft=0;
  for(let i=0;i<length;i++){
   const u=i/length;
   soft=.72*soft+.28*(random()*2-1);
   samples[start+i]+=strength*soft*Math.min(1,u*16)*(1-u)**3;
  }
 }
}

// Fade the outgoing train before the next chapter's weather begins.
// Use the same clock as the visual transition, including on slower devices.
export function sceneLevel(scene){
 if(!scene)return 1;
 const u=clamp(scene.swapped?(scene.elapsed-scene.out)/scene.into:1-scene.elapsed/scene.out);
 return u*u*(3-2*u);
}

// One mechanical escapement strike. A steel catch and a quieter rebound
// excite the same short wooden case resonance.
export function clockStrike(samples,rate){
 const tau=2*Math.PI;
 let seed=2317;
 function impact(t,pitch){
  if(t<=0)return 0;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const snap=(seed/2147483648-1)*Math.exp(-t*1050);
  const ring=(hz,decay)=>Math.sin(tau*hz*pitch*t)*Math.exp(-decay*t);
  return Math.min(1,t*6000)*(.24*snap+.20*ring(2840,420)+
    .17*ring(1610,215)+.125*ring(760,122)+.085*ring(396,74));
 }
 for(let i=0;i<samples.length;i++){
  const t=i/rate;
  samples[i]=(impact(t,1)+.42*impact(t-.011,.78))*Math.min(1,(samples.length-1-i)/(.01*rate));
 }
}
