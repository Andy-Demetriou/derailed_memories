// The camera stays on the passenger side of the rails. Order by which
// side of the track each object occupies, even when the train moves away.
export function stationLayers(items,train){
 const far=[],near=[];
 for(const item of items){
  if(item.type==='memory'||item.type==='suitcase')near.push(item);
  else if(item.type==='pole'&&item.z>=-24&&item.z<=0)continue;
  else if((item.type==='tree'||item.type==='cover')&&Math.abs(item.x)<7.6&&item.z>=-25&&item.z<1)continue;
  else far.push(item);
 }
 return [...far,{type:'oppositeDeck'},...(train?[train]:[]),{type:'platform'},...near];
}

export function drawPlatform(opposite,{poly,project,g,winter,cam}){
 const slab=winter?'#838883':'#716e60',edge=winter?'#b6bbb6':'#c6bda3';
 const iron='#293630',light='#667267',brass='#b39a65';
 const flat=(x,X,y,z,Z,c)=>poly([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],c);
 const front=(x,X,y,Y,z,c)=>poly([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],c);
 const side=(x,y,Y,z,Z,c)=>poly([[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z]],c);
 if(opposite){
  side(-1.76,0,.54,-25,11,'#423f37');
  for(let z=-25;z<11;z+=2)side(-1.755,0,.54,z,z+.045,'#302f29');
  side(-1.73,.48,.59,-25,11,edge);
  flat(-4.8,-1.73,.59,-25,11,slab);
  flat(-2.07,-1.73,.595,-25,11,edge);
  return;
 }
 // Paving meets the bench feet and terminates before the points.
 flat(1.64,7.25,.018,-25,.65,'#444740');
 for(let i=0;i<19;i++){
  const z=.65-i*1.35;
  for(let j=0;j<5;j++){
   const x=2.02+j*1.045;
   flat(x,x+1.033,.019,z-1.335,z,[slab,'#67695f','#706e62','#797669'][(i*7+j*3+i*j)%4]);
  }
  flat(1.64,2.01,.021,z-1.325,z,edge);
 }
 flat(2.19,2.27,.022,-25,.65,'#cfb677');
 flat(2.28,2.3,.022,-25,.65,'#4c493c');
 // Cantilevered ironwork keeps the train side clear.
 flat(1.74,7.25,3.64,-24,-2,'#393d36');
 for(let i=0;i<14;i++)flat(1.8+i*.4,1.83+i*.4,3.63,-24,-2,'#242c28');
 side(1.76,3.45,3.68,-24,-2,iron);
 side(1.765,3.45,3.49,-24,-2,light);
 const bays=[-2.1,-5.25,-8.4,-11.55,-14.7,-17.85,-21,-23.95];
 bays.sort((a,b)=>Math.abs(b-cam.z)-Math.abs(a-cam.z));
 for(const z of bays){
  front(5.98,6.13,0,3.6,z,iron);
  front(5.98,6.01,0,3.6,z,light);
  front(5.91,6.2,0,.44,z,iron);
  front(5.87,6.23,.41,.46,z,light);
  for(const x of [4.72,7.13])poly([[6,2.55,z],[6.1,2.64,z],[x,3.59,z],[x-.17,3.59,z]],iron);
  front(1.75,7.25,3.47,3.64,z,iron);
  front(1.75,7.25,3.46,3.49,z,light);
  if(z===-8.4)continue;
  front(3.82,3.85,3.14,3.47,z,iron);
  front(3.72,3.95,3.01,3.17,z,'#e9d4a0');
  front(3.64,4.03,3.15,3.21,z,iron);
  const p=project(3.84,3.09,z),q=project(4.36,3.09,z);
  if(p&&q&&p[2]>1){
   const r=Math.abs(q[0]-p[0]);
   if(r<1)continue;
   const glow=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);
   glow.addColorStop(0,'#ffe0a958');glow.addColorStop(1,'#ffe0a900');
   g.fillStyle=glow;g.fillRect(p[0]-r,p[1]-r,2*r,2*r);
  }
 }
 drawSign({g,project,front,iron,brass});
}

