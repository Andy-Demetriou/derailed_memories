import { memoryNames, relicDescriptions, relicLocations, chapters, memories, secrets } from './story.js';
import { relicGeometry, drawRelic } from './relics.js';

'use strict';const $=id=>document.getElementById(id);
const touchDevice=matchMedia('(any-pointer: coarse)');
const mobileHint=text=>touchDevice.matches?text.replace(/A \/ D · Turn · W \/ S · Move/g,'Swipe to turn · Use arrows to walk').replace(/A \/ D · Turn/g,'Swipe to turn').replace(/W · /g,'↑ · ').replace(/E · /g,'Interact · '):text;
let mobileQuality=1, slowFrames=0, fastFrames=0;
function qualityScale(w,h){return Math.min(devicePixelRatio||1,touchDevice.matches?1.25:1.5,1600/w,1000/h,Math.sqrt((touchDevice.matches?650000:1600000)/(w*h)))*mobileQuality;}

const storageKey='derailed.memories.v1';let archive={found:[],routes:[],runs:0,last:'',details:{}},storageOK=true;try{const v=JSON.parse(localStorage.getItem(storageKey)||'null');if(v&&Array.isArray(v.found)&&Array.isArray(v.routes)){archive={found:[...new Set(v.found.filter(x=>typeof x==='string'&&Object.hasOwn(memoryNames,x)))],routes:[...new Set(v.routes.filter(x=>typeof x==='string'&&/^[01]{4}$/.test(x)))],runs:Number.isSafeInteger(v.runs)&&v.runs>=0?v.runs:0,last:typeof v.last==='string'?v.last:'',details:v.details&&typeof v.details==='object'&&!Array.isArray(v.details)?v.details:{}}}}catch{storageOK=false}let returning=archive.runs>0;let toastTimer,toastQueue=[];function saveArchive(){try{localStorage.setItem(storageKey,JSON.stringify(archive))}catch{storageOK=false}}function recover(id,journey=archive.runs+1){if(archive.found.includes(id))return;archive.found.push(id);archive.details[id]={date:new Date().toISOString(),journey};saveArchive();toastQueue.push(id)}function flushMemory(){if(!toastQueue.length||toastTimer||paperOpen||scene||!['explore','station','reflection'].includes(phase))return;const el=$('memoryToast');el.textContent='Memory recovered · '+memoryNames[toastQueue.shift()];el.classList.add('show');toastTimer=setTimeout(()=>{el.classList.remove('show');toastTimer=null},3200)}let archiveFocus,carriageKeyHandler=null;
window.addEventListener('keydown',e=>{if(!$('memoryArchive').hidden&&carriageKeyHandler)carriageKeyHandler(e)},true);
let carriageFrame=0;
const DEV_PREVIEW_MEMORIES = import.meta.env?.DEV === true && import.meta.env?.VITE_PREVIEW_MEMORIES === "true";
function showArchive(previewAll=false){
 const previewMode=DEV_PREVIEW_MEMORIES && previewAll===true;
 const hasMemory=id=>previewMode||archive.found.includes(id);
 if(!$('memoryArchive').hidden)return;cancelAnimationFrame(carriageFrame);archiveFocus=document.activeElement; const root=$('archiveList');root.replaceChildren();$('memoryArchive').hidden=false;
 const c=document.createElement('canvas');c.className='carriageCanvas';c.setAttribute('aria-label','First person memory carriage');root.append(c);const ctx=c.getContext('2d');
 const hud=document.createElement('div');hud.className='carriageHud';root.append(hud);
 const ids=Object.keys(memoryNames);
 const marks=document.createElement('div');marks.className='routeStatus';const row=document.createElement('div');row.className='routeMarks';for(let i=0;i<16;i++){const code=i.toString(2).padStart(4,'0'),mark=document.createElement('i');if(archive.routes.includes(code))mark.className='found';mark.title=code.split('').map((v,j)=>chapters[j].title+': '+(v==='1'?'Pull':'Leave')).join(' · ');row.append(mark)}const routeCount=document.createElement('small');routeCount.textContent=archive.found.length+' / '+ids.length+' memories · '+archive.routes.length+' / 16 paths walked';marks.append(row,routeCount);hud.append(marks);
 const info=document.createElement('p');info.setAttribute('aria-live','polite');hud.append(info);
 const controls=document.createElement('div');controls.className='carriageControls';hud.append(controls);
 const note=document.createElement('div');note.className='carriageNote';note.hidden=true;root.append(note);
 let n=0,dir=0,z=1,angle=0,target=0,reading=false,lastTime=0,hit=[], carriageQuality=1, carriageSlow=0, carriageFast=0;const bays=9;let carriageGrain=null;const rotations=new Map();let grab=null; c.style.touchAction="none";
 function rotation(id){if(!rotations.has(id))rotations.set(id,{yaw:0,pitch:0,vx:0,vy:0});return rotations.get(id)}
 function pick(e){const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;return hit.filter(h=>x>=h.x0-8&&x<=h.x1+8&&y>=h.y0-8&&y<=h.y1+8).sort((a,b)=>a.d-b.d)[0]?.id}
 function release(cancel=false){if(grab){if(cancel===true){const r=rotation(grab.id);r.vx=r.vy=0}const id=grab.pointer;grab=null;if(c.hasPointerCapture(id))c.releasePointerCapture(id)}c.style.cursor="default"}
 function button(label,fn,parent=controls){const b=document.createElement('button');b.textContent=label;b.onclick=fn;parent.append(b);return b}
 function refresh(){let id=ids[n*2+(dir===1?1:0)];inspect.disabled=!((dir===1||dir===3)&&id&&hasMemory(id));info.textContent=(dir===1||dir===3)?(id&&hasMemory(id)?memoryNames[id]+(touchDevice.matches?' · Drag to rotate · Tap to examine':' · Drag to rotate · E to examine'):'An empty seat'):(touchDevice.matches?'Use arrows to walk and turn':'W / S · Walk the aisle     A / D · Turn');if(previewMode)info.textContent+=' · PREVIEW ONLY';if(!storageOK)info.textContent+=' · Storage unavailable'}
 function closeNote(){reading=false;note.hidden=true;hud.inert=false;$('memoryArchive').classList.remove('inspecting');refresh();inspect.focus({preventScroll:true})}
 function examine(id){if(!id||!hasMemory(id)||reading)return;reading=true;release(true);hud.inert=true;$('memoryArchive').classList.add('inspecting');note.replaceChildren();let h=document.createElement('h2'),p=document.createElement('p');h.textContent=memoryNames[id];p.textContent=relicDescriptions[id];const preview=document.createElement('canvas');preview.width=840;preview.height=460;preview.style.cssText='width:min(100%,420px);height:auto;display:block;margin:auto';preview.setAttribute('aria-label',memoryNames[id]+' artefact');const pc=preview.getContext('2d');pc.scale(2,2);const fs=relicGeometry[id].map(({p:pts,col})=>({q:pts.map(([x,y,z])=>id==='wake'||id==='secret0'?[x,z]:[x-z*.65,z*.55+x*.23-y]),col,d:pts.reduce((a,[x,y,z])=>a+((id==='wake'||id==='secret0')?y:z*.55+x*.23+y),0)/pts.length}));let points=fs.flatMap(f=>f.q),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),lo=Math.min(...xs),hi=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys),sc=Math.min(330/(hi-lo),176/(bottom-top));fs.sort((a,b)=>a.d-b.d);let bg=pc.createRadialGradient(210,105,10,210,115,230);bg.addColorStop(0,'#494538');bg.addColorStop(1,'#171914');pc.fillStyle=bg;pc.fillRect(0,0,420,230);for(const {q,col} of fs){pc.fillStyle=col;pc.beginPath();q.forEach(([x,y],i)=>{let X=210+(x-(lo+hi)/2)*sc,Y=115+(y-(top+bottom)/2)*sc;i?pc.lineTo(X,Y):pc.moveTo(X,Y)});pc.closePath();pc.fill()}const photo=document.createElement('div');photo.className='memoryPhoto';const inner=document.createElement('div');inner.className='memoryPhotoInner';photo.append(inner);const front=document.createElement('div'),back=document.createElement('div');front.className='memoryFace memoryFront';back.className='memoryFace memoryBack';front.append(preview,h);const title=h.cloneNode(true);back.append(title,p);const meta=document.createElement('div');meta.className='memoryMeta';const record=archive.details[id];let date=record?.date?new Date(record.date):null;const lines=[relicLocations[id],archive.found.includes(id)?(date&&!isNaN(date)?'Recovered '+date.toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}):'Original recovery date not recorded'):'Developer preview · Not recovered'];if(archive.found.includes(id)&&Number.isSafeInteger(record?.journey))lines.push('Journey '+String(record.journey).padStart(2,'0'));for(const line of lines){const item=document.createElement('div');item.textContent=line;meta.append(item)}back.append(meta);inner.append(front,back);back.setAttribute('aria-hidden','true');note.append(photo);const actions=document.createElement('div');actions.className='memoryActions';note.append(actions);const flip=button(touchDevice.matches?'Turn photograph':'Turn photograph · F',()=>{const turned=photo.classList.toggle('turned');front.setAttribute('aria-hidden',String(turned));back.setAttribute('aria-hidden',String(!turned));flip.textContent=(turned?'View photograph':'Turn photograph')+(touchDevice.matches?'':' · F');paperRustle()},actions);flip.dataset.flip='true';photo.onclick=()=>flip.click();button(touchDevice.matches?'Put it down':'Put it down · E',closeNote,actions);note.hidden=false;note.scrollTop=0;flip.focus({preventScroll:true})}
 function act(k){if(grab){if(k==='escape'){release(true);return;}else return}if(reading){if(k==='f')note.querySelector('[data-flip]')?.click();if(k==='e'||k==='escape')closeNote();return}if(k==='escape'){$('archiveClose').click();return}if(!reduced&&(Math.abs(target-angle)>.12||Math.abs(1+n*2.5-z)>.12))return;if(k==='a'||k==='d'){dir=(dir+(k==='a'?3:1))%4;target+=(k==='a'?-1:1)*Math.PI/2}else if((k==='w'||k==='s')&&(dir===0||dir===2)){n=Math.max(0,Math.min(bays-1,n+(k==='w'?1:-1)*(dir===2?-1:1)))}else if(k==='e'&&(dir===1||dir===3))examine(ids[n*2+(dir===1?1:0)]);refresh()}
 button('← Turn',()=>act('a'));button('↑ Walk',()=>act('w'));button('↓ Back',()=>act('s'));button('Turn →',()=>act('d'));const inspect=button('Examine',()=>act('e'));
 const forest=document.createElement('canvas');forest.width=2048;forest.height=320;const fc=forest.getContext('2d'),fr=rng(8231);
 const layers=Array.from({length:3},(_,layer)=>{const cv=document.createElement('canvas');cv.width=2048;cv.height=320;const c=cv.getContext('2d');for(let i=0;i<45-layer*9;i++){let x=fr()*2048,h=180+layer*65+fr()*65,y=350+layer*18-h,ww=h*.66;for(let shift of [-2048,0,2048])c.drawImage(trees[Math.floor(i*7+layer*3)%trees.length],x+shift,y,ww,h)}const filtered=document.createElement('canvas');filtered.width=2048;filtered.height=320;const fx=filtered.getContext('2d');fx.filter=`contrast(${[.48,.72,1][layer]}) brightness(${[1.65,1.25,1][layer]})`;fx.drawImage(cv,0,0);return filtered});
 let landscapeTime=null;function landscape(t){if(t===landscapeTime)return;landscapeTime=t;let sky=fc.createLinearGradient(0,0,0,320);sky.addColorStop(0,'#a8afa2');sky.addColorStop(.65,'#929d90');sky.addColorStop(1,'#59665b');fc.fillStyle=sky;fc.fillRect(0,0,2048,320);for(let i=0;i<3;i++){let shift=((t*[.012,.035,.075][i])%2048+2048)%2048;fc.globalAlpha=1;fc.drawImage(layers[i],-shift,0);fc.drawImage(layers[i],2048-shift,0)}fc.globalAlpha=1;fc.filter='none';}
 function frame(t){if($('memoryArchive').hidden)return;let elapsed=t-(lastTime||t),dt=Math.min(80,elapsed);lastTime=t;if(document.hidden||reading){carriageFrame=requestAnimationFrame(frame);return;}if(touchDevice.matches&&elapsed>0&&elapsed<180){if(elapsed>35){carriageSlow++;carriageFast=0}else if(elapsed<22){carriageFast++;carriageSlow=Math.max(0,carriageSlow-1)}else{carriageSlow=Math.max(0,carriageSlow-1);carriageFast=0}if(carriageSlow>=30){carriageQuality=Math.max(.65,carriageQuality-.1);carriageSlow=0}else if(carriageFast>=240){carriageQuality=Math.min(1,carriageQuality+.05);carriageFast=0}}const still=reduced;let ease=still?1:1-Math.exp(-dt/115);z+=(1+n*2.5-z)*ease;angle+=(target-angle)*ease;let w=c.clientWidth,h=c.clientHeight;if(!w||!h){carriageFrame=requestAnimationFrame(frame);return}let scale=qualityScale(w,h)*carriageQuality;if(c.width!==Math.round(w*scale)||c.height!==Math.round(h*scale)){c.width=Math.round(w*scale);c.height=Math.round(h*scale)}ctx.setTransform(c.width/w,0,0,c.height/h,0,0);let f=Math.min(w*.85,h*.95),faces=[];hit=[];landscape(still?0:t);ctx.fillStyle='#171915';ctx.fillRect(0,0,w,h);
 const ca=Math.cos(angle),sa=Math.sin(angle);function local(p){let x=p[0],d=p[2]-z;return [x*ca-d*sa,p[1],x*sa+d*ca]}
 function face(p,col,uv,parts,rgb=-1,glaze=false,layer=0){let q=p.map((v,i)=>local(v).concat(uv?uv[i]:[])),out=[];for(let i=0;i<q.length;i++){let a=q[i],b=q[(i+1)%q.length];if(a[2]>=.12)out.push(a);if((a[2]>=.12)!==(b[2]>=.12)){let u=(.12-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*u))}}if(out.length<3)return;if(out.every(p=>p[0]*f < -w*.5*p[2])||out.every(p=>p[0]*f > w*.5*p[2])||out.every(p=>(1.6-p[1])*f < -h*.48*p[2])||out.every(p=>(1.6-p[1])*f > h*.52*p[2]))return;(parts||faces).push({q:out,col,uv,rgb,glaze,layer,d:out.reduce((v,p)=>v+p[2],0)/out.length})}
 function rect(x,y,z,X,Y,Z,col,layer=0){face([[x,y,z],[X,y,z],[X,Y,Z],[x,Y,Z]],col,null,null,-1,false,layer)}
 function side(x,y,z,Y,Z,col,layer=0){face([[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z]],col,null,null,-1,false,layer)}
 function floor(x,z,X,Z,y,col,layer=0){face([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],col,null,null,-1,false,layer)}
 function box(x,y,z,X,Y,Z,col,edge,layer=0){floor(x,z,X,Z,Y,col,layer);side(x,y,z,Y,Z,edge,layer);side(X,y,z,Y,Z,edge,layer);rect(x,y,z,X,Y,z,edge,layer);rect(x,y,Z,X,Y,Z,edge,layer)}
 for(let i=0;i<bays;i++){let a=i*2.5,b=a+2.5;
 for(let j=0;j<11;j++){let x=-1.65+j*.3;floor(x,a,x+.292,b,0,['#3b382f','#413c32','#38362e'][((i*7+j*3)%3)]);}
 floor(-.53,a,.53,b,.012,'#34372e');floor(-.42,a+.55,.42,b-.55,.014,'rgba(222,196,136,.07)');for(let x of [-.51,.49])floor(x,a,x+.02,b,.015,'#77694e');
 for(let j=0;j<10;j++){let x=-1.65+j*.33,X=x+.33;let y=2.36+.38*Math.sqrt(Math.max(0,1-(x/1.65)**2)),Y=2.36+.38*Math.sqrt(Math.max(0,1-(X/1.65)**2));face([[x,y,a],[X,Y,a],[X,Y,b],[x,y,b]],j%2?'#5b594b':'#626052');face([[x,y-.035,a],[X,Y-.035,a],[X,Y-.035,a+.065],[x,y-.035,a+.065]],'#34382f',null,null,-1,false,1)}
 box(-.24,2.57,a+1.04,.24,2.66,a+1.39,'#8d8061','#514b3b',1);floor(-.18,a+1.09,.18,a+1.34,2.565,'#d4c494',1);
 for(let sign of [-1,1]){let x=sign*1.65,ix=sign*1.635;
 side(x,0,a,1.17,b,'#3b352a');side(x,2.13,a,2.38,b,'#4b493b');side(x,1.17,a,2.13,a+.29,'#4d4435');side(x,1.17,b-.29,2.13,b,'#4d4435');
 for(let j=0;j<4;j++){let zz=a+.12+j*.6;side(ix,.16,zz,.97,zz+.49,'#514638');side(sign*1.63,.20,zz+.035,.93,zz+.455,'#443c30');}
 for(let y of [.10,1.02,1.13,2.14,2.32])side(sign*1.62,y,a,y+.045,b,'#827255');
 const slices=touchDevice.matches?8:16;for(let j=0;j<slices;j++){let za=a+.29+j*1.92/slices,zb=za+1.92/slices;let u=(i*640+j*640/slices+(sign>0?900:0))%2048;face([[x,1.18,za],[x,1.18,zb],[x,2.12,zb],[x,2.12,za]],'#929d90',[[u,320],[u+640/slices,320],[u+640/slices,0],[u,0]],null,-1,true)}
 for(let zz of [a+.29,a+1.23,b-.32])side(sign*1.61,1.15,zz,2.16,zz+.045,'#403d32');side(sign*1.605,1.62,a+.29,1.65,b-.29,'#706e5b');
 floor(sign===1?1.08:-1.61,a+.18,sign===1?1.61:-1.08,b-.18,2.23,'#57574a',1);side(sign*1.08,2.23,a+.18,2.28,b-.18,'#8b7956',1);
 let inner=sign*.64,L=Math.min(inner,sign*1.57),R=Math.max(inner,sign*1.57);
 box(L,.14,a+.52,R,.43,a+1.68,'#4a4032','#332f26',2);box(L,.43,a+.51,R,.52,a+1.67,'#626557','#41483e',2);box(L,.52,a+1.57,R,1.18,a+1.74,'#555c4e','#393f35',2);
 for(let j=0;j<5;j++){let xx=L+.08+j*(R-L-.16)/4;floor(xx,a+.56,xx+.012,a+1.55,.522,'#414a3e',2);rect(xx,.56,a+1.568,xx+.012,1.13,a+1.568,'#394238',2);}
 box(inner-.035,.65,a+.56,inner+.035,.70,a+1.59,'#8b7653','#514735',2);box(inner-.025,.50,a+.60,inner+.025,.65,a+.65,'#72634b','#423b30',2);
 let id=ids[i*2+(sign===1?1:0)];if(id&&hasMemory(id)){
 const hover=still?0:Math.sin(t*.0015+i*.8+sign)*.025;
 const tilt=sign*Math.PI*.34,cs=Math.cos(tilt),sn=Math.sin(tilt),size=1.38;
 const r=rotation(id);if(grab?.id!==id){if(still){r.vx=r.vy=0}else{r.yaw+=r.vx*dt;r.pitch+=r.vy*dt;const decay=Math.exp(-dt/110);r.vx*=decay;r.vy*=decay}}r.yaw%=Math.PI*2;r.pitch%=Math.PI*2;const cy=Math.cos(r.yaw),sy=Math.sin(r.yaw),cp=Math.cos(r.pitch),sp=Math.sin(r.pitch);
 const center=local([sign*1.06,1.48,a+1]);if(center[2]<-1.2||Math.abs(center[0])*f>w*.5*Math.max(0,center[2]+1.2)+1.2*f)continue;const parts=[];for(const {p,col,rgb} of relicGeometry[id])face(p.map(([x,y,z])=>{y-=.04;let X=x*cs-y*sn,Y=x*sn+y*cs,Z=z;if(id==='wake'||id==='secret0'){X=-sign*y;Y=-z;Z=-sign*x;}let U=X*cy+Z*sy,V=-X*sy+Z*cy;let Q=Y*cp-V*sp,R=Y*sp+V*cp;return [sign*1.06+size*U,1.48+hover+size*Q,a+1+size*R]}),col,null,parts,rgb,false,2);if(parts.length){const d=local([sign*1.06,1.48,a+1])[2];faces.push({parts,d,id,layer:2});if(d>.35&&i===n&&(dir===1||dir===3)&&sign===(dir===1?1:-1)&&Math.abs(target-angle)<.18){const pts=parts.flatMap(p=>p.q).map(p=>[w/2+p[0]*f/p[2],h*.48+(1.6-p[1])*f/p[2]]);hit.push({id,d,x0:Math.min(...pts.map(p=>p[0])),x1:Math.max(...pts.map(p=>p[0])),y0:Math.min(...pts.map(p=>p[1])),y1:Math.max(...pts.map(p=>p[1]))})}}}}
 }
 for(let end of [0,22.5]){rect(-1.65,0,end,1.65,2.65,end,'#454136',1);let e=end===0?.025:22.475;rect(-.49,0,e,.49,2.17,e,'#302f28',1);rect(-.38,1.16,e+(end===0?.01:-.01),.38,1.95,e+(end===0?.01:-.01),'#777e72',1);rect(.31,.83,e+(end===0?.02:-.02),.37,.91,e+(end===0?.02:-.02),'#a18b61',1);}
 faces.sort((a,b)=>((a.layer||0)-(b.layer||0))||(b.d-a.d));for(let face of faces){if(face.parts){drawRelic(ctx,face,w,h,f,touchDevice.matches?Math.min(1,scale):1.5);continue;}ctx.fillStyle=face.col;ctx.beginPath();face.q.forEach((p,i)=>{let x=w/2+p[0]*f/p[2],y=h*.48+(1.6-p[1])*f/p[2];i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill();if(face.uv){let q=face.q;for(let j=1;j<q.length-1;j++){let tri=[q[0],q[j],q[j+1]],p=tri.map(v=>[w/2+v[0]*f/v[2],h*.48+(1.6-v[1])*f/v[2]]);let [A,B,C]=tri,du=B[3]-A[3],dv=B[4]-A[4],eu=C[3]-A[3],ev=C[4]-A[4],det=du*ev-eu*dv;if(Math.abs(det)<1e-6)continue;let dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],ex=p[2][0]-p[0][0],ey=p[2][1]-p[0][1],m=(dx*ev-ex*dv)/det,n=(dy*ev-ey*dv)/det,o=(ex*du-dx*eu)/det,r=(ey*du-dy*eu)/det;ctx.save();ctx.beginPath();p.forEach((v,k)=>k?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.clip();ctx.transform(m,n,o,r,p[0][0]-m*A[3]-o*A[4],p[0][1]-n*A[3]-r*A[4]);ctx.drawImage(forest,0,0);ctx.drawImage(forest,2048,0);ctx.restore()}}ctx.beginPath();face.q.forEach((p,i)=>{let x=w/2+p[0]*f/p[2],y=h*.48+(1.6-p[1])*f/p[2];i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle='rgba(18,22,18,'+Math.min(.60,face.d*.026)+')';ctx.fill();if(face.glaze){ctx.fillStyle='rgba(218,226,214,.04)';ctx.fill()}}
 ctx.save();ctx.globalAlpha=.55;ctx.fillStyle=carriageGrain||(carriageGrain=ctx.createPattern(grain,'repeat'));ctx.fillRect(0,0,w,h);ctx.restore();let glow=ctx.createRadialGradient(w*.5,h*.16,0,w*.5,h*.16,h*.85);glow.addColorStop(0,'#c3ac7028');glow.addColorStop(1,'#c3ac7000');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 let v=ctx.createRadialGradient(w/2,h*.45,h*.15,w/2,h*.45,Math.max(w,h)*.7);v.addColorStop(0,'transparent');v.addColorStop(1,'#080907bb');ctx.fillStyle=v;ctx.fillRect(0,0,w,h);carriageFrame=requestAnimationFrame(frame)}
 c.addEventListener('pointerdown',e=>{if(reading||grab||e.button!==0)return;const id=pick(e);if(!id)return;e.preventDefault();const r=rotation(id);r.vx=r.vy=0;grab={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,t:performance.now(),drag:false};c.setPointerCapture(e.pointerId);c.style.cursor='grabbing'});
 c.addEventListener('pointermove',e=>{if(!grab){c.style.cursor=pick(e)?'grab':'default';return}if(e.pointerId!==grab.pointer)return;const dx=e.clientX-grab.x,dy=e.clientY-grab.y,now=performance.now(),dt=Math.max(8,now-grab.t);if(Math.hypot(e.clientX-grab.startX,e.clientY-grab.startY)>5)grab.drag=true;if(grab.drag){const r=rotation(grab.id),sign=dir===1?1:-1;r.yaw+=dx*.012*sign;r.pitch+=dy*.012*sign;r.vx=Math.max(-.015,Math.min(.015,dx*.012*sign/dt));r.vy=Math.max(-.015,Math.min(.015,dy*.012*sign/dt))}grab.x=e.clientX;grab.y=e.clientY;grab.t=now});
 c.addEventListener('pointerup',e=>{if(grab?.pointer!==e.pointerId)return;const {id,drag,t,startX,startY}=grab;if(performance.now()-t>100){const r=rotation(id);r.vx=r.vy=0}release();if(!drag&&Math.hypot(e.clientX-startX,e.clientY-startY)<9)examine(id)});c.addEventListener('pointercancel',e=>{if(grab?.pointer===e.pointerId)release(true)});c.addEventListener('pointerleave',()=>{if(!grab)c.style.cursor='default'});c.addEventListener('lostpointercapture',e=>{if(grab?.pointer===e.pointerId)release(true)});carriageKeyHandler=e=>{let k=({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'})[e.key]||e.key.toLowerCase();if(['w','a','s','d','e','f','escape'].includes(k)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)act(k)}else if(e.key==='Tab'){let items=[...$('memoryArchive').querySelectorAll('button')].filter(b=>!b.closest('[hidden]'));if(reading)items=[...note.querySelectorAll('button')];if(!items.includes(document.activeElement)){e.preventDefault();(e.shiftKey?items.at(-1):items[0])?.focus()}else if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}}};refresh();window.focus();$('memoryArchive').focus({preventScroll:true});carriageFrame=requestAnimationFrame(frame)
}
$('archiveOpen').onclick=()=>showArchive();if(DEV_PREVIEW_MEMORIES){const previewButton=document.createElement('button');previewButton.textContent='Preview all memories (dev)';previewButton.className='dev';previewButton.onclick=()=>showArchive(true);$('archiveOpen').after(previewButton);}$('archiveClose').onclick=()=>{cancelAnimationFrame(carriageFrame);$('memoryArchive').hidden=true;carriageKeyHandler=null;$('memoryArchive').classList.remove('inspecting');$('archiveList').replaceChildren();archiveFocus?.focus({preventScroll:true})};
let secretHit=null;let weather=Math.random();function nextWeather(){weather=(weather+.25+Math.random()*.5)%1}
function atmosphere(t){
 g.save();
 if(weather>=.58){
  g.strokeStyle='rgba(194,205,194,.11)';g.lineWidth=.75;
  for(let i=0;i<40;i++){let x=(i*137.51)%W,y=(i*83.7+(reduced?0:t*.15))%H;g.beginPath();g.moveTo(x,y);g.lineTo(x-2.5,y+9);g.stroke()}
  g.strokeStyle='rgba(210,220,210,.06)';g.lineWidth=1.1;
  for(let i=0;i<18;i++){let x=(i*211.3+37)%W,y=(i*129.1+(reduced?0:t*.24))%H;g.beginPath();g.moveTo(x,y);g.lineTo(x-4,y+15);g.stroke()}
 }else{
  g.fillStyle='rgba(220,218,200,.10)';
  for(let i=0;i<18;i++){let x=((i*173.7+(reduced?0:Math.sin(t*.0004+i)*24))%W+W)%W,y=(i*97.3+(reduced?0:t*.012))%H;g.beginPath();g.arc(x,y,1.1,0,6.283);g.fill()}
 }
 g.restore();
}
const canvas=$('world'),g=canvas.getContext('2d');let trainZ=-75, audioAt=0;let paperOpen=false,signHit=null,arrival=0,settled=false;let W,H,F,chapter=0,node=0,dir=0,phase='intro',remaining=12000,answers=[],untimed=false,visible=false,reduced=false,muted=false,last=0,after=0,leverHit=null,lever=0,seen=new Set(),world=[],cam={x:3.4,z:-14,a:0},target={...cam};const positions=[-14,-8,-2];const WORLD_MIN=-155,WORLD_MAX=145;
function rng(s){return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),scale=qualityScale(w,h);const nw=Math.max(1,Math.round(w*scale)),nh=Math.max(1,Math.round(h*scale));if(canvas.width!==nw||canvas.height!==nh){canvas.width=nw;canvas.height=nh;grainPattern=null}W=nw;H=nh;F=Math.min(W*.85,H*1.05)}
addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
const palettes=[['#a8afa2','#505b50','#222b24'],['#b3ada0','#625e51','#302d27'],['#a0a9aa','#4b5658','#20292b'],['#a39c91','#5c5149','#2b2522']];
function sprite(seed){
 let c=document.createElement('canvas');c.width=300;c.height=460;let x=c.getContext('2d'),r=rng(seed);
 function b(px,py,len,a,w,d){
  let ex=px+Math.sin(a)*len,ey=py-Math.cos(a)*len,mx=px+(ex-px)*.35,my=py+(ey-py)*.65;
  x.strokeStyle=`rgb(${Math.round(23+r()*8)},34,29)`;x.lineWidth=w;x.lineCap='round';
  x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(mx,my,ex,ey);x.stroke();
  if(w>4){x.strokeStyle='rgba(92,102,88,.22)';x.lineWidth=Math.max(1,w*.24);x.beginPath();x.moveTo(px-w*.2,py);x.quadraticCurveTo(mx-w*.2,my,ex-w*.16,ey);x.stroke()}
  if(d<3){const puffs=d===0?3:2;for(let j=0;j<puffs;j++){const ox=ex+(r()-.5)*len*.95,oy=ey+(r()-.5)*len*.7,rx=len*(.34+r()*.28),ry=rx*(.6+r()*.25);x.fillStyle=`rgba(${24+Math.round(r()*14)},${36+Math.round(r()*12)},${31+Math.round(r()*10)},${d===0?.34:.22})`;x.beginPath();x.ellipse(ox,oy,rx,ry,r()*Math.PI,0,Math.PI*2);x.fill()}}
  if(d){b(ex,ey,len*(.62+r()*.12),a+(r()-.5)*.55,w*.65,d-1);b(ex,ey,len*(.48+r()*.15),a+(r()<.5?-1:1)*(.4+r()*.7),w*.46,d-1)}
 }
 b(150,452,136,(r()-.5)*.18,17,6);return c;
}
const trees=Array.from({length:12},(_,i)=>sprite(i*791+22));
const treeTiers=Array.from({length:5},(_,tier)=>{if(!tier)return trees;const d=tier*32,f=`contrast(${1-Math.min(.55,d/220)}) brightness(${1+Math.min(.45,d/250)})`;return trees.map(src=>{const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');x.filter=f;x.drawImage(src,0,0);return c})});
const grain=document.createElement('canvas');grain.width=grain.height=192;let gg=grain.getContext('2d'),im=gg.createImageData(192,192),rr=rng(77);for(let i=0;i<im.data.length;i+=4){let v=rr()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=14}gg.putImageData(im,0,0);
function makeWorld(){let r=rng(82+chapter*912);world=[];for(let i=0;i<900;i++){let x=(r()-.5)*220,z=WORLD_MIN+r()*(WORLD_MAX-WORLD_MIN);if(Math.abs(x)<8||z>0&&Math.abs(x-branch(z))<5)continue;world.push({x,z,h:4+r()*8,type:'tree',sprite:Math.floor(r()*12)})}for(let z=-96;z<=96;z+=24)world.push({x:-6.4,z,h:5.4,type:'pole'});if(chapter>0)for(let i=0;i<3;i++)world.push({x:Math.max(10+i*5,branch(8+i*9)+7),z:8+i*9,h:4+chapter,type:'building'});let count=chapter===1?5:1;for(let i=0;i<count;i++)world.push({x:(i-(count-1)/2)*.45,z:19+i*.7,h:chapter===0?1.7:1.8,type:'person',variant:i+chapter*5,route:0});world.push({x:branch(19),z:19,h:chapter===0?1.35:1.75,type:chapter<2?'person':'crate',variant:chapter===0?9:12,route:1});world.push({x:4.65,z:-11.4,h:.95,type:'memory'});if(!archive.found.includes('secret'+chapter))world.push({x:1.4,z:-13.5,h:.8,type:'secret'});world.push({x:4.55,z:0,h:1.1,type:'lever'});world.push({x:4.65,z:-5.4,h:1.8,type:'sign'})}function branch(z){return z<0?0:Math.min(z*z*.025,z*.65)}makeWorld();
function validateWorld(){for(const o of world){if(!['sign','lever','memory'].includes(o.type))continue;const radius=o.type==='sign'?.55:.4;if(o.z>=positions[0]-radius&&o.z<=positions.at(-1)+radius&&Math.abs(o.x-cam.x)<radius+.35)throw Error('Blocked walking path: '+o.type)}}validateWorld();
let cachedAngle=NaN,cachedCos=1,cachedSin=0;function local(x,z){if(cachedAngle!==cam.a){cachedAngle=cam.a;cachedCos=Math.cos(cam.a);cachedSin=Math.sin(cam.a)}let dx=x-cam.x,dz=z-cam.z,c=cachedCos,s=cachedSin;return [dx*c-dz*s,dx*s+dz*c]}function project(x,y,z){let [a,b]=local(x,z);if(b<.18)return null;return [W/2+a*F/b,H*.46+(1.65-y)*F/b,b]}
function poly(points,color){let q=points.map(p=>{let [x,z]=local(p[0],p[2]);return [x,p[1],z]});let out=[];for(let i=0;i<q.length;i++){let a=q[i],b=q[(i+1)%q.length];if(a[2]>=.18)out.push(a);if((a[2]>=.18)!==(b[2]>=.18)){let t=(.18-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t))}}if(out.length<3)return;g.fillStyle=color;g.beginPath();out.forEach(([x,y,z],i)=>{let X=W/2+x*F/z,Y=H*.46+(1.65-y)*F/z;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fill()}
function mesh3d(build){
 const faces=[];
 const face=(points,color)=>{let dz=0,dy=0;for(const p of points){dz+=local(p[0],p[2])[1];dy+=p[1]}faces.push({points,color,d:dz/points.length-dy*.0008/points.length})};
 const box=(x0,x1,y0,y1,z0,z1,c)=>{face([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],c[0]);face([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],c[1]);face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],c[2]);face([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],c[3]);face([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],c[4])};
 build(face,box);faces.sort((a,b)=>b.d-a.d);for(const f of faces)poly(f.points,f.color);
}
// Railway mesh: sloped embankment, walkway, ballast, timber sleepers, steel web and polished rail head.
const trackMesh=[];
function buildTracks(){
 const add=(p,c,layer)=>trackMesh.push({p,c,layer});
 const quad=(x,z,X,Z,w,y,c,l)=>add([[x-w,y,z],[x+w,y,z],[X+w,y,Z],[X-w,y,Z]],c,l);
 const center=(r,z)=>r?branch(z):0;
 for(let z=WORLD_MIN;z<WORLD_MAX;){
  const step=z>=0&&z<60?1:2,Z=Math.min(WORLD_MAX,z+step),x=branch(z),X=branch(Z);
  add([[-3.8,-.22,z],[-1.18,.012,z],[-1.18,.012,Z],[-3.8,-.22,Z]],'#323930',-1);
  if(z<0)add([[1.18,.012,z],[2.5,.008,z],[2.5,.008,Z],[1.18,.012,Z]],'#353b33',-1);
  else add([[x+1.18,.012,z],[x+3.8,-.22,z],[X+3.8,-.22,Z],[X+1.18,.012,Z]],'#323930',-1);
  z=Z;
 }
 for(let z=-18;z<1.2;z+=1.6){
  const Z=Math.min(1.2,z+1.6);
  add([[2.55,.018,z],[4.55,.018,z],[4.55,.018,Z],[2.55,.018,Z]],'#484a40',-1);
  add([[2.46,.042,z],[2.58,.042,z],[2.58,.042,Z],[2.46,.042,Z]],'#5e5b4f',0);
  add([[2.46,.01,z],[2.46,.042,z],[2.46,.042,Z],[2.46,.01,Z]],'#3a3c35',0);
 }
 add([[2.46,.042,1.2],[4.55,.042,1.2],[4.55,.042,1.34],[2.46,.042,1.34]],'#5e5b4f',0);
 add([[2.46,.01,1.34],[4.55,.01,1.34],[4.55,.042,1.34],[2.46,.042,1.34]],'#3a3c35',0);
 for(let r=0;r<2;r++){
  for(let z=r?0:WORLD_MIN;z<WORLD_MAX;z+=.5){let x=center(r,z),X=center(r,z+.5);if(r&&X<.12)continue;
   quad(x,z,X,z+.5,1.18,.012,'#55554b',0);quad(x,z,X,z+.5,.98,.025,'#666357',1);
   for(let side of [-.54,.54]){let a=x+side,b=X+side;
    if(r&&side<0&&Math.abs(a-.54)<.065)continue;
    quad(a,z,b,z+.5,.075,.105,'#343630',3);
    for(let edge of [-1,1])add([[a+edge*.027,.105,z],[b+edge*.027,.105,z+.5],[b+edge*.027,.19,z+.5],[a+edge*.027,.19,z]],edge<0?'#555850':'#393d37',4);
    quad(a,z,b,z+.5,.047,.195,'#92958a',5);quad(a-.014,z,b-.014,z+.5,.014,.197,'#c0c0ad',6);
   }
  }
 }
 for(let z=WORLD_MIN;z<WORLD_MAX;z+=.65){let x=branch(z),joint=z>=0&&x<2.15;for(let r=0;r<2;r++){if(r&&(z<0||joint))continue;let c=center(r,z),slope=r?(branch(z+.05)-branch(z-.05))/.1:0,n=1/Math.hypot(1,slope),w=joint?(.98+x/2):.98,mid=joint?x/2:c;
  let pt=(u,v,y)=>[mid+u*n+v*slope*n,y,z-u*slope*n+v*n];
  if(joint)pt=(u,v,y)=>[mid+u,y,z+v];
  add([pt(-w,-.12,.03),pt(w,-.12,.03),pt(w,-.12,.10),pt(-w,-.12,.10)],'#302e28',2);
  add([pt(-w,-.12,.10),pt(w,-.12,.10),pt(w,.12,.10),pt(-w,.12,.10)],['#4c4439','#564b3e','#453e34'][Math.abs(Math.round(z/.65))%3],2);
  for(let side of [-.54,.54]){let offsets=joint?[side-x/2,side+x/2]:[side];for(let u of offsets)add([pt(u-.10,-.10,.108),pt(u+.10,-.10,.108),pt(u+.10,.10,.108),pt(u-.10,.10,.108)],'#292e29',2);}
 }}
 trackMesh.sort((a,b)=>a.layer-b.layer);
}
buildTracks();
function drawTracks(){for(const f of trackMesh){let p=f.p[0],dist=Math.hypot(p[0]-cam.x,p[2]-cam.z);if(dist>120||f.p.every(p=>local(p[0],p[2])[1]<.18))continue;g.globalAlpha=Math.min(1,(120-dist)/45);poly(f.p,f.c)}g.globalAlpha=1;
 // Mechanical point rod from the switch stand and moving turnout blades.
 poly([[.54,.08,-.04],[4.55,.08,-.04],[4.55,.08,.04],[.54,.08,.04]],'#4b4f47');
 for(let z=0;z<4;z+=.25){let x=lever*branch(z),X=lever*branch(z+.25);for(let side of [-.44,.44])poly([[x+side-.025,.205,z],[x+side+.025,.205,z],[X+side+.025,.205,z+.25],[X+side-.025,.205,z+.25]],'#b3b4a5');}
 // Twin sagging overhead telegraph wires along the pole line.
 g.save();g.lineWidth=1;
 for(const [wx,dip] of [[-6.9,.48],[-6.0,.42]])for(let z=-96;z<96;z+=24){
  for(let s=0;s<4;s++){
   const z0=z+s*6,z1=z0+6,sag=t=>Math.sin(t*Math.PI)*dip;
   const a=project(wx,5.12-sag(s/4),z0),b=project(wx,5.12-sag((s+1)/4),z1);
   if(a&&b){g.strokeStyle=`rgba(28,33,29,${Math.min(.42,Math.max(0,(115-a[2])/90))})`;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  }
 }
 g.restore();
}
function line(x,y,X,Y,c,w){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
// Cached illustrated figures; each has distinct clothing and posture.
const people=Array.from({length:20},(_,i)=>{let c=document.createElement('canvas');c.width=160;c.height=320;let q=c.getContext('2d'),r=rng(i+932),coat=['#454b43','#5c554a','#444e52','#68645a'][i%4],skin=['#a49a83','#85745f','#b0a28e'][i%3];function shape(color,pts){q.fillStyle=color;q.beginPath();pts.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.closePath();q.fill()}function limb(color,w,pts){q.strokeStyle=color;q.lineWidth=w;q.lineCap='round';q.lineJoin='round';q.beginPath();pts.forEach(([x,y],j)=>j?q.lineTo(x,y):q.moveTo(x,y));q.stroke()}let lean=i%3*4-4;limb('#30352f',23,[[67,181],[62,245],[57,301]]);limb('#393d35',23,[[91,181],[97,244],[101,301]]);limb('#222722',15,[[56,306],[43,309]]);limb('#222722',15,[[101,306],[114,309]]);shape(coat,[[55,67],[102,67],[112,116],[104,189],[54,189],[47,116]]);shape('rgba(255,250,235,.07)',[[55,67],[74,67],[70,189],[54,189],[47,116]]);shape('rgba(0,0,0,.15)',[[84,67],[102,67],[112,116],[104,189],[82,189]]);limb(coat,19,[[53,80],[38,129],[48,170]]);limb(coat,19,[[103,80],[119,130],[108,170]]);limb(skin,12,[[48,169],[49,180]]);limb(skin,12,[[108,169],[107,180]]);shape(skin,[[70,51],[89,51],[91,72],[68,72]]);shape('#2a2e28',[[62,67],[78,80],[72,66]]);shape('#2a2e28',[[97,67],[81,80],[87,66]]);q.fillStyle=skin;q.beginPath();q.ellipse(80+lean,36,20,27,lean*.02,0,7);q.fill();q.fillStyle=i===0?'#b2b0a2':'#353a32';q.beginPath();q.ellipse(80+lean,23,21,16,0,Math.PI,Math.PI*2);q.lineTo(100+lean,34);q.lineTo(61+lean,30);q.fill();limb('#514b40',2,[[70+lean,36],[75+lean,36]]);limb('#514b40',2,[[85+lean,36],[90+lean,36]]);limb('#65594c',2,[[77+lean,49],[85+lean,49]]);limb('#252d2855',2,[[80,78],[80,181]]);for(let j=0;j<80;j++){let x=57+r()*45,y=83+r()*100;limb('#d1c9b21a',1,[[x,y],[x+2,y+5]])}return c});
const peopleHaze=people.map(s=>{const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const q=c.getContext('2d');q.drawImage(s,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='rgba(150,160,146,.5)';q.fillRect(0,0,c.width,c.height);return c});
function object(o){let p=project(o.x,0,o.z);if(!p)return;let [x,y,d]=p,k=F/d,h=o.h*k;if(x<-h||x>W+h||y>H+h)return;const dist=Math.hypot(o.x-cam.x,o.z-cam.z);g.globalAlpha=Math.max(0,Math.min(1,(120-dist)/75));
 if(o.type==='tree'){let tier=Math.min(4,Math.floor(dist/32));if(dist<36){g.fillStyle=`rgba(16,20,16,${(1-dist/36)*.18})`;g.beginPath();g.ellipse(x,y,h*.18,h*.028,0,0,6.283);g.fill()}g.globalAlpha=1;g.drawImage(treeTiers[tier][o.sprite],x-h*.375,y-h*1.12,h*.75,h*1.12)}
 else if(o.type==='pole'){mesh3d((_,box)=>{box(o.x-.09,o.x+.09,0,o.h,o.z-.09,o.z+.09,['#3a362c','#484236','#343027','#3d382d','#4f493c']);box(o.x-.68,o.x+.52,o.h-.45,o.h-.33,o.z-.06,o.z+.06,['#454034','#524b3e','#383329','#403b30','#4c4639']);box(o.x-.54,o.x-.46,o.h-.33,o.h-.22,o.z-.03,o.z+.03,['#7e857e','#676e67','#5a605a','#626862','#717871']);box(o.x+.36,o.x+.44,o.h-.33,o.h-.22,o.z-.03,o.z+.03,['#7e857e','#676e67','#5a605a','#626862','#717871'])})}
 else if(o.type==='person'){let v=o.variant||0, sway=reduced?0:Math.sin(performance.now()/1300+v)*h*.009;g.fillStyle='#181e1866';g.beginPath();g.ellipse(x,y,h*.17,h*.028,0,0,Math.PI*2);g.fill();g.drawImage(people[v%people.length],x-h*.25+sway,y-h,h*.5,h);{const hz=Math.min(.85,Math.max(0,(dist-6)/45));if(hz>0){g.globalAlpha*=hz;g.drawImage(peopleHaze[v%people.length],x-h*.25+sway,y-h,h*.5,h)}}}
 else if(o.type==='lever'){
  poly([[o.x-.44,.02,o.z-.32],[o.x+.44,.02,o.z-.32],[o.x+.44,.02,o.z+.32],[o.x-.44,.02,o.z+.32]],'rgba(18,22,18,.42)');
  mesh3d((_,box)=>{box(o.x-.34,o.x+.34,0,.16,o.z-.22,o.z+.22,['#383e38','#282e29','#222723','#2e342f','#343b35']);box(o.x-.24,o.x+.24,.16,.24,o.z-.07,o.z+.07,['#4c524b','#363c36','#2e332e','#3b413b','#444a43'])});
  let base=project(o.x,.22,o.z),knob=project(o.x+(lever-.5)*.65,.95,o.z);
  if(base&&knob){line(base[0],base[1],knob[0],knob[1],'#262c27',k*.085);g.fillStyle='#a14f43';g.beginPath();g.arc(knob[0],knob[1],k*.095,0,7);g.fill();g.fillStyle='rgba(255,220,205,.35)';g.beginPath();g.arc(knob[0]-k*.03,knob[1]-k*.03,k*.032,0,7);g.fill();leverHit={x:knob[0],y:knob[1],r:Math.max(25,k*.25)}}
 }else if(o.type==='secret'){
  poly([[o.x-.28,.02,o.z-.28],[o.x+.28,.02,o.z-.28],[o.x+.28,.02,o.z+.28],[o.x-.28,.02,o.z+.28]],'rgba(18,22,18,.38)');
  mesh3d((_,box)=>{box(o.x-.18,o.x+.18,0,o.h,o.z-.18,o.z+.18,['#565245','#444136','#38362d','#4b473b','#595547']);if(!archive.found.includes('secret'+chapter)&&!(paperOpen&&paperKind==='secret'))box(o.x-.10,o.x+.10,o.h,o.h+.045,o.z-.08,o.z+.08,['#cbb994','#9e8e6e','#8a7b5e','#a89776','#bca985'])});
  if(!archive.found.includes('secret'+chapter)){const hp=project(o.x,o.h+.02,o.z);if(hp)secretHit={x:hp[0],y:hp[1],r:Math.max(22,k*.25)}}
 }else if(o.type==='memory'){
  poly([[o.x-.52,.02,o.z-.28],[o.x+.52,.02,o.z-.28],[o.x+.52,.02,o.z+.28],[o.x-.52,.02,o.z+.28]],'rgba(16,20,16,.44)');
  mesh3d((_,box)=>{
   for(const sx of [-.38,.32]){box(o.x+sx,o.x+sx+.06,0,.51,o.z-.18,o.z-.12,['#3f433b','#2f332c','#292d26','#343831','#43483f']);box(o.x+sx,o.x+sx+.06,0,.90,o.z+.13,o.z+.19,['#3f433b','#2f332c','#292d26','#343831','#43483f'])}
   for(let j=0;j<3;j++)box(o.x-.44,o.x+.44,.49,.53,o.z-.19+j*.12,o.z-.10+j*.12,['#6f5d47','#534535','#473b2d','#5a4b3a','#665541']);
   box(o.x-.44,o.x+.44,.64,.74,o.z+.09,o.z+.13,['#6a5944','#514333','#44382a','#564837','#61513e']);
   box(o.x-.44,o.x+.44,.78,.88,o.z+.09,o.z+.13,['#6a5944','#514333','#44382a','#564837','#61513e']);
   if(!(paperOpen&&paperKind==='memory')){box(o.x-.18,o.x+.18,.53,.55,o.z-.10,o.z+.08,['#dcd4c1','#b7ae9a','#a39b88','#b8af9b','#cbc3af']);box(o.x-.04,o.x+.04,.55,.555,o.z-.02,o.z+.02,['#7b4238','#65352d','#5a2f27','#6d3a31','#753e35'])}
  });
  const hp=project(o.x,.60,o.z);if(hp)memoryHit={x:hp[0],y:hp[1],r:Math.max(26,k*.48)}
 }else if(o.type==='sign'){
  poly([[o.x-.25,.02,o.z-.25],[o.x+.25,.02,o.z-.25],[o.x+.25,.02,o.z+.25],[o.x-.25,.02,o.z+.25]],'rgba(16,20,16,.38)');
  mesh3d((_,box)=>{
   box(o.x-.055,o.x+.055,0,o.h-.12,o.z-.01,o.z+.10,['#454034','#343027','#2a271f','#39352b','#4a4539']);
   box(o.x-.58,o.x+.58,o.h-.52,o.h,o.z-.07,o.z-.01,['#54584e','#353931','#2b2f28','#3a3f36','#474c43']);
   box(o.x-.52,o.x+.52,o.h-.46,o.h-.06,o.z-.078,o.z-.07,['#b9b6a8','#b0ada0','#98968a','#a2a093','#acaa9c']);
  });
  const fp=project(o.x,o.h-.26,o.z-.082);
  if(fp&&cam.z<o.z-.08){if(k>25){g.fillStyle='#1d201a';g.font=`bold ${k*.14}px Georgia`;g.textAlign='center';g.fillText('NOTICE',fp[0],fp[1]+k*.045)}signHit={x:fp[0],y:fp[1],r:Math.max(26,k*.65)}}
 }else if(o.type==='building'){
  const w=o.h*.58,d=o.h*.52;
  poly([[o.x-w*1.1,.02,o.z-d*1.1],[o.x+w*1.1,.02,o.z-d*1.1],[o.x+w*1.1,.02,o.z+d*1.1],[o.x-w*1.1,.02,o.z+d*1.1]],'rgba(14,18,14,.42)');
  mesh3d((face,box)=>{
   box(o.x-w,o.x+w,0,.4,o.z-d,o.z+d,['#3c4038','#2e322b','#252923','#31362e','#3b4037']);
   box(o.x-w*.96,o.x+w*.96,.4,o.h,o.z-d*.96,o.z+d*.96,['#4b5046','#3f453b','#343931','#42483e','#52584d']);
   box(o.x-w*.32,o.x+w*.08,.4,o.h*.56,o.z-d*.98,o.z-d*.95,['#2e2b24','#28251e','#23201a','#29261f','#332f27']);
   box(o.x-w*.72,o.x+w*.72,o.h*.62,o.h*.88,o.z-d*.98,o.z-d*.95,['#263130','#202b2a','#1c2625','#222d2c','#293635']);
   face([[o.x-w*1.12,o.h,o.z-d*1.12],[o.x+w*1.12,o.h,o.z-d*1.12],[o.x,o.h*1.28,o.z]],'#323832');
   face([[o.x-w*1.12,o.h,o.z+d*1.12],[o.x+w*1.12,o.h,o.z+d*1.12],[o.x,o.h*1.28,o.z]],'#272c27');
   face([[o.x-w*1.12,o.h,o.z-d*1.12],[o.x-w*1.12,o.h,o.z+d*1.12],[o.x,o.h*1.28,o.z]],'#2c312b');
   face([[o.x+w*1.12,o.h,o.z-d*1.12],[o.x+w*1.12,o.h,o.z+d*1.12],[o.x,o.h*1.28,o.z]],'#3d433b');
  });
 }else{
  const w=o.h*.55,d=o.h*.48;
  poly([[o.x-w*1.08,.02,o.z-d*1.08],[o.x+w*1.08,.02,o.z-d*1.08],[o.x+w*1.08,.02,o.z+d*1.08],[o.x-w*1.08,.02,o.z+d*1.08]],'rgba(14,18,14,.42)');
  mesh3d((_,box)=>{
   box(o.x-w,o.x+w,0,o.h*.94,o.z-d,o.z+d,['#5c5244','#4c4337','#3d362c','#484035','#635849']);
   box(o.x-w*1.06,o.x+w*1.06,o.h*.94,o.h*1.06,o.z-d*1.06,o.z+d*1.06,['#45483f','#363932','#2c2f28','#33362f','#41453c']);
   box(o.x-w*.30,o.x+w*.16,0,o.h*.68,o.z-d*1.02,o.z-d*.99,['#322d25','#29251e','#23201a','#2b2720','#363128']);
   box(o.x+w*.34,o.x+w*.64,o.h*.54,o.h*.74,o.z-d*1.02,o.z-d*.99,['#3a413b','#6b654c','#252b27','#2b322d','#343c36']);
  });
 }
 g.globalAlpha=1}
function drawTrain(z,route){
 const center=v=>route?branch(v):0, faces=[];
 function face(points,color){faces.push({points,color,d:points.reduce((a,p)=>a+local(p[0],p[2])[1],0)/points.length})}
 function pt(x,y,b){return [center(z+b)+x,y,z+b]}
 function box(x0,x1,y0,y1,b0,b1,colors){let a=pt(x0,y0,b0),b=pt(x1,y0,b0),c=pt(x1,y1,b0),d=pt(x0,y1,b0),e=pt(x0,y0,b1),f=pt(x1,y0,b1),h=pt(x1,y1,b1),i=pt(x0,y1,b1);face([a,b,c,d],colors[0]);face([e,f,h,i],colors[0]);face([a,e,i,d],colors[1]);face([b,f,h,c],colors[2]);face([d,c,h,i],colors[3]);}
 poly([pt(-1.38,.025,-11.2),pt(1.38,.025,-11.2),pt(1.38,.025,.45),pt(-1.38,.025,.45)],'rgba(10,14,10,.56)');
 const steel=['#444b43','#303a34','#3c463e','#62695d'];
 box(-1.25,1.25,.38,.85,-11,0,['#242b27','#252c27','#303630','#444b42']);
 box(-1.05,1.05,.16,.38,-.1,.28,['#1c221e','#232924','#2c322c','#393f37']);
 box(-1.12,1.12,.85,2.35,-10.7,-.12,steel);
 box(-1.12,1.12,2.35,3.05,-3.6,-.18,steel);
 box(-1.22,1.22,3.05,3.19,-3.8,-.08,['#303630','#353b34','#41483e','#777b6e']);
 box(-.16,.16,3.19,3.46,-2.9,-2.5,['#262c27','#202521','#2d332d','#424840']);
 for(let side of [-1,1]){let a=side<0?- .94:.08,b=side<0?-.08:.94;box(a,b,2.43,2.91,-.115,-.065,['#182b2c','#253b3b','#253b3b','#526564']);box(a,b,1.03,1.17,-.11,-.055,['#a69b70','#8a805b','#8a805b','#b3a47c']);box(side*.72-.12,side*.72+.12,.52,.72,.0,.18,['#3c423b','#2d322c','#343a33','#5e645a']);box(side*.78-.15,side*.78+.15,1.71,1.99,-.11,-.02,['#323831','#2a2f29','#2a2f29','#535a4f']);box(side*.78-.12,side*.78+.12,1.74,1.96,-.09,-.01,['#fffbe5','#d9d0ad','#d9d0ad','#fffbea']);let x=side*1.125;face([pt(x,2.43,-3.15),pt(x,2.43,-.65),pt(x,2.92,-.65),pt(x,2.92,-3.15)],'#203435');for(let j=0;j<8;j++){let b=-9.7+j*.37;face([pt(x,1.25,b),pt(x,1.25,b+.15),pt(x,2.02,b+.15),pt(x,2.02,b)],'#202a25')}for(let b of [-1.8,-3.1,-7.9,-9.2]){let points=[];for(let j=0;j<16;j++){let a=j*Math.PI/8;points.push(pt(side*.54,.615+Math.sin(a)*.42,b+Math.cos(a)*.42))}face(points,'#171e1a')}}
 box(-.34,.34,.22,.48,-.1,.18,['#1d2420','#30352e','#30352e','#51564b']);
 faces.sort((a,b)=>b.d-a.d);for(let f of faces)poly(f.points,f.color);
}
function drawHeadlightCone(){
 const active=['deciding','committed'].includes(phase)||(phase==='after'&&trainZ<100);
 if(!active)return;
 const route=phase==='after'&&answers.at(-1)?.pull,cx=v=>route?branch(v):0;
 const dist=Math.hypot(cam.x-cx(trainZ),cam.z-trainZ);
 if(dist>115)return;
 const fade=Math.min(1,(115-dist)/45);
 g.save();g.globalCompositeOperation='screen';
 for(const [len,spread,alpha] of [[42,4.4,.07],[25,2.7,.10],[11,1.5,.14]]){
  const z0=trainZ+.15,zm=trainZ+len*.5,z1=trainZ+len,x0=cx(z0),xm=cx(zm),x1=cx(z1),sm=(.95+spread)*.5;
  poly([[x0-.95,.21,z0],[x0+.95,.21,z0],[xm+sm,.21,zm],[x1+spread,.21,z1],[x1-spread,.21,z1],[xm-sm,.21,zm]],`rgba(255,244,200,${alpha*fade})`);
 }
 g.restore();
}
let glareExposure=0;
function drawHeadlightGlare(dt){
 const active=['deciding','committed'].includes(phase)||(phase==='after'&&trainZ<100);
 const route=phase==='after'&&answers.at(-1)?.pull;
 const x=route?branch(trainZ):0;
 const distance=Math.hypot(cam.x-x,cam.z-trainZ);
 const front=cam.z-trainZ;
 const aim=project(x,1.85,trainZ+.04);
 const clamp=v=>Math.max(0,Math.min(1,v));
 const cone=clamp((front/Math.max(.01,distance)-.25)/.75);
 const gaze=aim?clamp(1-Math.abs(aim[0]-W/2)/(W*.48)):0;
 const power=active&&aim?cone*clamp(1-distance/95):0;
 const target=power*Math.pow(gaze,1.5)*(reduced?.12:.82);
 glareExposure+=(target-glareExposure)*(1-Math.exp(-dt/(target>glareExposure?260:520)));
 g.save();
 if(power>.001){
  for(const side of [-1,1]){
   const p=project(x+side*.78,1.85,trainZ+.04);if(!p)continue;
   const [px,py,d]=p;
   const radius=Math.min(Math.max(W,H)*.8,Math.max(12,F/d*5.5));
   if(px+radius<0||px-radius>W||py+radius<0||py-radius>H)continue;
   const bloom=g.createRadialGradient(px,py,0,px,py,radius);
   const a=power*(reduced?.35:1);
   bloom.addColorStop(0,`rgba(255,255,242,${Math.min(1,.45+a)})`);
   bloom.addColorStop(.09,`rgba(255,249,216,${a*.85})`);
   bloom.addColorStop(.35,`rgba(255,240,196,${a*.27})`);
   bloom.addColorStop(1,'rgba(255,240,196,0)');
   g.globalCompositeOperation='screen';g.fillStyle=bloom;g.fillRect(px-radius,py-radius,radius*2,radius*2);
  }
 }
 g.globalCompositeOperation='source-over';
 if(glareExposure>.001){g.fillStyle=`rgba(255,250,226,${glareExposure})`;g.fillRect(0,0,W,H)}
 g.restore();
}
let grainPattern=null;resize();let wakeElapsed=0,wakeHorn=false;
let motion=null,scene=null,visualTime=0;const smooth=x=>x*x*(3-2*x);
function moveCamera(dt){if(reduced){Object.assign(cam,target);motion=null;return}if(!motion||motion.z!==target.z||motion.a!==target.a){motion={from:{...cam},z:target.z,a:target.a,elapsed:0,duration:Math.abs(target.a-cam.a)>.01?480:660}}motion.elapsed+=dt;let u=Math.min(1,motion.elapsed/motion.duration),e=u*u*u*(u*(u*6-15)+10);for(const k of ['x','z','a'])cam[k]=motion.from[k]+(target[k]-motion.from[k])*e;if(u===1)Object.assign(cam,target)}
function moving(){return !!scene||Math.abs(cam.z-target.z)>.015||Math.abs(cam.a-target.a)>.005}
function fadeScene(action){if(scene)return;if(reduced){action();motion=null;return}scene={elapsed:0,action,swapped:false,out:phase==='after'?1800:420,into:phase==='after'?1400:650};$('sceneFade').classList.add('active')}
function updateScene(dt){if(!scene)return;scene.elapsed+=dt;let t=scene.elapsed;if(t>=scene.out&&!scene.swapped){scene.swapped=true;scene.action();motion=null} $('sceneFade').style.opacity=String(t<scene.out?smooth(t/scene.out):1-smooth(Math.min(1,(t-scene.out)/scene.into)));if(t>=scene.out+scene.into){scene=null;$('sceneFade').classList.remove('active');$('sceneFade').style.opacity='0'}}
const textJobs=new WeakMap();function softText(el,value){let old=textJobs.get(el);if(old?.value===value||!old&&el.textContent===value)return;if(old)clearTimeout(old.timer);if(reduced||!el.textContent){el.textContent=value;el.style.opacity='1';textJobs.delete(el);return}el.style.opacity='0';let job={value,timer:setTimeout(()=>{el.textContent=value;el.style.opacity='1';textJobs.delete(el)},180)};textJobs.set(el,job)}

function finishWake(){if(phase!=='waking')return;phase='explore';recover('wake');arrival=3500;$('wake').hidden=true;canvas.style.filter='';$('wakeLine').textContent='';$('mute').hidden=false;$('touch').hidden=false;$('skipWake').blur();render()}
function updateWake(elapsed){wakeElapsed+=elapsed;let t=wakeElapsed,open=Math.max(0,Math.min(1,(t-900)/2400));open=smooth(open);let darkness=1-open;if(!reduced&&t>1500&&t<2200)darkness=Math.max(darkness,Math.sin((t-1500)/700*Math.PI)*.88);$('wake').style.background=`rgba(0,0,0,${reduced?(t<900?1:0):darkness})`;canvas.style.filter=reduced?'':`blur(${(1-open)*9}px)`;if(t>=3400&&!wakeHorn){wakeHorn=true;horn(.065)}let line=t<2400?'':t<4700?'Woah… where am I?':t<7500?'How did I get here?':t<9600?'I don’t remember coming here.':'';softText($('wakeLine'),line);if(t>=10500)finishWake()}
$('skipWake').onclick=finishWake;

let gb=null;
function genGround(){const r=rng(4242),a=[];for(let i=0;i<460;i++){const x=(r()-.5)*70,z=-80+r()*170;if(Math.abs(x)<5.4||(z>0&&Math.abs(x-branch(z))<5))continue;a.push({x,z,k:i%7===0?'p':i%3===0?'m':i%2?'t':'s',s:.3+r()*1.6,r:r()})}return a}
function ell(x,z,rx,rz,y){const p=[];for(let i=0;i<12;i++){const a=i/12*6.283;p.push([x+Math.cos(a)*rx,y,z+Math.sin(a)*rz])}return p}
function drawGround(){if(!gb)gb=genGround();g.save();for(const o of gb){const dx=o.x-cam.x,dz=o.z-cam.z;if(Math.abs(dx)>46||Math.abs(dz)>46)continue;const d=Math.hypot(dx,dz);g.globalAlpha=Math.max(0,1-d/46);
 if(o.k==='p'){poly(ell(o.x,o.z,o.s*1.3,o.s*.8,.004),'rgba(150,164,152,.22)');poly(ell(o.x-o.s*.15,o.z,o.s*.8,o.s*.35,.005),'rgba(210,216,204,.13)')}
 else if(o.k==='m'){poly(ell(o.x,o.z,o.s*2.4,o.s*1.8,.002),o.r>.5?'rgba(22,28,22,.2)':'rgba(125,136,116,.08)')}
 else{const p=project(o.x,0,o.z);if(!p)continue;const k=F/p[2];if(p[0]<-20||p[0]>W+20||p[1]>H+20)continue;
  if(o.k==='t'){g.strokeStyle='rgba(58,68,50,.6)';g.lineWidth=Math.max(1,k*.012);g.beginPath();for(let j=0;j<5;j++){g.moveTo(p[0]+(j-2)*k*.02,p[1]);g.lineTo(p[0]+(j-2)*k*.05*(o.r+.5),p[1]-k*(.1+o.r*.1)*o.s)}g.stroke()}
  else{g.fillStyle='rgba(84,86,74,.55)';g.beginPath();g.ellipse(p[0],p[1],k*.04*o.s,k*.022*o.s,0,0,6.283);g.fill()}}}
 g.restore()}
function drawMist(t){const m=reduced?0:t;g.save();
 for(let i=0;i<4;i++){const cx=((i*.31*W+m*(.006+i*.004))%(W*1.8))-W*.4,cy=H*(.47+i*.055),rx=W*(.45+i*.12),ry=H*(.05+i*.02);g.save();g.translate(cx,cy);g.scale(1,ry/rx);const f=g.createRadialGradient(0,0,0,0,0,rx);f.addColorStop(0,`rgba(196,202,188,${.10+.02*i+weather*.03})`);f.addColorStop(1,'rgba(196,202,188,0)');g.fillStyle=f;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore()}
 if(weather<.58){g.globalCompositeOperation='screen';
  // Removed hard-edged screen-space light shafts; retain mist and particles.
  const R=24,wrap=(v,c,R)=>((v-c)%R+R)%R-R/2+c;
  for(let i=0;i<40;i++){const q=rng(i*53+7),bx=q()*R,by=.3+q()*3.2,bz=q()*R,wx=wrap(bx+Math.sin(m*.0002+i)*1.5+m*.0002*(1+i%3),cam.x,R),wz=wrap(bz+m*.00015*(1+i%2),cam.z,R),p=project(wx,by+Math.sin(m*.0004+i*2)*.3,wz);if(!p)continue;const s=Math.max(.8,F/p[2]*.012)*(.6+(i%4)*.3),a=Math.max(0,.2+.14*Math.sin(m*.001+i*2))*Math.min(1,(R/2-Math.hypot(wx-cam.x,wz-cam.z))/6),f=g.createRadialGradient(p[0],p[1],0,p[0],p[1],s*3.5);f.addColorStop(0,`rgba(235,230,200,${a})`);f.addColorStop(1,'rgba(235,230,200,0)');g.fillStyle=f;g.fillRect(p[0]-s*4,p[1]-s*4,s*8,s*8)}
  if(!reduced)for(let i=0;i<6;i++){const q=rng(i*91+13),M=20,bx=q()*M,bz=q()*M,wx=wrap(bx,cam.x,M)+Math.sin(t*.0007+i*2)*.9+Math.sin(t*.0023+i)*.15,wz=wrap(bz,cam.z,M)+Math.cos(t*.0006+i*3)*.9,wy=1+q()*1.4+Math.cos(t*.0009+i*3)*.35,p=project(wx,wy,wz);if(!p||p[2]>14)continue;const s=Math.max(2,F/p[2]*.05),fl=Math.sin(t*.03+i)*.8;g.strokeStyle=`rgba(222,220,200,${.5*Math.min(1,(14-p[2])/5)})`;g.lineWidth=1.2;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]-s*2,p[1]-s*(1+fl));g.moveTo(p[0],p[1]);g.lineTo(p[0]+s*2,p[1]-s*(1+fl));g.stroke()}}
 g.restore()}
function glows(){const p=.5+.5*Math.sin(visualTime*.003),pts=[];
 if(phase==='deciding'&&leverHit)pts.push([leverHit,'255,150,120']);
 if(phase==='explore'&&dir===0&&!moving()){if(node===0&&memoryHit&&!seen.has('memory'))pts.push([memoryHit,'240,225,185']);if(node===1&&signHit&&!seen.has('clue'))pts.push([signHit,'240,225,185'])}
 if(phase==='explore'&&dir===3&&secretHit)pts.push([secretHit,'240,225,185']);
 g.save();g.globalCompositeOperation='screen';for(const [h,c] of pts){const r=Math.min(h.r,90)*(1.1+(reduced?0:.25*p)),f=g.createRadialGradient(h.x,h.y,0,h.x,h.y,r);f.addColorStop(0,`rgba(${c},${.3+.12*p})`);f.addColorStop(.4,`rgba(${c},.1)`);f.addColorStop(1,`rgba(${c},0)`);g.fillStyle=f;g.beginPath();g.arc(h.x,h.y,r,0,6.283);g.fill()}g.restore()}
const departureLines=[['Somewhere, a life continued.','Somewhere, a life continued.'],['A familiar voice fell silent.','Five voices you never knew fell silent.'],['The truth slipped out of reach.','The truth remained, without an answer.'],['There was no way home.','Home was still there.']];
let departureStage=-1;
function updateDeparture(){
 const stage=after<5200?0:after<7600?1:after<11000?2:3;
 if(stage!==departureStage){departureStage=stage;if(stage===2)tick(480,.035);if(stage===3)settled=true;render()}
}
function draw(t){let elapsed=last?Math.min(250,Math.max(0,t-last)):0,dt=Math.min(80,elapsed);last=t;if(document.hidden||paused||!$('memoryArchive').hidden){requestAnimationFrame(draw);return}if(touchDevice.matches&&elapsed>0&&elapsed<150){if(elapsed>32){slowFrames++;fastFrames=0}else if(elapsed<21){fastFrames++;slowFrames=Math.max(0,slowFrames-1)}else{slowFrames=Math.max(0,slowFrames-1);fastFrames=0}if(slowFrames>=45&&mobileQuality>.71){mobileQuality=Math.max(.7,mobileQuality-.1);slowFrames=0;resize()}else if(fastFrames>=300&&mobileQuality<1){mobileQuality=Math.min(1,mobileQuality+.1);fastFrames=0;resize()}}visualTime+=dt;$('pauseButton').hidden=!canPause();updateScene(dt);const framePhase=phase;if(phase==='waking')updateWake(elapsed);if(phase==='deciding'&&!untimed){remaining=Math.max(0,remaining-elapsed);trainZ=-75+(1-remaining/12000)*69;if(!remaining)resolve(false,true)}if(framePhase==='committed'&&phase==='committed'){remaining=Math.max(0,remaining-elapsed);trainZ=-75+(1-remaining/12000)*69;if(!remaining){phase='after';after=0;render()}}if(phase==='after'){after+=framePhase==='after'?Math.min(elapsed,100):0;trainZ=-6+after*.019;updateDeparture()}if(phase==='explore'&&arrival<3500){arrival+=elapsed;if(arrival>=3500)render()}let u=phase==='deciding'&&!untimed?1-remaining/12000:0;let ease=reduced?1:1-Math.exp(-dt/105);moveCamera(dt);lever+=(Number(answers.at(-1)?.chapter===chapter&&answers.at(-1)?.pull)-lever)*ease;let p=palettes[chapter],sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,p[2]);sky.addColorStop(.32,p[1]);sky.addColorStop(.455,p[0]);sky.addColorStop(.475,p[1]);sky.addColorStop(1,p[2]);g.fillStyle=sky;g.fillRect(0,0,W,H);let haze=g.createLinearGradient(0,H*.40,0,H*.54);haze.addColorStop(0,'rgba(198,204,190,0)');haze.addColorStop(.45,'rgba(198,204,190,.16)');haze.addColorStop(1,'rgba(198,204,190,0)');g.fillStyle=haze;g.fillRect(0,H*.40,W,H*.14);drawGround();drawTracks();drawHeadlightCone();leverHit=null;signHit=null;memoryHit=null;secretHit=null;let objs=world.filter(o=>!(phase==='after'&&trainZ>=o.z&&o.route===Number(answers.at(-1).pull))).filter(o=>Math.abs(o.x-cam.x)<120&&Math.abs(o.z-cam.z)<120).map(o=>({...o,d:local(o.x,o.z)[1]})).filter(o=>o.d>.18).sort((a,b)=>b.d-a.d);if(['deciding','committed'].includes(phase)||phase==='after'&&trainZ<100){let z=trainZ;let route=phase==='after'&&answers.at(-1).pull;let x=route?branch(z):0;objs.push({x,z,h:3.4,type:'train',d:local(x,z)[1]});objs.sort((a,b)=>b.d-a.d)}if(phase==='station'){objs.push({x:0,z:5,h:3.4,type:'train',d:local(0,5)[1]});objs.sort((a,b)=>b.d-a.d)}for(let o of objs){if(o.type==='train'){g.save();if(phase==='after')g.globalAlpha=1-smooth(Math.max(0,Math.min(1,(after-3000)/2500)));drawTrain(o.z,phase==='after'&&answers.at(-1)?.pull);g.restore()}else object(o)}for(let i=0;i<3;i++){let x=(W*(i*.47)+(reduced?0:visualTime*.012))%(W*1.6)-W*.3,y=H*(.43+i*.09),f=g.createRadialGradient(x,y,0,x,y,W*.48);f.addColorStop(0,`rgba(197,200,181,${.13+weather*.045})`);f.addColorStop(1,'#c5c8b500');g.fillStyle=f;g.fillRect(0,0,W,H)}drawMist(visualTime);glows();g.fillStyle=grainPattern||(grainPattern=g.createPattern(grain,'repeat'));g.fillRect(0,0,W,H);let v=g.createRadialGradient(W/2,H*.45,H*.15,W/2,H*.5,Math.max(W,H)*.7);v.addColorStop(0,'#10151000');v.addColorStop(1,'#101510dc');g.fillStyle=v;g.fillRect(0,0,W,H);atmosphere(visualTime);drawHeadlightGlare(dt);flushMemory();$('timer').style.width=remaining/120+'%';if(phase==='after'&&hornChapter!==chapter&&trainZ>=2){hornChapter=chapter;horn()}if(t-audioAt>50){audioAt=t;updateAudio(u)}requestAnimationFrame(draw)}
let ac,master,wind,rumble,train,pan,railFilter,lastBeat=0, hornChapter=-1;
function sound(){if(ac){ac.resume().catch(()=>{});return}try{
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 ac=new Audio();master=ac.createGain();master.gain.value=0;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=5;master.connect(limiter).connect(ac.destination);
 const r=rng(999);function noise(seconds,colour){const b=ac.createBuffer(1,Math.floor(ac.sampleRate*seconds),ac.sampleRate),d=b.getChannelData(0);let z=0;for(let i=0;i<d.length;i++){z=colour*z+(r()*2-1)*(1-colour);d[i]=z}const fade=Math.floor(ac.sampleRate*.12);for(let i=0;i<fade;i++){d[i]*=i/fade;d[d.length-1-i]*=i/fade}return b}
 function layer(buffer,hz,type){const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=buffer;n.loop=true;f.type=type;f.frequency.value=hz;g.gain.value=0;n.connect(f).connect(g);n.start();return {g,f}}
 let w=layer(noise(19,.75),420,'lowpass');wind=w.g;wind.connect(master);
 let rr=layer(noise(13,.94),100,'lowpass');rumble=rr.g;rumble.connect(master);
 let tr=layer(noise(11,.4),340,'lowpass');train=tr.g;railFilter=tr.f;pan=ac.createStereoPanner?ac.createStereoPanner():null;if(pan)train.connect(pan).connect(master);else train.connect(master);
 ac.resume().catch(()=>{});
 }catch(e){if(ac)ac.close().catch(()=>{});ac=null;console.warn('Audio unavailable',e)}}
function updateAudio(u){if(!ac||ac.state!=='running')return;let t=ac.currentTime;let active=['deciding','committed'].includes(phase)||phase==='after'&&after<(chapter===3?7700:5500),quiet=phase==='after'&&after>=5200;let intensity=active?Math.max(phase==='after'&&chapter===3?.18:0,1-Math.hypot(cam.x-(phase==='after'&&answers.at(-1)?.pull?branch(trainZ):0),cam.z-trainZ)/85)*(phase==='after'?1-smooth(Math.max(0,Math.min(1,(after-(chapter===3?5200:3000))/2500))):1):0;master.gain.setTargetAtTime(muted||document.hidden?0:.48,t,.12);wind.gain.setTargetAtTime(quiet||['intro','reflection','station'].includes(phase)?0:.22,t,.3);rumble.gain.setTargetAtTime(active?intensity*intensity*.79:0,t,.12);train.gain.setTargetAtTime(active?intensity*intensity*.465:0,t,.12);railFilter.frequency.setTargetAtTime(240+intensity*900,t,.2);if(pan)pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,local(phase==='after'&&answers.at(-1)?.pull?branch(trainZ):0,trainZ)[0]/20)),t,.12);if(active&&intensity>.03&&!muted&&t-lastBeat> .85-intensity*.57){lastBeat=t;tick(65+intensity*25,.045+intensity*.04)}}
function horn(volume=.24){if(!ac||muted||ac.state!=='running')return;const t=ac.currentTime, envelope=ac.createGain(), filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1250;envelope.gain.setValueAtTime(0,t);envelope.gain.linearRampToValueAtTime(volume,t+.09);envelope.gain.setValueAtTime(volume,t+.43);envelope.gain.linearRampToValueAtTime(0,t+.72);filter.connect(envelope);if(pan){const spatial=ac.createStereoPanner();spatial.pan.value=pan.pan.value;envelope.connect(spatial).connect(master);setTimeout(()=>spatial.disconnect(),900)}else envelope.connect(master);let pending=3;for(const f of [196,247,294]){const o=ac.createOscillator(),gain=ac.createGain();o.type='sawtooth';o.frequency.value=f;gain.gain.value=.32;o.connect(gain).connect(filter);o.onended=()=>{o.disconnect();gain.disconnect();if(!--pending){filter.disconnect();envelope.disconnect()}};o.start(t);o.stop(t+.75)}}
function tick(freq=110,volume=.055){if(!ac||muted||ac.state!=='running')return;let o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(35,t+.12);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(volume,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(a).connect(master);o.onended=()=>{o.disconnect();a.disconnect()};o.start();o.stop(t+.18)}
function memoryText(){let m=memories[chapter],extra='';if(chapter===1)extra=answers[0].pull?'\n\nA pencilled note: The older passenger asked whether the other person made it.':'\n\nA pencilled note: The younger passenger asked whether the other person made it.';if(chapter===2)extra=answers[1].pull?'\n\nThe five survivors have signed a request for an inquiry.':'\n\nOne survivor has signed a request for an inquiry. The signature looks familiar.';if(chapter===3)extra=answers[2].pull?'\n\nThe inquiry file is marked: evidence unavailable.':'\n\nThe inquiry file is marked: evidence recovered; examination pending.';return m.body+extra+(returning?'\n\nA pencilled note: '+['This place feels familiar.','I have seen this photograph before.','The handwriting seems familiar.','Was this always here?'][chapter]:'')}
let paperKind='',memoryHit=null;
function render(){let c=chapters[chapter],text='',hint='';if(phase==='explore'){if(node===0&&dir===0){hint=seen.has('memory')?'W · Follow the railway':'E · Examine the object ahead'}if(node===1&&dir===0)hint=seen.has('clue')?'W · Approach the junction':'E · Read the signal notice';if(node===2&&dir===0)hint=seen.has('clue')&&seen.has('memory')?'E · Examine the switch':'Read the objects along the path first';if(dir!==0)hint=node===0&&dir===3&&!archive.found.includes('secret'+chapter)?'E · Examine the small object':'A / D · Turn · W / S · Move';}else if(phase==='ready'){text=c.question;hint='E · When ready'}else if(phase==='deciding'){hint=dir===0?'E · Divert the train':'Turn towards the switch'}else if(phase==='committed'){hint=''}else if(phase==='after'){if(departureStage===2)text=departureLines[chapter][answers.at(-1)?.pull?0:1];if(settled)hint='W · Follow the line when ready';else if(returning)hint='W · Skip reflection'}else if(phase==='station'){hint=dir===0?'E · Examine the return ticket':'A / D · Turn'}softText($('caption'),text);softText($('hint'),mobileHint(hint));$('timer').hidden=phase!=='deciding'||untimed||!visible;$('leave').hidden=phase!=='deciding'||!untimed}
let paperClosing=false,paperFrame=0;
function paperRustle(){if(!ac||muted||ac.state!=='running')return;let t=ac.currentTime,b=ac.createBuffer(1,Math.floor(ac.sampleRate*.32),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length)**2;let src=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();src.buffer=b;f.type='bandpass';f.frequency.value=2100;f.Q.value=.65;v.gain.value=.075;src.connect(f).connect(v).connect(master);src.onended=()=>{src.disconnect();f.disconnect();v.disconnect()};src.start(t)}
function stylePaperText(kind,body){const root=$('paperText');root.replaceChildren();if(kind==='clue'){root.textContent=body;return}const rules=[[/If the clock stops, follow the line\./g,'ink'],[/“Don’t miss the last train\. I’ll wait\.”/g,'ink'],[/“I could not see their face\.”/g,'ink pencil'],[/A pencilled note: [^\n]+/g,'ink pencil'],[/You recognise the handwriting\. It is yours\.|You remember the voice, but not the journey here\.|A kitchen table\. Two cups\. Someone laughing just outside the frame\.|The shelter contains your bag, your keys and the return ticket\.|The worker has left a flask beside the track\. It is still warm\./g,'thought']];let matches=[];for(const [pattern,cls] of rules)for(const m of body.matchAll(pattern))matches.push({start:m.index,end:m.index+m[0].length,cls});matches.sort((a,b)=>a.start-b.start);let pos=0;for(const m of matches){if(m.start<pos)continue;root.append(document.createTextNode(body.slice(pos,m.start)));const span=document.createElement('span');span.className=m.cls;span.textContent=body.slice(m.start,m.end);root.append(span);pos=m.end}root.append(document.createTextNode(body.slice(pos)))}
function showPaper(kind,title,body){paperKind=kind;paperOpen=true;paperClosing=false;let el=$('document'),p=$('paper'),hit=kind==='secret'?secretHit:kind==='memory'?memoryHit:signHit;el.style.setProperty('--ox',((hit?.x??W/2)/W*innerWidth-innerWidth/2)+'px');el.style.setProperty('--oy',((hit?.y??H/2)/H*innerHeight-innerHeight/2)+'px');el.classList.toggle('fixedNotice',kind==='clue');p.dataset.style=kind==='secret'?'photo':kind==='clue'?'notice':['ticket','photo','report','report'][chapter];$('paperTitle').textContent=title;stylePaperText(kind,body);$('closePaper').textContent=kind==='secret'?'Take it · E':kind==='clue'?'Step back · E':'Put it down · E';el.classList.remove('held');el.hidden=false;p.scrollTop=0;for(let id of ['hint','caption','touch','mute'])$(id).style.visibility='hidden';if(kind!=='clue')paperRustle();paperFrame=requestAnimationFrame(()=>{paperFrame=requestAnimationFrame(()=>{if(!paperClosing)el.classList.add('held')})});$('paper').tabIndex=-1;$('paper').focus({preventScroll:true})}
function openPaper(){if(paperOpen||phase!=='explore'||dir!==0||moving())return;if(node===0&&memoryHit)showPaper('memory',memories[chapter].title,memoryText());else if(node===1&&signHit)showPaper('clue','Signal notice',chapters[chapter].clue)}
$('closePaper').onclick=()=>{if(!paperOpen||paperClosing)return;paperClosing=true;cancelAnimationFrame(paperFrame);if(paperKind==='secret'){recover('secret'+chapter);world=world.filter(o=>o.type!=='secret');secretHit=null;$('document').style.setProperty('--ox','0px');$('document').style.setProperty('--oy','65vh')}$('document').classList.remove('held');if(paperKind!=='clue')paperRustle();setTimeout(()=>{paperOpen=false;paperClosing=false;seen.add(paperKind);$('document').hidden=true;$('closePaper').blur();for(let id of ['hint','caption','touch','mute'])$(id).style.visibility='';render()},reduced?0:580)};
$('leave').onclick=()=>{if(!paused)resolve(false)};
function resolve(pull,timeout=false){if(phase!=='deciding')return;recover('choice'+chapter);if(timeout)recover('hesitate');answers.push({chapter,pull,timeout,outcome:pull?chapters[chapter].yes:chapters[chapter].no});phase=remaining>0?'committed':'after';if(untimed)remaining=12000;after=0;settled=false;departureStage=-1;if(pull)tick(220);render()}
function interact(){if(paused)return;if(scene||paperOpen||moving())return;if(phase==='explore'&&node===0&&dir===3&&secretHit&&!archive.found.includes('secret'+chapter)){showPaper('secret',...secrets[chapter]);return}if(dir!==0)return;if(phase==='station'){if(memoryHit)ending();return}if(node===0||node===1){openPaper();return}if(node!==2||!leverHit)return;if(phase==='explore'&&seen.has('clue')&&seen.has('memory')){phase='ready';render()}else if(phase==='ready'){phase='deciding';trainZ=-75;remaining=12000;last=performance.now();render()}else if(phase==='deciding')resolve(true)}function advance(){if(scene||(!settled&&!returning))return;fadeScene(advanceNow)}function advanceNow(){nextWeather();if(chapter<3){chapter++;arrival=0;node=0;dir=0;cam={x:3.4,z:-14,a:0};target={...cam};seen.clear();lever=0;makeWorld();validateWorld();phase='explore';render()}else{phase='station';node=0;dir=0;cam={x:3.4,z:-14,a:0};target={...cam};world=world.filter(o=>!['person','crate','lever','sign','memory','secret'].includes(o.type));world.push({x:4.65,z:-11.4,h:.95,type:'memory'});render()}}
function restartJourney(){
 if(phase!=='reflection'&&!paused)return;
 cancelAnimationFrame(carriageFrame);$('memoryArchive').hidden=true;
 $('reflection')?.remove();$('intro').hidden=false;$('cover').hidden=false;$('options').hidden=true;
 scene=null;motion=null;$('sceneFade').classList.remove('active');$('sceneFade').style.opacity='0';
 for(const id of ['caption','hint','wakeLine']){const el=$(id),job=textJobs.get(el);if(job)clearTimeout(job.timer);textJobs.delete(el);el.textContent='';el.style.opacity='1'}phase='intro';chapter=0;node=0;dir=0;answers=[];seen.clear();cam={x:3.4,z:-14,a:0};target={...cam};
 trainZ=-75;remaining=12000;after=0;arrival=0;settled=false;lever=0;hornChapter=-1;glareExposure=0;wakeElapsed=0;wakeHorn=false;returning=archive.runs>0;nextWeather();makeWorld();validateWorld();
 clearTimeout(toastTimer);toastTimer=null;toastQueue=[];$('memoryToast').classList.remove('show');
 $('touch').hidden=true;$('leave').hidden=true;$('timer').hidden=true;$('mute').hidden=true;$('wake').hidden=true;canvas.style.filter='';
 last=performance.now();render();$('begin').focus();
}
function ending(){if(phase==='reflection')return;phase='reflection';softText($('caption'),'');softText($('hint'),'');$('touch').hidden=true;$('leave').hidden=true;$('timer').hidden=true;$('mute').hidden=true;for(const id of ['caption','hint']){const el=$(id),job=textJobs.get(el);if(job)clearTimeout(job.timer);textJobs.delete(el);el.textContent='';}$('cover').hidden=false;$('intro').hidden=true;const reflection=document.createElement('div');reflection.id='reflection';reflection.innerHTML='<small>23:17 · THE LAST PLATFORM</small><h2>One way</h2>'; $('cover').append(reflection);let el=$('reflection');function para(t){let p=document.createElement('p');p.textContent=t;el.append(p)}para(answers[3].pull?'Your bag is gone. On the bench lies a blank ticket.':'Your bag is waiting on the bench. Inside is your ticket.');para(answers[2].pull?'The inquiry remains open.':'The inquiry has not yet reached a verdict.');para('On the reverse, in your handwriting:');para('You made your choices. You had your reasons. Would you make them again?');for(let label of ['Board the train','Remain on the platform']){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{const route=answers.map(a=>Number(a.pull)).join('');if(archive.routes.length&&!archive.routes.includes(route))recover('alternative');if(!archive.routes.includes(route))archive.routes.push(route);archive.runs++;archive.last=route;recover(label==='Board the train'?'board':'stay',archive.runs);recover('documents',archive.runs);if(archive.runs>=2)recover('repeat',archive.runs);if([0,1,2,3].every(i=>new Set(archive.routes.map(r=>r[i])).size===2))recover('all',archive.runs);if(archive.routes.length===16)recover('final',archive.runs);saveArchive();el.replaceChildren();para(label==='Board the train'?'The doors close. The clock begins to move.':'The train leaves. The clock begins to move.');let h=document.createElement('h1');h.style.fontSize='clamp(32px,8vw,76px)';h.textContent='DERAILED';el.append(h);para('A game to find out who you are.');let r=document.createElement('button');r.textContent='Begin again';r.onclick=restartJourney;el.append(r);let m=document.createElement('button');m.textContent='Memories';m.onclick=showArchive;el.append(m)};el.append(b)}}
function key(k){if(paused)return;if(scene||phase==='waking')return;if(paperOpen||moving())return;if(phase==='station'){if(k==='e')interact();else if(k==='a'||k==='d'){dir=(dir+(k==='a'?3:1))%4;target.a+=(k==='a'?-1:1)*Math.PI/2;render()}return}if(phase==='ready'){if(k==='e')interact();return}if(phase==='committed')return;if(phase==='after'){if(k==='w')advance();else if(k==='a'||k==='d'){dir=(dir+(k==='a'?3:1))%4;target.a+=(k==='a'?-1:1)*Math.PI/2;render()}return}if(!['explore','deciding'].includes(phase))return;if(k==='e'){interact();return}if(k==='x'&&untimed&&phase==='deciding'){resolve(false);return}if(k==='a'||k==='d'){dir=(dir+(k==='a'?3:1))%4;target.a+=(k==='a'?-1:1)*Math.PI/2}else if(phase==='explore'&&(k==='w'||k==='s')&&(dir===0||dir===2)){let n=Math.max(0,Math.min(positions.length-1,node+(k==='w'?1:-1)*(dir===2?-1:1)));if(n!==node){node=n;target.z=positions[node];tick()}}render()}
if(matchMedia('(prefers-reduced-motion: reduce)').matches){reduced=true;$('motion').checked=true;document.body.classList.add('reduced')}
$('motion').onchange=()=>{reduced=$('motion').checked;document.body.classList.toggle('reduced',reduced)};
$('begin').onclick=()=>{untimed=$('untimed').checked;visible=$('visible').checked;reduced=$('motion').checked;document.body.classList.toggle('reduced',reduced);$('cover').hidden=true;$('options').hidden=true;$('resetConfirm').hidden=true;$('resetProgress').hidden=false;phase='waking';wakeElapsed=0;wakeHorn=false;last=performance.now();$('wake').hidden=false;$('wake').style.background='#000';$('begin').blur();$('skipWake').focus({preventScroll:true});sound();render()};$('settings').onclick=()=>{$('options').hidden=!$('options').hidden;if($('options').hidden){$('resetConfirm').hidden=true;$('resetProgress').hidden=false}};$('resetProgress').onclick=()=>{$('resetProgress').hidden=true;$('resetConfirm').hidden=false;$('resetConfirmNo').focus()};$('resetConfirmNo').onclick=()=>{$('resetConfirm').hidden=true;$('resetProgress').hidden=false;$('resetProgress').focus()};$('resetConfirmYes').onclick=()=>{try{localStorage.removeItem(storageKey)}catch{storageOK=false}archive={found:[],routes:[],runs:0,last:'',details:{}};returning=false;chapter=0;node=0;dir=0;answers=[];seen.clear();cam={x:3.4,z:-14,a:0};target={...cam};clearTimeout(toastTimer);toastTimer=null;toastQueue=[];$('memoryToast').classList.remove('show');makeWorld();validateWorld();$('resetConfirm').hidden=true;$('resetProgress').hidden=false;$('options').hidden=true;$('begin').focus()};$('mute').onclick=()=>{muted=!muted;if(!muted)sound();if(ac&&master){master.gain.cancelScheduledValues(ac.currentTime);master.gain.setValueAtTime(muted?0:.48,ac.currentTime)}$('mute').blur();$('mute').textContent=muted?'Sound off':'Sound on'};document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{b.blur();key(b.dataset.k)});addEventListener('keydown',e=>{if(paused||e.repeat||!$('memoryArchive').hidden)return;if(scene){e.preventDefault();return}if(paperOpen&&e.key==='Tab'){e.preventDefault();(document.activeElement===$('closePaper')?$('paper'):$('closePaper')).focus();return}if(paperOpen&&e.key.toLowerCase()==='e'){e.preventDefault();$('closePaper').click();return}let k=({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'})[e.key]||e.key.toLowerCase();if(['w','a','s','d','e','x'].includes(k)&&e.target.tagName!=='INPUT'){e.preventDefault();key(k)}});canvas.addEventListener('click',e=>{if(performance.now()<suppressTapUntil)return;if(paused||paperOpen||scene||phase==='waking'||phase==='intro'||phase==='reflection')return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;if(secretHit&&Math.hypot(x-secretHit.x,y-secretHit.y)<secretHit.r&&dir===3&&node===0){interact();return}if(dir!==0)return;if(node===0&&memoryHit&&Math.hypot(x-memoryHit.x,y-memoryHit.y)<memoryHit.r){if(phase==='station')interact();else openPaper()}else if(node===1&&signHit&&Math.hypot(x-signHit.x,y-signHit.y)<signHit.r)openPaper();else if(node===2&&leverHit&&Math.hypot(x-leverHit.x,y-leverHit.y)<leverHit.r)interact()});document.addEventListener('visibilitychange',()=>{last=performance.now();if(ac){if(document.hidden)ac.suspend().catch(()=>{});else if(!paused)ac.resume().catch(()=>{})}});requestAnimationFrame(draw);

let paused=false, priorFocus=null;
function canPause(){return !['intro','reflection'].includes(phase)&&$('memoryArchive').hidden}
function pauseView(view){for(const id of ['pauseMain','pauseOptions','pauseConfirm'])$(id).hidden=id!==view;$(view).querySelector('button').focus()}
function openPause(){if(paused||!canPause()||paperClosing)return;paused=true;priorFocus=document.activeElement;$('pauseMenu').hidden=false;$('pauseSound').checked=!muted;$('pauseVisible').checked=visible;$('pauseMotion').checked=reduced;pauseView('pauseMain');if(ac)ac.suspend().catch(()=>{})}
function resumePause(){if(!paused)return;paused=false;$('pauseMenu').hidden=true;last=performance.now();if(ac&&!document.hidden)ac.resume().catch(()=>{});if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});render()}
$('pauseButton').onclick=openPause;$('resumeGame').onclick=resumePause;$('pauseSettings').onclick=()=>pauseView('pauseOptions');$('pauseBack').onclick=$('pauseCancel').onclick=()=>pauseView('pauseMain');$('pauseQuit').onclick=()=>pauseView('pauseConfirm');
$('pauseSound').onchange=()=>{muted=!$('pauseSound').checked;$('mute').textContent=muted?'Sound off':'Sound on';if(ac&&master){master.gain.cancelScheduledValues(ac.currentTime);master.gain.setValueAtTime(muted?0:.48,ac.currentTime)}};
$('pauseVisible').onchange=()=>{visible=$('visible').checked=$('pauseVisible').checked};$('pauseMotion').onchange=()=>{reduced=$('motion').checked=$('pauseMotion').checked;document.body.classList.toggle('reduced',reduced)};
$('pauseLeave').onclick=()=>{if(paperClosing)return;cancelAnimationFrame(paperFrame);paperOpen=false;paperClosing=false;$('document').hidden=true;$('document').classList.remove('held');for(const id of ['hint','caption','touch','mute'])$(id).style.visibility='';restartJourney();paused=false;$('pauseMenu').hidden=true;$('pauseButton').hidden=true;last=performance.now();$('begin').focus()};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!paused&&paperOpen){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!paperClosing)$('closePaper').click();return}if(paused||canPause()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(paused)resumePause();else openPause()}return}}if(paused){if(e.key==='Tab'){const items=[...$('pauseMenu').querySelectorAll('button,input')].filter(x=>!x.closest('[hidden]'));let i=items.indexOf(document.activeElement);e.preventDefault();if(items.length)items[i<0?(e.shiftKey?items.length-1:0):(i+(e.shiftKey?-1:1)+items.length)%items.length].focus()}else if(!['Enter',' '].includes(e.key))e.preventDefault();e.stopImmediatePropagation()}},true);

// Touch gestures use the existing discrete camera controls, not a second movement engine.
let swipe=null,suppressTapUntil=0;
canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.isPrimary||paused||paperOpen||scene||!['explore','station','deciding','after'].includes(phase))return;swipe={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointerup',e=>{if(swipe?.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){suppressTapUntil=performance.now()+400;key(dx>0?'a':'d')}else if(Math.hypot(dx,dy)>20)suppressTapUntil=performance.now()+400});
for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{swipe=null});
document.addEventListener('visibilitychange',()=>{swipe=null;slowFrames=fastFrames=0;if(document.hidden&&canPause()&&!paperOpen&&!paperClosing)openPause()});
document.addEventListener('pointerdown',()=>{if(ac&&!paused&&!muted&&!document.hidden&&ac.state!=='running')ac.resume().catch(()=>{})},{capture:true});
touchDevice.addEventListener?.('change',()=>{resize();render()});
