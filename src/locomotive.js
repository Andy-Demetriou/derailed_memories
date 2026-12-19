// Route distance in metres and rigid-body pose for the Blender locomotive.
// The track switches to a straight diagonal at z=26.
const K=.05, cut=26, slope=.65;
const curvedArc=z=>.5*(z*Math.hypot(1,K*z)+Math.asinh(K*z)/K);
const cutArc=curvedArc(cut);
export function branchX(z){return z<=0?0:Math.min(.025*z*z,.65*z)}
export function routeDistance(z,diverted){
  if(!diverted||z<=0)return z;
  return z<cut?curvedArc(z):cutArc+(z-cut)*Math.hypot(1,slope);
}
function zAtDistance(s,diverted){
  if(!diverted||s<=0)return s;
  if(s>=cutArc)return cut+(s-cutArc)/Math.hypot(1,slope);
  let z=s/1.3;
  for(let i=0;i<6;i++)z-=(curvedArc(z)-s)/Math.hypot(1,K*z);
  return z;
}
export function locomotivePose(z,diverted){
  const distance=routeDistance(z,diverted);
  const point=d=>{
    const p=zAtDistance(distance-d,diverted);
    return {x:diverted?branchX(p):0,z:p};
  };
  const bogies=[2.05,8.65].map(d=>{
    const p=point(d),a=point(d+.67),b=point(d-.67);
    return {...p,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
  });
  const [front,rear]=bogies,dx=front.x-rear.x,dz=front.z-rear.z;
  const yaw=Math.atan2(dx,dz),stretch=Math.hypot(dx,dz)/6.6;
  const x=front.x+Math.sin(yaw)*2.05*stretch;
  const frontZ=front.z+Math.cos(yaw)*2.05*stretch;
  return {x,z:frontZ,yaw,stretch,bogies,wheelAngle:distance/.42};
}
export function locomotivePoint(p,x,y,z){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  return [p.x+x*c+z*p.stretch*s,y,p.z-x*s+z*p.stretch*c];
}

// Each pair of bogies follows the route independently, including when
// only the locomotive has cleared the points.
export const COACH_COUNT=4, FIRST_COACH=12.2, PITCH=11.8, DOOR_OFFSET=1.1;
export function coachPoses(z,route){
 const s=routeDistance(z,route);
 return Array.from({length:COACH_COUNT},(_,i)=>
  locomotivePose(zAtDistance(s-FIRST_COACH-i*PITCH,route),route));
}

// Conservative horizontal view test for both renderers. Include the coupler
// and roof overhang. A coach can cross the near plane while its origin is behind it.
export function inTrainView(p,cam,halfWidth){
 const x=p.x-cam.x,z=p.z-cam.z,c=Math.cos(cam.a),s=Math.sin(cam.a);
 const ca=Math.cos(p.yaw-cam.a),sa=Math.sin(p.yaw-cam.a);
 const depth=x*s+z*c-5.5*p.stretch*ca;
 const side=x*c-z*s-5.5*p.stretch*sa;
 const far=depth+7.1*p.stretch*Math.abs(ca)+1.5*Math.abs(sa);
 const radius=7.1*p.stretch*Math.abs(sa)+1.5*Math.abs(ca);
 return far>=.18&&Math.abs(side)<=radius+far*halfWidth;
}

// A single nose depth cannot sort a 58 m train against the illustrated world.
// The player stays beside the track. Use the rail at each object's own z,
// preserving the existing back-to-front scenery order within each group.
export function junctionLayers(items,train,cam){
 const side=o=>o.x-(train.route?branchX(o.z):0);
 const cameraSide=Math.sign(side(cam));
 const behind=[],inFront=[];
 for(const item of items){
  // People on the occupied line stay behind the approaching engine until
  // impact. The other line is never removed, even when the train hides it.
  const near=item.route!==Number(train.route)&&side(item)*cameraSide>0;
  (near?inFront:behind).push(item);
 }
 return [...behind,train,...inFront];
}

// Let the last carriage clear the junction before the distant fade begins.
export function journeyTrainAlpha(after){
 const u=Math.max(0,Math.min(1,(after-4600)/900));
 return 1-u*u*(3-2*u);
}
