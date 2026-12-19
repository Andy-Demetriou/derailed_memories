// Three opaque woodland layers, grounded beyond the lower window edge.
// The same seasonal sprites are used inside the carriage and outdoors.
export const WINDOW_PERIOD=2048, WINDOW_HEIGHT=320;
export const WINDOW_SPEEDS=Object.freeze([.006,.022,.052]);
export function windowTime(time,still=false){return still?0:Math.floor(Math.max(0,time)/50)*50;}
export function windowShift(time,layer){
 const distance=time*WINDOW_SPEEDS[layer];return ((distance%WINDOW_PERIOD)+WINDOW_PERIOD)%WINDOW_PERIOD;
}
export function windowPalette(winter){
 return winter?{
  sky:['#a7b2c1','#9ba9b8','#7c8998','#606d79'],trees:['#8694a0','#596773','#303c43'],mist:'169,181,196'
 }:{
  sky:['#a4ada4','#9aa59a','#788477','#596356'],trees:['#829087','#596356','#29362e'],mist:'164,173,164'
 };
}

// Crossfade the two local lights between fixed ceiling fixtures. A fixture
// changes position only while its contribution is zero.
const smooth=x=>x*x*(3-2*x);
const clamp=x=>Math.max(0,Math.min(1,x));
export function lampPair(z){
 const p=Math.max(0,Math.min(8,(z-1.25)/2.5));
 const i=Math.min(7,Math.floor(p)),u=smooth(p-i);
 const pair=[{z:1.25+2.5*i,gain:1-u},{z:3.75+2.5*i,gain:u}];
 return i%2?pair.reverse():pair;
}
export function relicVisibility(distance){
 return 1-smooth(clamp((Math.abs(distance)-4.8)/4.6));
}
export function relicHeight(angle,shortScreen){
 return 1.48+Math.sin(angle)**2*(shortScreen ? .156 : .106);
}

// Keep the artist's material settings separate from the current aisle fade.
// A material can be shared across several primitives in the same GLB.
export function relicSurfaces(materials){
 return [...new Set(materials)].map(material=>({
  material,opacity:material.opacity,transparent:material.transparent
 }));
}
export function fadeRelic(surfaces,visibility){
 for(const {material,opacity,transparent} of surfaces){
  const blend=transparent||visibility<1;
  if(material.transparent!==blend){
   material.transparent=blend;
   material.needsUpdate=true;
  }
  material.opacity=opacity*visibility;
 }
}
