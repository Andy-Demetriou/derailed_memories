import {COACH_COUNT,DOOR_OFFSET,locomotivePoint} from './locomotive.js';

// Shared illustrator's palette for the depth-tested and Canvas passes.
// Coordinates run from the leading vestibule backwards along the coach.
export function coachPanels(index,boarding=false){
 const panels=[];
 const face=(points,color,side=0,end=0)=>panels.push({points,color,side,end});
 const ink='#191f1d',green='#354640',trim='#ad9565',cream='#998e73';
 for(const s of [-1,1]){
  const rect=(d,w,y,h,c,r=1.22)=>{
   const a=s*r,l=-d-w/2,b=l+w;
   face([[a,y,l],[a,y,b],[a,y+h,b],[a,y+h,l]],c,s);
  };
  rect(-.72,1.48,.65,.18,ink,.28);
  for(const d of [0,10.7])rect(d,.86,.85,1.95,ink,.57);
  for(const bogie of [2.05,8.65]){
   for(const d of [bogie-.67,bogie+.67]){
    for(const [r,x,c] of [[.39,.89,ink],[.23,.91,'#353a35'],[.09,.93,'#625f51']]){
     face(Array.from({length:12},(_,i)=>[s*x,.45+r*Math.cos(i*Math.PI/6),-d+r*Math.sin(i*Math.PI/6)]),c,s);
    }
   }
   rect(bogie,2.22,.46,.25,'#252b28',1);
  }
  rect(5.35,5,.35,.4,'#252b28',1);
  rect(5.35,10.7,.65,.25,ink,1.19);
  const open=boarding&&index===0&&s===1;
  // Cut the side and its paint stripes around the opening. Draw recessed
  // surfaces first so the Canvas painter also hides them behind the jambs.
  if(open)vestibule(face);
  const band=(y,h,color,r)=>{
   if(!open){rect(5.35,10.7,y,h,color,r);return;}
   const a=DOOR_OFFSET-.51,b=DOOR_OFFSET+.51;
   rect(a/2,a,y,h,color,r);
   rect((10.7+b)/2,10.7-b,y,h,color,r);
  };
  band(.88,2.15,green);
  if(open)rect(DOOR_OFFSET,1.02,2.84,.19,green);
  band(1.68,1.12,cream,1.226);
  for(const y of [1,1.6])band(y,.024,trim,1.232);
  rect(5.35,10.7,2.86,.024,trim,1.232);
  for(let i=0;i<6;i++){
   const d=2.35+i*1.2,lit=(i+index*2)%5!==2;
   rect(d,1.03,1.735,.985,'#554e41',1.24);
   rect(d,.95,1.78,.89,lit?['#ba9968','#aa9069','#c8ad7a'][(index+i)%3]:'#364542',1.25);
   rect(d,.95,2.44,.04,'#534d40',1.26);
   rect(d,.036,2.48,.19,'#625a48',1.26);
   for(const k of [-1,1]){
    rect(d+k*.41,.125,1.79,.65,lit?'#866948':'#293732',1.26);
    rect(d+k*.34,.24,1.78,.18,'#484539',1.27);
   }
   rect(d,1.05,1.72,.04,'#b7a783',1.28);
  }
  for(const d of [DOOR_OFFSET,10.7-DOOR_OFFSET]){
   if(open&&d===DOOR_OFFSET){
    for(const k of [-1,1]){
     rect(d+k*.53,.07,.88,1.99,ink,1.245);
     rect(d+k*.49,.018,.91,1.91,'#bf9961',1.252);
     rect(d+k*.59,.034,1.12,.84,trim,1.29);
    }
    rect(d,1.08,2.82,.05,ink,1.245);
    rect(d,1.02,.88,.035,'#cba675',1.26);
    continue;
   }
   rect(d,1.08,.88,1.99,ink,1.245);
   rect(d,.99,.915,1.91,'#44554b',1.255);
   rect(d,.77,1.76,.95,ink,1.265);
   rect(d,.69,1.805,.86,'#cfb582',1.275);
   rect(d,.69,2.46,.035,'#675b46',1.285);
   rect(d,.76,1.05,.53,'#303e38',1.265);
   rect(d,.68,1.09,.45,'#3b4c44',1.275);
   rect(d+.35,.17,1.65,.045,'#dfbe79',1.29);
   for(const k of [-1,1])rect(d+k*.57,.034,1.12,.84,trim,1.29);
   for(const y of [.51,.71,.88])rect(d,1.09,y,.06,'#706956',1.32);
  }
  rect(5.35,10.8,2.97,.1,ink,1.28);
  for(const [a,b,y,h,c] of [[1.28,1.08,3.06,3.23,'#414741'],[1.08,.68,3.23,3.34,'#535751'],[.68,0,3.34,3.38,'#64665c']]){
   face([[s*a,y,.05],[s*b,h,.05],[s*b,h,-10.75],[s*a,y,-10.75]],c,s);
  }

 }
 for(const e of [-1,1]){
  const z=e>0?0:-10.7;
  const end=(x,w,y,h,c,o=0)=>face([[x-w/2,y,z+e*o],[x+w/2,y,z+e*o],[x+w/2,y+h,z+e*o],[x-w/2,y+h,z+e*o]],c,0,e);
  end(0,2.44,.65,2.38,'#2b3833');
  face([[-1.28,3,z],[-1.08,3.23,z],[0,3.38,z],[1.08,3.23,z],[1.28,3,z]],'#383f39',0,e);
  end(0,1.14,.85,1.95,ink,.43);
  end(0,.87,.95,1.73,'#354039',.445);
  end(0,.63,1.81,.72,'#746950',.46);
  if(index===COACH_COUNT-1&&e<0)for(const x of [-.92,.92]){
   end(x,.2,1.21,.22,ink,.03);
   end(x,.13,1.26,.12,'#bf5040',.05);
  }
 }
 return panels;
}

