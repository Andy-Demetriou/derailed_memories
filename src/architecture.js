// Railway architecture in metres. Opaque, faceted scenery with surface-bound
// details: no billboard rotation, additional asset requests or z-fighting.
const designs={
 cottage:{w:3.15,d:2.55,e:3.1,r:1.65,wall:'#786b58',roof:'#454a43',trim:'#aaa18b',base:'#514e43',kind:'brick',chimney:true,windows:2},
 gatehouse:{w:1.65,d:1.95,e:2.45,r:.9,wall:'#797d68',roof:'#414841',trim:'#b2ad95',base:'#53584b',kind:'wood',windows:1,roofType:'hip'},
 crossingShed:{w:2.35,d:2.8,e:2.55,r:1.15,wall:'#5a5c4b',roof:'#4b4b40',trim:'#827d68',base:'#46473e',kind:'wood',windows:1,service:true,roofType:'lean'},
 signalBox:{w:2.1,d:3.15,e:5.1,r:1.05,wall:'#626c5e',roof:'#404943',trim:'#a6ab97',base:'#514f47',kind:'signal',windows:3},
 relay:{w:2.6,d:2.2,e:2.65,r:.35,wall:'#776d60',roof:'#424a45',trim:'#8a8c7d',base:'#4f5148',kind:'brick',windows:1,service:true,roofType:'flat'},
 equipment:{w:1.6,d:2.0,e:2.1,r:.6,wall:'#656b60',roof:'#414740',trim:'#898d7b',base:'#474c43',kind:'metal',windows:1,service:true,roofType:'lean'},
 station:{w:3.15,d:5.5,e:3.55,r:1.7,wall:'#817767',roof:'#464b43',trim:'#aaa38e',base:'#55534a',kind:'brick',chimney:true,windows:4,canopy:true},
 shelter:{w:1.75,d:3.15,e:2.55,r:.55,wall:'#747568',roof:'#444940',trim:'#aaa38c',base:'#53564b',kind:'shelter',windows:2,canopy:true,roofType:'lean'},
 goods:{w:3.1,d:4.05,e:3.55,r:1.55,wall:'#686253',roof:'#484b42',trim:'#8f8973',base:'#47483f',kind:'wood',windows:2,service:true}
};
const plans=[[],[['cottage',13,3],['gatehouse',-10,5],['crossingShed',-15,23]],[['signalBox',13,2],['relay',-11,13],['equipment',26,26]],[['station',15,3],['shelter',-10,3],['goods',-15,22]]];
// Include the active theme in the raster-cache identity, even if the camera
// and all building geometry are stationary when the setting is changed.
export function architectureViewKey(chapter,cam,W,H,F,winter){
 return [chapter,cam.x,cam.z,cam.a,W,H,F,winter?1:0].join(':');
}
export function buildingLayout(chapter){
 return (plans[chapter]??[]).map(([style,x,z])=>{const s=designs[style];return {type:'building',style,x,z,h:s.e+s.r+(s.chimney?.77:.18),halfX:s.w+(s.canopy?1.35:.35),halfZ:s.d+(s.kind==='signal'?.95:.35)}});
}
export function outsideBuildingLots(chapter,x,z,radius=0){
 return buildingLayout(chapter).every(b=>Math.abs(b.x-x)>b.halfX+radius+1.6||Math.abs(b.z-z)>b.halfZ+radius+1.6);
}
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const shade=(c,v)=>'#'+hex(c).map(n=>Math.round(Math.min(255,n*v)).toString(16).padStart(2,'0')).join('');
const blend=(c,fog,a)=>'#'+hex(c).map((n,i)=>Math.round(n+(hex(fog)[i]-n)*a).toString(16).padStart(2,'0')).join('');
const cache=new Map();
export function buildingMesh(style){
 if(cache.has(style))return cache.get(style);
 const s=designs[style];if(!s)throw Error('Unknown building '+style);
 const {w,d,e,r,wall,roof,trim,base,kind}=s,faces=[];
 function face(p,c,n){const f={p,c,n,details:[]};faces.push(f);return f;}
 function rect(f,map,a,b,x,y,c){if(x>a&&y>b)f.details.push({p:[map(a,b),map(x,b),map(x,y),map(a,y)],c});}
 function box(x0,x1,y0,y1,z0,z1,col){
  face([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],shade(col,1.08),[0,1,0]);
  face([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],shade(col,.89),[0,0,-1]);
  face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],shade(col,.75),[0,0,1]);
  face([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],col,[-1,0,0]);
  face([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],shade(col,.83),[1,0,0]);
 }
 // Draw the plinth on the wall so it cannot cover a door threshold.
 for(const [axis,sign] of [['z',-1],['z',1],['x',-1],['x',1]]){
  const span=axis==='z'?w:d,normal=axis==='z'?[0,0,sign]:[sign,0,0];
  const map=(u,y)=>axis==='z'?[u,y,sign*d]:[sign*w,y,u];
  const light=axis==='x'&&sign===-1?1:sign===-1?.93:.81;
  const tint=c=>shade(c,light),col=tint(wall);
  const f=face([map(-span,0),map(span,0),map(span,e),map(-span,e)],col,normal);
  const R=(a,b,x,y,c)=>rect(f,map,a,b,x,y,tint(c));
  // Masonry courses, shiplap or sheet-metal seams, kept part of their wall.
  if(kind==='brick'||kind==='signal'){
   const top=kind==='signal'?2.62:e-.14;
   for(let y=.49,row=0;y<top;y+=.25,row++){
    R(-span,y,span,y+.016,shade(wall,.82));
    for(let x=-span+.36+(row%2)*.23;x<span-.02;x+=.46)R(x,y-.22,x+.012,y,shade(wall,.88));
   }
  }else if(kind==='metal'){
   for(let x=-span+.12;x<span;x+=.22)R(x,.35,x+.025,e,shade(wall,.72));
  }else{
   for(let y=.53;y<e;y+=.19)R(-span,y,span,y+.024,shade(wall,.78));
  }
  R(-span,0,span,.32,base);R(-span,e-.14,span,e,trim);
  R(-span,.32,-span+.13,e-.14,trim);R(span-.13,.32,span,e-.14,trim);
  function window(c,y,width,height,warm=false){
   let a=c-width/2,b=c+width/2;
   R(a-.11,y-.10,b+.11,y+height+.10,base);
   R(a-.065,y-.06,b+.065,y+height+.055,trim);
   R(a,y,b,y+height,warm?'#a89b75':'#263532');
   R(a+.035,y+.035,b-.035,y+height*.48,warm?'#726d53':'#384944');
   if(warm){
    // A narrow line of lamplight beneath the blind.
    R(a+.04,y+.04,b-.04,y+height*.15,'#c3a674');
    R(a,y+height*.82,b,y+height,'#766d54');
    R(a,y+height*.80,b,y+height*.83,'#534e40');
   }
   R(a,y+height*.50,b,y+height*.50+.055,trim);
   R(c-.027,y,c+.027,y+height,trim);
   R(a-.13,y-.115,b+.13,y-.035,trim);
  }
  function door(c,width,height,wide=false){
   const a=c-width/2,b=c+width/2;
   R(a-.09,0,b+.09,height+.1,trim);
   R(a,0,b,height,'#363e35');
   for(let x=a+.14;x<b-.03;x+=.19)R(x,0,x+.022,height-.05,'#4c5346');
   if(wide){R(a,height*.48,b,height*.52,trim);R(c-.035,0,c+.035,height,base);}
   else R(b-.18,1.05,b-.10,1.13,'#b1a37d');
  }
  const front=axis==='x'&&sign===-1 || axis==='z'&&sign===-1;
  if(kind==='signal'){
   R(-span,2.56,span,2.76,trim);R(-span,2.76,span,e-.14,'#72796a');
   const n=axis==='x'?4:3;
   for(let i=0;i<n;i++){let c=(i+.5)*span*2/n-span;if(axis==='z'&&sign===-1&&i===2)continue;window(c,2.93,span*2/n-.23,1.83,front&&i===1);}
   // The upper gallery opens onto the landing. Keep the stair wall clear.
   if(axis==='z'&&sign===-1){
    R(w-1.04,2.65,w-.13,4.91,trim);
    R(w-.98,2.65,w-.19,4.82,'#28322e');
    R(w-.98,2.65,w-.19,2.73,base);
   }else if(axis==='x'&&sign===-1){
    door(-1.42,.95,2.16);window(.94,1.04,.82,.90);
   }else window(0,1.04,.82,.90);
  }else if(kind==='shelter'){
   if(axis==='x') {R(-span+.23,.47,span-.23,e-.20,'#323c35');R(-span+.23,.46,span-.23,.88,'#554f40');for(const c of [-span*.46,span*.46])window(c,1.25,span*.72,.83);}
   else{window(0,1.16,span*1.1,.82);}
  }else if(s.service){
   if(axis==='z'&&sign===-1 || (style==='goods'&&front))door(0,Math.min(span*1.38,style==='goods'?3.15:1.45),e-.40,true);
   else window(0,e*.52,Math.min(1.25,span),.65);
  }else{
   const n=axis==='x'?s.windows:Math.min(s.windows,2);
   let doorHere=front&&!(style==='gatehouse'&&axis==='x');
   if(doorHere)door(0,.92,2.13);
   for(let i=0;i<n;i++){const c=(i+.5)*2*span/n-span;if(doorHere&&Math.abs(c)<.80)continue;window(c,1.09,Math.min(1.08,span*1.45/n),Math.min(1.27,e-1.48),front&&((style==='station'&&i===n-1)||(style==='cottage'&&i===0)));}
  }
  if(s.roofType==='lean'){
   if(axis==='z')face([map(-w,e),map(w,e),map(w,e+r)],tint(wall),normal);
   else if(sign===1)face([map(-span,e),map(span,e),map(span,e+r),map(-span,e+r)],tint(wall),normal);
  }else if(axis==='z'&&!s.roofType){
   const g=face([map(-w,e),map(w,e),map(0,e+r)],tint(wall),normal);
   rect(g,map,-.20,e+.08,.20,e+Math.min(.25,r*.35),tint(base));
  }
 }
 const ew=w+.24,ed=d+.28,edge=e+.04,ridge=e+r+.12;
 if(s.roofType==='flat'){
  box(-ew,ew,e,e+.16,-ed,ed,roof);
  for(const sign of [-1,1]){box(sign*ew-.045,sign*ew+.045,e+.16,e+.30,-ed,ed,shade(roof,.82));box(-ew,ew,e+.16,e+.30,sign*ed-.045,sign*ed+.045,shade(roof,.82));}
 }else if(s.roofType==='lean'){
  const map=(u,z)=>[-ew+2*ew*u,edge+(ridge-edge)*u,z];
  const c=shade(roof,1.02);
  const p=[map(0,-ed),map(1,-ed),map(1,ed),map(0,ed)];
  const f=face(p,c,[-(ridge-edge),2*ew,0]);
  for(const u of [0,1]){
   const [x,y]=map(u,0);
   face([[x,y,-ed],[x,y,ed],[x,y-.085,ed],[x,y-.085,-ed]],shade(trim,.68),[u?1:-1,0,0]);
  }
  for(let z=-ed+.12;z<ed;z+=.22)rect(f,map,0,z,1,z+.017,shade(c,.72));
  for(const sign of [-1,1])face([map(0,sign*ed),map(1,sign*ed),[-ew+2*ew,map(1,sign*ed)[1]-.085,sign*ed],[-ew,edge-.085,sign*ed]],shade(trim,.68),[0,0,sign]);
 }else{
  // Hipped gatehouse versus long ridge on the larger houses.
  const hip=s.roofType==='hip',rd=hip?Math.max(.35,ed-ew*.78):ed;
  for(const sign of [-1,1]){
   const map=(u,z)=>[sign*ew*u,ridge+(edge-ridge)*u,z*(rd+(ed-rd)*u)/ed];
   const c=shade(roof,sign===-1?1.08:.79);
   const p=[map(0,-ed),map(1,-ed),map(1,ed),map(0,ed)];
   const f=face(p,c,[sign*(ridge-edge),ew,0]);
   // Only the perimeter is exposed below a pitched roof. A full underside
   // can sort in front of the opposite wall when viewed along the eaves.
   face([[sign*ew,edge,-ed],[sign*ew,edge,ed],[sign*ew,edge-.09,ed],[sign*ew,edge-.09,-ed]],shade(trim,.68),[sign,0,0]);
   for(let t=.12;t<1;t+=.12)rect(f,map,t,-ed,t+.012,ed,shade(c,.75));
   for(let z=-ed+.32;z<ed;z+=.48)rect(f,map,0,z,1,z+.012,shade(c,.86));
   rect(f,map,.96,-ed,1,ed,shade(trim,.65));
  }
  if(hip)for(const sign of [-1,1])face([[-ew,edge,sign*ed],[ew,edge,sign*ed],[0,ridge,sign*rd]],shade(roof,sign===-1?.92:.77),[0,ed-rd,sign*(ridge-edge)]);
  else for(const sign of [-1,1])for(const side of [-1,1])face([[0,ridge,sign*ed],[side*ew,edge,sign*ed],[side*ew,edge-.09,sign*ed],[0,ridge-.09,sign*ed]],shade(trim,.68),[0,0,sign]);
  box(-.075,.075,ridge-.025,ridge+.06,-rd,rd,roof);
 }
 if(s.chimney){box(-w*.42,-w*.42+.53,e+.4,ridge+.55,-d*.39,-d*.39+.52,shade(wall,.83));box(-w*.42-.06,-w*.42+.59,ridge+.50,ridge+.65,-d*.39-.06,-d*.39+.58,base);}
 if(s.canopy){
  for(const sign of [-1,1]){
   const x=sign*(w+1.25),y=e-.48;
   face([[sign*w,y+.27,-d],[x,y,-d],[x,y,d],[sign*w,y+.27,d]],shade(roof,1.05),[sign*.27,1.25,0]);
   box(x-.065,x+.065,y-.10,y,-d,d,trim);
   for(const z of [-d+.18,0,d-.18])box(x-.044,x+.044,0,y-.08,z-.044,z+.044,shade(trim,.72));
  }
 }
 if(kind==='signal'){
  // External timber stair and landing on the near gable.
  const top=2.65;
  for(let i=0;i<12;i++){
   const x=-w+.04+i*.285,y=(i+1)*top/12;
   box(x,x+.285,y-.095,y,-d-.80,-d-.08,shade(base,1.15));
  }
  box(w-1.04,w-.08,top-.12,top,-d-.80,-d,base);
  face([[-w+.04,.055,-d-.81],[1.36,top-.14,-d-.81],[1.36,top,-d-.81],[-w+.04,.21,-d-.81]],base,[0,0,-1]);
  for(const i of [0,4,8,11]){
   const x=-w+.12+i*.285,y=(i+1)*top/12;
   box(x-.025,x+.025,y,y+.80,-d-.79,-d-.74,trim);
  }
  face([[-w+.12,.97,-d-.78],[w-.20,3.36,-d-.78],[w-.20,3.43,-d-.78],[-w+.12,1.04,-d-.78]],trim,[0,0,-1]);
 }
 cache.set(style,faces);return faces;
}
// Sort opaque face groups (surface details remain attached to their parent).
// The game's existing clipped perspective projection draws the actual polygons.
export function drawBuilding(o,cam,local,poly,fog,dist,groundAt=()=>0){
 const faces=buildingMesh(o.style),visible=[],level=groundAt(o.x,o.z),haze=Math.min(.7,Math.max(0,(dist-10)/100));
 for(const f of faces){
  const p=f.p[0],n=f.n;
  if((cam.x-o.x-p[0])*n[0]+(1.65-level-p[1])*n[1]+(cam.z-o.z-p[2])*n[2]<=0)continue;
  const depth=f.p.reduce((sum,[x,y,z])=>sum+local(x+o.x,z+o.z)[1],0)/f.p.length;
  visible.push({f,depth});
 }
 visible.sort((a,b)=>b.depth-a.depth);
 const transform=p=>p.map(([x,y,z])=>[x+o.x,y===0?groundAt(x+o.x,z+o.z):y+level,z+o.z]);
 const detail=dist<60;
 for(const {f} of visible){poly(transform(f.p),blend(f.c,fog,haze));if(detail)for(const p of f.details)poly(transform(p.p),blend(p.c,fog,haze));}
}
