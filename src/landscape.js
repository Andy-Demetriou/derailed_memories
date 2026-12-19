// Deterministic illustrated landscape. Sprites are generated once, terrain is
// cached by camera pose, and the two railway corridors remain free of scenery.
import { branchX } from './locomotive.js';
import { outsideBuildingLots } from './architecture.js';
import { snowify, WINTER_FOG, WINTER_GROUND, WINTER_HAZE } from './winter.js';
export function rng(seed){return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export function clearance(x,z){
  // Conservative distance measured in x (with allowance for the curved route).
  const slope=z>0?Math.min(1.3,.05*z):0;
  return Math.min(Math.abs(x),z>0?Math.abs(x-branchX(z))/Math.hypot(1,slope):Infinity);
}
export function groundHeight(x,z){
  const d=clearance(x,z);
  const rise=smooth((d-8)/16);
  const hills=.43+.31*Math.sin(x*.071+z*.033)+.25*Math.cos(z*.087-x*.048)+.19*Math.sin(x*.16+z*.13);
  return -.24+rise*Math.max(.06,hills);
}
const shapeWidths=[.69,.74,.66,.65,.62,.79,.40,.43,.45,.48,.50,.44];
export function woodlandLayout(chapter,min=-155,max=145){
  const r=rng(82+chapter*912),trees=[],cover=[];
  const allowed=(x,z,radius)=>clearance(x,z)>6.2+radius&&outsideBuildingLots(chapter,x,z,radius);
  // A broad grid produces natural negative space; groves modulate density.
  for(let z=min+3;z<max;z+=6.6)for(let x=-108;x<110;x+=6.6){
    const X=x+(r()-.5)*5.7,Z=z+(r()-.5)*5.7;
    const grove=.5+.26*Math.sin(X*.095+Z*.043)+.20*Math.cos(Z*.105-X*.067);
    const sprite=Math.floor(r()*12),h=(sprite<6?5.4:7.1)+r()*(sprite<6?5.6:6.2),width=h*shapeWidths[sprite]*(.88+r()*.26);
    if(r()>.38+grove*.36||!allowed(X,Z,width*.5))continue;
    trees.push({x:X,z:Z,y:groundHeight(X,Z),h,width,type:'tree',sprite,flip:r()<.5});
  }
  // Trackside trees are spaced well outside the passenger path and switch.
  for(let z=min+10;z<max;z+=10.5)for(const side of [-1,1]){
    const Z=z+(r()-.5)*5,base=side<0?0:branchX(Z);
    const x=base+side*(10.2+r()*5.8),sprite=Math.floor(r()*12),h=5+r()*5,width=h*shapeWidths[sprite];
    if(allowed(x,Z,width*.5)&&!trees.some(t=>Math.hypot(t.x-x,t.z-Z)<4.0))trees.push({x,z:Z,y:groundHeight(x,Z),h,width,type:'tree',sprite,flip:r()<.5});
  }
  // Ferns, brown grass, bramble and rocks sit beyond the engineered ballast.
  for(let i=0;i<1000;i++){
    const z=-85+r()*170,side=r()<.5?-1:1;
    const x=(side<0?0:branchX(z))+side*(5.5+Math.pow(r(),1.5)*29);
    const sprite=Math.floor(r()*9),h=sprite>=6?.12+r()*.30:.23+r()*.70,width=h*(sprite>=6?1.6:1.4);
    if(clearance(x,z)<5.6+width*.5||!allowed(x,z,0))continue;
    cover.push({x,z,y:groundHeight(x,z),h,width,type:'cover',sprite,flip:r()<.5});
  }
  return [...trees,...cover];
}
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function path(c,points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()}
function stroke(c,a,b,w,color){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function organic(c,r,x,y,rx,ry,color,n=23){
  const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=.79+r()*.30;p.push([x+Math.cos(a)*rx*rr,y+Math.sin(a)*ry*rr]);}c.beginPath();c.moveTo((p[0][0]+p.at(-1)[0])/2,(p[0][1]+p.at(-1)[1])/2);for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}c.closePath();c.fillStyle=color;c.fill();
}
function treeSprite(seed,index){
  const cv=makeCanvas(256,384),c=cv.getContext('2d'),r=rng(seed),base=374;
  const conifer=index>=6, winter=index===1||index===4, birch=index===2||index===4;
  // Keep every fork and leaf inside the atlas, while preserving ground contact.
  if(!conifer){c.translate(128,base);c.scale(.72,.79);c.translate(-128,-base);}
  const wood=birch?'#777d70':'#363b32',shade=birch?'#484e46':'#222b25';
  const lean=(r()-.5)*32,top=conifer?17:54;
  const at=t=>128+lean*t+Math.sin(t*4.3)*8;
  function limb(x,y,X,Y,w,end=1){
    const a=Math.atan2(Y-y,X-x)+Math.PI/2,dx=Math.cos(a),dy=Math.sin(a);
    path(c,[[x+dx*w/2,y+dy*w/2],[X+dx*end/2,Y+dy*end/2],[X-dx*end/2,Y-dy*end/2],[x-dx*w/2,y-dy*w/2]],wood);
    stroke(c,[x-dx*w*.25,y-dy*w*.25],[X,Y],Math.max(.7,w*.2),shade);
  }
  const trunk=conifer?10:birch?8:16;
  // Flared root silhouette has an actual ground contact, not a transparent stump.
  path(c,[[108,base],[119,base-20],[122,base-44],[134,base-44],[137,base-15],[149,base],[132,base-4],[122,base-2]],shade);
  let px=128,py=base;
  for(let i=1;i<=11;i++){const t=i/11,x=at(t),y=base-(base-top)*t;limb(px,py,x,y,trunk*(1-(i-1)/12),Math.max(1,trunk*(1-t)));px=x;py=y;}
  if(conifer){
    // Continuous conifer boughs with ragged, drooping edges and darker cores.
    const leanShape=.84+r()*.22,variation=index%3;
    for(let level=0;level<16;level++){
      const t=.17+level*.054,y=base-(base-top)*t,x=at(t);
      const width=106*Math.pow(1-t,variation===0?.65:variation===1?1.1:.85)*leanShape;
      const span=width*(.85+r()*.18),depth=21+24*(1-t);
      const pts=[[x,y-depth*.78]];
      for(let j=0;j<=8;j++){const u=j/8;pts.push([x+u*span,y-depth*.5+u*depth*.72+(r()-.5)*9]);}
      for(let j=8;j>=0;j--){const u=j/8;pts.push([x+u*span,y+depth*.42+(r()-.5)*13-u*6]);}
      for(let j=0;j<=8;j++){const u=j/8;pts.push([x-u*span*(.85+r()*.15),y+depth*.43+(r()-.5)*12-u*6]);}
      for(let j=8;j>=0;j--){const u=j/8;pts.push([x-u*span*.93,y-depth*.5+u*depth*.72+(r()-.5)*9]);}
      path(c,pts,['#29372f','#304034','#334337'][level%3]);
      for(const side of [-1,1]){
        for(let j=0;j<12;j++){
          const u=.07+r()*.85,X=x+side*span*u,Y=y+(r()-.5)*depth*.56;
          stroke(c,[X-side*6,Y+3],[X+side*(6+r()*9),Y-2-r()*4],.6+r()*1.4,['#3b4a3c','#435044','#26342b'][j%3]);
        }
      }
    }
    organic(c,r,at(.94),top+19,8,30,'#324237',17);
  }else{
    const crowns=[];
    // Multiple forks and smaller branchlets; winter variants expose the structure.
    for(let i=0;i<11;i++){
      const t=.26+i*.061,side=i%2===0?-1:1,y=base-(base-top)*t,x=at(t);
      const len=(60+45*Math.sin(t*Math.PI))*(1-t*.34)*(.76+r()*.37);
      const X=x+side*len*.62,Y=y-len*.42;
      limb(x,y,X,Y,(1-t)*8+2,2.4);
      for(let j=0;j<3;j++){
        const ex=X+side*(12+r()*30)*(j===0?1:j===1?.35:-.4);
        const ey=Y-14-r()*35;
        limb(X,Y,ex,ey,2.4,.8);
        for(let k=0;k<3;k++){
          const tx=ex+(r()-.5)*31,ty=ey-7-r()*22;
          limb(ex,ey,tx,ty,.9,.35);
          if(!winter||r()<.13)crowns.push([tx,ty,14+r()*19,12+r()*20]);
        }
        if(!winter)crowns.push([ex,ey,22+r()*15,18+r()*20]);
      }
    }
    const cols=index===3?['#414435','#494a38','#50503e','#3d4435']:['#344237','#394739','#40503e','#465341'];
    for(const [x,y,rx,ry] of crowns){organic(c,r,x,y,rx,ry,cols[Math.floor(r()*3)]);organic(c,r,x-rx*.17,y-ry*.24,rx*.68,ry*.54,cols[2+Math.floor(r()*2)]);for(let j=0;j<14;j++){const a=r()*Math.PI*2,rr=Math.sqrt(r())*.78;organic(c,r,x+Math.cos(a)*rx*rr,y+Math.sin(a)*ry*rr,2+r()*5,2+r()*4,cols[Math.floor(r()*4)],9);}}
    if(birch)for(let i=0;i<15;i++){const t=.04+r()*.61,y=base-(base-top)*t,x=at(t);stroke(c,[x-2,y],[x+2,y-1],1+r()*1.6,'#343c36');}
  }
  return cv;
}
function coverSprite(i){
  const c=makeCanvas(96,72),g=c.getContext('2d'),r=rng(385+i*113);
  if(i<3){ // sedges and fern-like fronds
    const colors=['#555b3f','#626348','#414f3d'];
    for(let j=0;j<14;j++){
      const x=48+(r()-.5)*72,y=19+r()*37,base=48+(r()-.5)*14;
      g.strokeStyle=colors[j%3];g.lineWidth=.8+r()*1.4;g.beginPath();g.moveTo(base,67);g.quadraticCurveTo(base+(x-base)*.3,y+12,x,y);g.stroke();
      if(i===1)for(let k=1;k<5;k++){let t=k/5,X=base+(x-base)*t,Y=67+(y-67)*t;stroke(g,[X-5*(1-t),Y-3],[X,Y],1.4,colors[j%3]);stroke(g,[X+5*(1-t),Y-3],[X,Y],1.4,colors[j%3]);}
    }
  }else if(i<6){
    for(let j=0;j<17;j++){const x=16+r()*64,y=32+r()*26;stroke(g,[48,67],[x,y],1.2,'#3f493a');organic(g,r,x,y,5+r()*8,5+r()*7,['#414e3b','#4f5b43','#5e6247'][j%3],11);}
  }else{
    for(let j=0;j<3;j++){const x=20+j*23,y=57+r()*5;path(g,[[x-15,y],[x-12,y-12],[x-4,y-18],[x+11,y-15],[x+16,y],[x+7,y+6],[x-10,y+5]],'#51544a');path(g,[[x-12,y-12],[x-4,y-18],[x+11,y-15],[x+7,y-8],[x-3,y-5]],'#727569');}
  }
  return c;
}
export function createWoodlandSprites(winter=false){
  let trees=Array.from({length:12},(_,i)=>treeSprite(791*i+22,i));
  let cover=Array.from({length:9},(_,i)=>coverSprite(i));
  // Winter: frost every upward-facing edge before the distance haze is baked in.
  if(winter){trees=trees.map((t,i)=>snowify(t,{depth:i>=6?6:5,seed:300+i}));cover=cover.map((c,i)=>snowify(c,{depth:i<6?4:7,seed:700+i}))}
  // Haze baked into colors, never by reducing a tree's opacity.
  const haze=trees.map(src=>[src,...[.20,.39,.57,.73].map(amount=>{
    const c=makeCanvas(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba('+(winter?WINTER_HAZE:'155,167,154')+','+amount+')';g.fillRect(0,0,c.width,c.height);return c;
  })]);
  return {trees,cover,haze};
}
export function drawVegetation(g,o,x,y,k,dist,sprites){
  const h=o.h*k,w=o.width*k;
  if(o.type==='cover'&&dist>38)return;
  if(dist>120)return;
  const source=o.type==='tree'?sprites.haze[o.sprite][Math.min(4,Math.floor(dist/23))]:sprites.cover[o.sprite];
  g.globalAlpha=o.type==='cover'?clamp((38-dist)/5):1;
  if(dist<38){g.fillStyle='rgba(18,23,18,'+(.16*(1-dist/38))+')';g.beginPath();g.ellipse(x,y,w*(o.type==='tree'?.15:.38),Math.max(.65,w*.035),0,0,Math.PI*2);g.fill();}
  // Exact sprite grounding; roots and foliage retain opaque interiors.
  const anchor=o.type==='tree'?374/384:67/72,dh=h/anchor;
  if(o.flip){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(source,-w/2,-h,w,dh);g.restore();}else g.drawImage(source,x-w/2,y-h,w,dh);
}
export function createTerrainRenderer(){
  const canvas=makeCanvas(1,1),g=canvas.getContext('2d');let cached='';
  const spacing=5;
  function draw(ctx,cam,W,H,F,chapter,winter=false){
    const key=[cam.x,cam.z,cam.a,W,H,F,chapter,winter?1:0].join(':');
    if(key!==cached){
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      g.clearRect(0,0,W,H);
      const cos=Math.cos(cam.a),sin=Math.sin(cam.a);
      const local=([x,y,z])=>[(x-cam.x)*cos-(z-cam.z)*sin,y,(x-cam.x)*sin+(z-cam.z)*cos];
      function face(p,color,seal=false){
        const q=p.map(local),out=[];
        for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a[2]>=.18)out.push(a);if((a[2]>=.18)!==(b[2]>=.18)){const f=(.18-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*f));}}
        if(out.length<3)return;
        const pts=out.map(p=>[W/2+p[0]*F/p[2],H*.46+(1.65-p[1])*F/p[2]]);
        if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>W)||pts.every(p=>p[1]>H)||pts.every(p=>p[1]<0))return;
        path(g,pts,color);if(seal){g.strokeStyle=color;g.lineWidth=1.2;g.lineJoin='round';g.stroke();}
      }
      const palette=winter?WINTER_GROUND[chapter%4]:[[59,67,55],[67,68,55],[53,65,60],[65,63,49]][chapter%4];
      const fogRGB=winter?WINTER_FOG:[123,135,124],fogCSS=fogRGB.join(','),shadeGain=winter?2.4:1;
      const bg=g.createLinearGradient(0,H*.46,0,H);bg.addColorStop(0,'rgba('+fogCSS+',0)');bg.addColorStop(.07,'rgba('+fogCSS+',.65)');bg.addColorStop(.36,'rgb('+palette.map(v=>v+5).join(',')+')');bg.addColorStop(1,'rgb('+palette.map(v=>v-11).join(',')+')');g.fillStyle=bg;g.fillRect(0,H*.46,W,H*.54);
      const tiles=[],cx=Math.floor(cam.x/spacing)*spacing,cz=Math.floor(cam.z/spacing)*spacing;
      for(let z=cz-80;z<=cz+80;z+=spacing)for(let x=cx-80;x<=cx+80;x+=spacing){
        const mx=x+spacing*.5,mz=z+spacing*.5,d=Math.hypot(mx-cam.x,mz-cam.z);
        const depth=local([mx,0,mz])[2];if(d>78||depth<-spacing)continue;
        const y0=groundHeight(x,z),y1=groundHeight(x+spacing,z),y2=groundHeight(x+spacing,z+spacing),y3=groundHeight(x,z+spacing);
        const fog=smooth((d-18)/64)*.74;
        const shade=(Math.sin(mx*.23+mz*.12)*.9+Math.cos(mz*.27-mx*.17)*.8+(y0-y1)*2+(y0-y3)*1.2)*shadeGain;
        const color='rgb('+palette.map((v,i)=>Math.round((v+shade)*(1-fog)+fogRGB[i]*fog)).join(',')+')';
        tiles.push({d:depth,opacity:1-smooth((d-60)/18),p:[[x,y0,z],[x+spacing,y1,z],[x+spacing,y2,z+spacing],[x,y3,z+spacing]],color});
      }
      tiles.sort((a,b)=>b.d-a.d);
      // Slightly overlapping edge strokes remove anti-aliased seams.
      for(const t of tiles){g.globalAlpha=t.opacity;face(t.p,t.color,true);}g.globalAlpha=1;
      // Trackside soil, shallow puddles and stones are also cached in world space.
      const r=rng(4242+chapter*23);
      for(let i=0;i<1400;i++){
        const x=(r()-.5)*76,z=-72+r()*140,s=.09+Math.pow(r(),2)*1.25,aspect=.36+r()*.5;
        if(clearance(x,z)<5.8+s||Math.hypot(x-cam.x,z-cam.z)>48)continue;
        const pts=Array.from({length:8},(_,j)=>{const a=j*Math.PI/4,R=.72+r()*.28,X=x+Math.cos(a)*s*R,Z=z+Math.sin(a)*s*aspect*R;return [X,groundHeight(X,Z)+.014,Z]});
        face(pts,winter?(i%9===0?'rgba(210,214,216,.20)':i%3===0?'rgba(30,32,34,.30)':'rgba(70,72,70,.16)'):i%9===0?'rgba(136,154,144,.18)':i%3===0?'rgba(25,33,26,.22)':'rgba(122,129,100,.12)');
      }
      // Fine ground grain, laid out in stable world coordinates. The nearest
      // ground is detailed without a texture that swims when the player turns.
      const grains=rng(981+chapter*31);
      for(let i=0;i<3100;i++){
        const x=(grains()-.5)*52,z=-43+grains()*65,s=.018+grains()*.075;
        if(clearance(x,z)<4.9||Math.hypot(x-cam.x,z-cam.z)>27)continue;
        const p=local([x,groundHeight(x,z)+.019,z]);if(p[2]<.2)continue;
        const px=W/2+p[0]*F/p[2],py=H*.46+(1.65-p[1])*F/p[2],size=clamp(s*F/p[2],.45,6);
        if(px<-8||px>W+8||py<0||py>H+8)continue;
        g.globalAlpha=.20*(1-Math.hypot(x-cam.x,z-cam.z)/27);
        g.fillStyle=winter?(i%3===0?'#d4d8d8':i%3===1?'#25282a':'#5d6062'):i%3===0?'#a0a18d':i%3===1?'#212d24':'#73775c';
        g.fillRect(px,py,size,Math.max(.5,size*.4));
      }
      g.globalAlpha=1;cached=key;
    }
    ctx.drawImage(canvas,0,0);
  }
  return {draw};
}