export function paintCoach(p,panels,cam,poly){
 const dx=cam.x-p.x,dz=cam.z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 const x=c*dx-s*dz,z=(s*dx+c*dz)/p.stretch;
 for(const f of panels){
  if(f.side&&x*f.side<1.19)continue;
  if(f.end&&(f.end>0?z<0:z>-10.7))continue;
  poly(f.points.map(v=>locomotivePoint(p,...v)),f.color);
 }
}

// A short oak-lined vestibule with an opal lamp and a brass grab rail.
function vestibule(face){
 const z=-DOOR_OFFSET,a=z-.51,b=z+.51;
 const across=(x,l,r,y,Y,c)=>face([[x,y,l],[x,y,r],[x,Y,r],[x,Y,l]],c,1);
 const wall=(Z,l,r,y,Y,c)=>face([[l,y,Z],[r,y,Z],[r,Y,Z],[l,Y,Z]],c,1);
 const flat=(y,l,r,c)=>face([[l,y,a],[r,y,a],[r,y,b],[l,y,b]],c,1);
 across(.38,a,b,.88,2.84,'#5b4030');
 across(.39,z-.41,z+.41,1.08,2.58,'#362a20');
 across(.4,z-.36,z+.36,1.12,2.54,'#926844');
 across(.41,z-.3,z+.3,1.77,2.45,'#493b2c');
 across(.42,z-.27,z+.27,1.81,2.41,'#d6ac71');
 across(.43,z-.27,z+.27,2.24,2.27,'#785536');
 flat(.89,.38,1.25,'#8f6844');
 flat(2.84,.38,1.22,'#bc9463');
 for(const sign of [-1,1]){
  const end=z+sign*.51;
  wall(end,.38,1.22,.88,2.84,'#674735');
  wall(end-sign*.004,.42,1.19,1.62,2.8,'#b08455');
  wall(end-sign*.009,.46,1.16,1.68,2.72,'#956b46');
  wall(end-sign*.014,.48,1.14,1.72,2.69,'#c49964');
  wall(end-sign*.019,.39,1.22,1.57,1.615,'#dfb77a');
  for(const x of [.51,.67,.83,.99,1.15])wall(end-sign*.02,x,x+.012,.91,1.56,'#483023');
  wall(end-sign*.025,.63,.95,2.34,2.59,'#765439');
  wall(end-sign*.03,.66,.92,2.37,2.56,'#ffe1a0');
  wall(end-sign*.035,.69,.89,2.39,2.54,'#fff0c5');
  wall(end-sign*.04,1.035,1.09,1.16,2.04,'#644a30');
  wall(end-sign*.045,1.04,1.07,1.18,2.02,'#e2bd7f');
 }
}