// Project the enamel sign and clock onto the same beam as the suspension rods.
function drawSign({g,project,front,iron,brass}){
 const z=-8.4;
 for(const x of [2.84,3.61,4.84])front(x-.014,x+.014,3.06,3.49,z,iron);
 const a=project(2.84,2.81,z),b=project(5.04,2.81,z),c=project(2.84,1.81,z);
 if(!a||!b||!c||b[0]<=a[0])return;
 g.save();
 g.transform((b[0]-a[0])/2.2,(b[1]-a[1])/2.2,0,c[1]-a[1],a[0],a[1]);
 g.fillStyle=iron;g.fillRect(.56,-.27,1.64,.54);
 g.strokeStyle='#c4bda4';g.lineWidth=.012;g.strokeRect(.595,-.235,1.57,.47);
 g.fillStyle='#e4dbc3';g.save();g.scale(.005,.005);g.font='bold 41px Georgia,serif';g.textAlign='center';
 g.fillText('PLATFORM  1',276,14.6,284);g.restore();
 const disc=(r,color)=>{g.fillStyle=color;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill()};
 disc(.371,iron);disc(.329,brass);disc(.312,'#d5cbb1');
 g.fillStyle='#282e29';
 for(let i=0;i<12;i++){
  g.fillRect(-.011,-.288,.022,i%3===0?.072:.045);
  g.rotate(Math.PI/6);
 }
 for(const [angle,len,w] of [[338.5,.178,.032],[102,.256,.021]]){
  g.save();g.rotate(angle*Math.PI/180);g.fillRect(-w/2,-len,w,len+.04);g.restore();
 }
 disc(.028,iron);g.restore();
}

// The pocket door slides into the wall. Crop each panel at the reveal
// rather than allowing it to slide over the adjacent compartment.
export function drawPocketDoor(poly,z,open){
 if(open>=1)return;
 const center=z+open*1.02;
 const panel=(offset,width,y,h,x,c)=>{
  const l=Math.max(z-.51,center+offset-width/2),r=Math.min(z+.51,center+offset+width/2);
  if(l<r)poly([[x,y,l],[x,y,r],[x,y+h,r],[x,y+h,l]],c);
 };
 panel(0,1.02,.88,1.96,1.25,'#191f1d');
 panel(0,.99,.915,1.91,1.255,'#44554b');
 panel(0,.77,1.76,.95,1.265,'#191f1d');
 panel(0,.69,1.805,.86,1.275,'#cfb582');
 panel(0,.69,2.46,.035,1.285,'#675b46');
 panel(0,.76,1.05,.53,1.265,'#303e38');
 panel(0,.68,1.09,.45,1.275,'#3b4c44');
 panel(-.35,.17,1.65,.045,1.29,'#dfbe79');
}

// Render on top of the near platform slab. Four treads and the threshold
// make five even rises from the paving to the carriage floor.
export function drawBoardingSteps(poly,z,extension){
 if(extension<=0)return;
 const start=1.22,depth=.26*extension,ground=.019;
 const a=z-.5,b=z+.5;
 const flat=(x,X,y,c)=>poly([[x,y,a],[X,y,a],[X,y,b],[x,y,b]],c);
 const riser=(x,y,Y,c)=>poly([[x,y,a],[x,y,b],[x,Y,b],[x,Y,a]],c);
 const base=.51+(ground-.51)*extension;
 const step=(.89-base)/5;
 if(extension>.4)flat(start+.4,start+4*depth+.075,ground+.004,'rgba(27,24,17,.38)');
 // Iron stringers connect all treads to the sill and landing.
 for(const Z of [a,b]){
  const x=start+.05,X=x+depth*4;
  poly([[x,.89-step,Z],[X,base+step,Z],[X,base,Z],[x,.89-2.55*step,Z]],'#36332b');
 }
 riser(start+.05,.89-step,.89,'#45382b');
 flat(start,start+.05,.89,'#c2a171');
 for(let i=0;i<4;i++){
  const x=start+.05+i*depth,X=x+depth,y=.89-(i+1)*step;
  const bottom=y-step;
  poly([[x,bottom,b],[X,bottom,b],[X,y,b],[x,y,b]],'#352e25');
  poly([[x,bottom,a],[X,bottom,a],[X,y,a],[x,y,a]],'#41392c');
  riser(X,bottom,y,'#302f29');
  flat(x,X,y,i%2?'#76624b':'#816a4f');
  flat(x+.12*depth,x+.17*depth,y+.001,'#514638');
  flat(x+.47*depth,x+.52*depth,y+.001,'#514638');
  flat(X-.13*depth,X,y+.002,'#d0b078');
  riser(X,y-.026,y,'#9b7849');
 }
}
