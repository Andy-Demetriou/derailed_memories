// Scenery only. The document remains the sole interaction on the seat.
export function benchScene(chapter,phase){
 if(phase==='station'||phase==='reflection')return {document:0,items:[]};
 return {document:chapter,items:[[],['cup','blue'],['pencil'],['flask']][chapter]??[]};
}
// Shared pencil profile along the grain of the wood, in metres.
const pencil=[
 [0,.011,.005,.005,'#965e52'],
 [.011,.02,.0053,.0053,'#b3a589'],
 [.02,.149,.005,.005,'#c09245'],
 [.149,.166,.005,.0015,'#e1c598'],
 [.166,.17,.0015,0,'#292822']
];
const circle=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
export function benchDetails(items,o,seat,poly){
 for(const [index,kind] of items.entries()){
  const x=o.x+seatSpots[index].x,z=o.z+(index ? -.08 : .05),base=seat;
  const scale=.76;
  const ring=(r,h)=>circle.map(([a,b])=>[x+a*r*scale,base+h*scale,z+b*r*scale]);
  function band(r,h,R,H,colours){
   const low=ring(r,h),high=ring(R,H);
   for(let i=0;i<16;i++){
    const j=(i+1)%16;
    if(circle[i][1]+circle[j][1]>0)continue;
    poly([low[i],low[j],high[j],high[i]],colours[Math.floor((i-8)*colours.length/8)]);
   }
  }
  if(kind==='pencil'){
   const point=(u,v,h)=>[x+u,base+h,z+v-u*.1];
   poly([point(0,-.008,0),point(.17,-.008,0),point(.17,.006,0),point(0,.006,0)],'rgba(18,14,9,.45)');
   for(const [a,b,r,R,c] of pencil){
    poly([point(a,-r,.005),point(b,-R,.005),point(b,R,.005),point(a,r,.005)],c);
    poly([point(a,-r,.005),point(b,-R,.005),point(b,0,.005+R),point(a,0,.005+r)],c);
    poly([point(a,0,.005+r),point(b,0,.005+R),point(b,R,.005),point(a,r,.005)],c);
   }
   continue;
  }
  poly(ring(.075,0),'rgba(16,15,12,.32)');
  const metal=['#54574e','#93917e','#b6af97','#686957'];
  if(kind==='flask'){
   band(.054,0,.054,.245,['#323c36','#536054','#667060','#39443d']);
   band(.054,0,.055,.017,metal);band(.054,.245,.04,.27,metal);
   band(.042,.27,.042,.326,metal);poly(ring(.042,.326),'#b9b39d');
   continue;
  }
  const side=index?-1:1;
  const handle=(a,b,y,Y)=>poly([[a,y],[b,y],[b,Y],[a,Y]].map(([u,v])=>[x+side*u*scale,base+v*scale,z]),'#a29d87');
  handle(.046,.089,.083,.096);handle(.078,.089,.028,.088);handle(.046,.089,.022,.034);
  band(.049,0,.055,.112,kind==='blue'?['#38494b','#526465','#72817b','#485855']:['#878574','#b4ac95','#cac3ab','#918e7c']);
  band(.055,.107,.058,.115,['#343f40']);poly(ring(.058,.115),'#444d49');
  poly(ring(.051,.115),'#bbb49e');poly(ring(.045,.115),'#574f40');
 }
}

// Local seat coordinates measured on station_bench.glb after its half-turn.
// Both centres fall on the flat parts of the slats, inside the iron supports.
export const seatSpots=[{x:-.378,z:.069},{x:-.245,z:-.141}];
export function createSeatItem(T,kind){
 const group=new T.Group();
 function add(geometry,color,y){
  const part=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.72,side:T.DoubleSide}));
  part.position.y=y;group.add(part);return part;
 }
 function cylinder(a,b,h,y,c){return add(new T.CylinderGeometry(a,b,h,24),c,y+h/2)}
 function flat(geometry,color,y){const face=add(geometry,color,y);face.rotation.x=-Math.PI/2;return face}
 if(kind==='pencil'){
  for(const [a,b,r,R,c] of pencil){
   const part=add(new T.CylinderGeometry(R,r,b-a,6),c,.0053);
   part.rotation.z=-Math.PI/2;
   part.position.x=(a+b)/2;
  }
  const shadow=flat(new T.PlaneGeometry(.168,.014),'#20170e',.0003);
  shadow.position.x=.084;
  Object.assign(shadow.material,{transparent:true,opacity:.45,depthWrite:false});
  group.rotation.y=.1;
  return group;
 }
 const shade=flat(new T.CircleGeometry(.049,24),'#17140e',.0004);
 Object.assign(shade.material,{transparent:true,opacity:.48,depthWrite:false});
 if(kind==='flask'){
  cylinder(.043,.034,.236,0,'#4d5c51');
  cylinder(.036,.034,.014,0,'#888877');
  cylinder(.032,.043,.023,.236,'#858574');
  cylinder(.034,.034,.048,.259,'#aba993');
  return group;
 }
 const enamel=kind==='blue'?'#587780':'#c9c0a6';
 const profile=[[0,0],[.034,0],[.037,.004],[.043,.091],[.04,.091],[.034,.009],[0,.009]];
 add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),enamel,0);
 flat(new T.TorusGeometry(.0415,.0026,8,32),'#354449',.091);
 flat(new T.CircleGeometry(.039,32),'#473528',.079);
 const curve=new T.CubicBezierCurve3(...[[.038,.075],[.079,.086],[.078,.019],[.037,.023]].map(([x,y])=>new T.Vector3(x,y,0)));
 add(new T.TubeGeometry(curve,16,.005,8,false),enamel,0);
 group.rotation.y=kind==='blue'?Math.PI+.4:-.5;
 return group;
}
