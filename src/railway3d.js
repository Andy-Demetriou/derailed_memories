import {createSeatItem,seatSpots} from './keepsakes.js';
import * as T from 'three';
import { switchPose, BENCH_SEAT, SECRET_MODELS, createDocument, createNoticeFace } from './outdoorProps.js';
import {coachPanels} from "./coaches.js";
import {COACH_COUNT, locomotivePoint } from './locomotive.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// A transparent, depth-tested 3D foreground pass composited into the original
// illustrated world. The Canvas game remains authoritative for interaction.
export function createRailway3D(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.18,160);
  scene.add(new T.HemisphereLight('#cbd1c5','#494336',1.65));
  const sun=new T.DirectionalLight('#e2d9c4',1.15);sun.position.set(-5,8,-3);scene.add(sun);
  const loader=new GLTFLoader(),models=new Map(),track=new T.Group(),props=new T.Group();scene.add(track,props);
  let lost=false,ready=false,turnout=null;renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  const names=['railway_track_module','railway_turnout','railway_telegraph_pole','railway_notice_board','railway_locomotive','station_bench','railway_switch_stand'];
  const seatItems=new Map();
  const requested=new Set(),documents=new Map(),notices=new Map();
  function requestModel(name){
    if(requested.has(name))return;requested.add(name);
    loader.loadAsync(import.meta.env.BASE_URL+'assets/'+name+'.glb').then(({scene:root})=>{
      root.updateMatrixWorld(true);if(new T.Box3().setFromObject(root).isEmpty())throw Error('Empty railway model');
      root.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))m.side=T.DoubleSide});
      if(name===names[6]&&!root.getObjectByName('SwitchArm'))throw Error('Missing switch pivot');
      models.set(name,root);
      if(name===names[0]||name===names[1])prepareTrack();
      if(name===names[4])prepareLocomotive(root);
    }).catch(e=>console.warn('Railway asset fallback:',name,e));
  }
  for(const name of names)requestModel(name);
  function prepareTrack(){
    if(ready||!models.has(names[0])||!models.has(names[1]))return;
    const root=models.get(names[0]);
    const branch=z=>Math.min(.025*z*z,.65*z);
    // Use the exact same exported rail, timber and fastener primitives on both routes.
    // Main line starts immediately after the 4 m turnout; the branch follows the game path.
    root.traverse(o=>{if(!o.isMesh)return;
      const count=60, forwardCount=55, batch=new T.InstancedMesh(o.geometry,o.material,count+forwardCount);
      for(let i=0;i<count;i++)batch.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,-(i+1)*2.6).multiply(o.matrixWorld));
      for(let i=0;i<forwardCount;i++)batch.setMatrixAt(count+i,new T.Matrix4().makeTranslation(0,0,4+i*2.6).multiply(o.matrixWorld));
      batch.computeBoundingSphere();track.add(batch);
      const source=o.geometry.clone().applyMatrix4(o.matrixWorld);source.computeBoundingBox();
      const rail=source.boundingBox.max.z-source.boundingBox.min.z>2.59 && source.boundingBox.min.y>.10;
      const pieces=[];
      for(let i=0;i<forwardCount;i++){
        // The narrow throat already has shared sleepers. Avoid coincident branch timbers.
        if(!rail&&i<2)continue;
        const g=source.clone(),pos=g.getAttribute('position'),normal=g.getAttribute('normal');
        for(let k=0;k<pos.count;k++){
          const z=4+i*2.6+pos.getZ(k),x=pos.getX(k);pos.setXYZ(k,x+branch(z),pos.getY(k),z);
          if(normal){const nx=normal.getX(k),ny=normal.getY(k),nz=normal.getZ(k)-nx*(z<26?.05*z:.65),l=Math.hypot(nx,ny,nz)||1;normal.setXYZ(k,nx/l,ny/l,nz/l);}
        }
        pieces.push(g);
      }
      const merged=mergeGeometries(pieces,false);if(merged){merged.computeBoundingSphere();track.add(new T.Mesh(merged,o.material));}
      for(const g of pieces)g.dispose();source.dispose();
    });
    turnout=models.get(names[1]);track.add(turnout);ready=true;
  }
  // Match the original Canvas projection exactly (including horizontal reflection
  // and the slightly raised horizon). Crop props to their screen bounds.
  function setup(cam,W,H,F,x=0,y=0,w=W,h=H){
    camera.position.set(cam.x,1.65,cam.z);camera.lookAt(cam.x+Math.sin(cam.a),1.65,cam.z+Math.cos(cam.a));
    camera.aspect=W/H;camera.fov=T.MathUtils.radToDeg(2*Math.atan(H/(2*F)));camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[0]*=-1;camera.projectionMatrix.elements[9]=-.08;
    const crop=new T.Matrix4().set(W/w,0,0,(W-2*x-w)/w,0,H/h,0,(h+2*y-H)/h,0,0,1,0,0,0,0,1);
    camera.projectionMatrix.premultiply(crop);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);
    if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
  }
  const trackCache=document.createElement('canvas');let lastTrack='';
  const propCache=new Map();let lastView='';
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    lastTrack='';trainKey='';propCache.clear();lost=false;
  });
  function drawTrack(ctx,cam,W,H,F,lever,fogColor){
    if(!ready||lost)return false;
    const key=[cam.x,cam.z,cam.a,W,H,F,lever].map(v=>v.toFixed(5)).join(':')+fogColor;
    if(key!==lastTrack){
      track.visible=true;props.visible=false;
      for(const name of ['PointBladeLeft','PointBladeRight','PointTieRod']){const o=turnout.getObjectByName(name);if(o)o.position.x=switchPose(lever).rodTravel;}
      setup(cam,W,H,F);scene.fog=new T.Fog(fogColor,70,120);renderer.render(scene,camera);scene.fog=null;
      if(trackCache.width!==W||trackCache.height!==H){trackCache.width=W;trackCache.height=H;}
      const c=trackCache.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(renderer.domElement,0,0);lastTrack=key;
    }
    ctx.drawImage(trackCache,0,0);return true;
  }
  function drawProp(ctx,o,cam,W,H,F,project,options={}){
    if(lost)return false;
    const chapter=options.chapter??0;
    const name={suitcase:'suitcase',pole:names[2],sign:names[3],memory:names[5],lever:names[6],secret:SECRET_MODELS[chapter]}[o.type];
    if(!name)return false;
    if(o.type==='secret'&&options.hidden)return true;
    requestModel(name);
    const root=models.get(name);if(!root)return false;
    const view=[cam.x,cam.z,cam.a,W,H,F].map(v=>v.toFixed(5)).join(':');if(view!==lastView){propCache.clear();lastView=view;}
    const key=o.type+':'+o.x+':'+o.z,state=[name,chapter,options.items?.join(","),options.hidden?1:0,o.type==='lever'?Math.round((options.lever??0)*1000):0].join(':');
    let cached=propCache.get(key);
    if(!cached||cached.state!==state){
      track.visible=false;props.visible=true;props.clear();props.add(root);
      root.position.set(o.x,0,o.z);root.rotation.set(0,0,0);root.scale.setScalar(1);
      if(o.type==='sign'){
        root.rotation.y=Math.PI;
        if(!notices.has(chapter))notices.set(chapter,createNoticeFace(T,chapter));
        const noticeFace=notices.get(chapter);
        noticeFace.position.set(o.x,1.54,o.z-.106);noticeFace.rotation.y=Math.PI;
        props.add(noticeFace);
      }else if(o.type==='memory'){
        root.rotation.y=Math.PI;root.position.y=.475+.018;
        for(const [i,kind] of (options.items||[]).entries()){
          if(!seatItems.has(kind))seatItems.set(kind,createSeatItem(T,kind));
          const item=seatItems.get(kind),spot=seatSpots[i];
          item.position.set(o.x+spot.x,.521,o.z+spot.z);
          props.add(item);
        }
        if(!options.hidden){
          if(!documents.has(chapter))documents.set(chapter,createDocument(T,chapter));
          const note=documents.get(chapter);
          note.position.set(o.x+.035,BENCH_SEAT+.018,o.z-.095);note.rotation.y=Math.PI-.13;
          props.add(note);
        }
      }else if(o.type==='lever'){
        root.position.y=.018;
        root.getObjectByName('SwitchArm').rotation.z=-switchPose(options.lever??0).angle;
      }else if(o.type==='suitcase'){
        // The reward mesh is centred for inspection. Rest the case between the rails on the sleepers.
        root.rotation.y=Math.PI+.2;
        const bounds=new T.Box3().setFromObject(root);
        const scale=o.h/(bounds.max.y-bounds.min.y);
        root.scale.setScalar(scale);
        root.position.y=(o.base??.10)-bounds.min.y*scale;
      }else if(o.type==='secret'){
        // Fit the actual recovered object to the existing pedestal. Its
        // largest dimension is 23 cm, and the face lies upwards.
        root.rotation.x=-Math.PI/2;root.rotation.y=.18;
        root.position.set(0,0,0);root.updateMatrixWorld(true);
        const b=new T.Box3().setFromObject(root),s=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
        const scale=.23/Math.max(s.x,s.y,s.z,.001);root.scale.setScalar(scale);
        root.position.set(o.x-center.x*scale,o.h+.006-b.min.y*scale,o.z-center.z*scale);
      }
      props.updateMatrixWorld(true);
      const b=new T.Box3().setFromObject(props),points=[];let clipped=0;
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        const p=project(x,y,z);if(p)points.push(p);else clipped++;
      }
      if(!points.length)return true;
      const x=clipped?0:Math.max(0,Math.floor(Math.min(...points.map(p=>p[0]))-3)),y=clipped?0:Math.max(0,Math.floor(Math.min(...points.map(p=>p[1]))-3));
      const w=clipped?W:Math.min(W,Math.ceil(Math.max(...points.map(p=>p[0]))+3))-x,h=clipped?H:Math.min(H,Math.ceil(Math.max(...points.map(p=>p[1]))+3))-y;
      if(w<=0||h<=0)return true;
      setup(cam,W,H,F,x,y,w,h);renderer.render(scene,camera);const c=cached?.c??document.createElement('canvas');
      if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
      const g=c.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(renderer.domElement,0,0);
      cached={c,x,y,state};propCache.set(key,cached);
    }
    ctx.drawImage(cached.c,cached.x,cached.y);return true;
  }
  // Batch each coach into one static mesh. Only its track pose changes.
  const enamel=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  function buildCoach(index,open=false){
    const positions=[],colors=[];
    for(const {points,color} of coachPanels(index,open)){
      const tint=new T.Color(color);
      for(let i=2;i<points.length;i++)for(const v of [points[0],points[i-1],points[i]]){
        positions.push(...v);colors.push(tint.r,tint.g,tint.b);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return new T.Mesh(geometry,enamel);
  }
  const coaches=Array.from({length:COACH_COUNT},(_,i)=>buildCoach(i));
  const openCoach=buildCoach(0,true);
  let locomotive=null, trainKey='';
  const trainCache=document.createElement('canvas');
  const wheelAxis=new T.Vector3(1,0,0),spin=new T.Quaternion();
  let trainRect=null;
  function prepareLocomotive(root){
    const body=root.getObjectByName('LocomotiveBody');
    const bogies=[0,1].map(i=>root.getObjectByName('Bogie'+i));
    const axles=[0,1].flatMap(i=>[0,1].map(j=>root.getObjectByName('Axle'+i+'_'+j)));
    if(!body||bogies.some(x=>!x)||axles.some(x=>!x))return;
    locomotive={root,body,bogies,axles:axles.map(o=>({o,base:o.quaternion.clone()}))};
  }
  function drawLocomotive(ctx,z,route,cam,W,H,F,project,cars,p,boarding){
    if(!locomotive||lost)return false;
    const key=[z,Number(!!route),boarding,cam.x,cam.z,cam.a,W,H,F].join(':');
    if(key!==trainKey){
      // Conservative world bounds, including wheel flanges and buffers. Near
      // plane intersections use the whole viewport, avoiding clipping pops.
      const points=[];let clipped=0;
      for(const pose of [p,...cars].filter(Boolean))for(const x of [-1.5,1.5])for(const y of [0,3.5])for(const zz of [-11.8,.55]){
        const q=project(...locomotivePoint(pose,x,y,zz));
        if(q)points.push(q);else clipped++;
      }
      trainRect=null;
      if(points.length){
        const x=clipped?0:Math.max(0,Math.floor(Math.min(...points.map(q=>q[0]))-5));
        const y=clipped?0:Math.max(0,Math.floor(Math.min(...points.map(q=>q[1]))-5));
        const w=clipped?W:Math.min(W,Math.ceil(Math.max(...points.map(q=>q[0]))+5))-x;
        const h=clipped?H:Math.min(H,Math.ceil(Math.max(...points.map(q=>q[1]))+5))-y;
        if(w>0&&h>0){
          track.visible=false;props.visible=true;props.clear();
          if(p){
            const {root,body,bogies,axles}=locomotive;
            body.position.set(p.x,0,p.z);body.rotation.y=p.yaw;body.scale.z=p.stretch;
            bogies.forEach((o,i)=>{const b=p.bogies[i];o.position.set(b.x,0,b.z);o.rotation.y=b.yaw;});
            spin.setFromAxisAngle(wheelAxis,p.wheelAngle);
            for(const {o,base} of axles)o.quaternion.copy(spin).multiply(base);
            props.add(root);
          }
          coaches.forEach((mesh,i)=>{
            const car=cars[i];if(!car)return;
            if(i===0&&boarding)mesh=openCoach;
            mesh.position.set(car.x,0,car.z);mesh.rotation.y=car.yaw;
            mesh.scale.z=car.stretch;props.add(mesh);
          });
          setup(cam,W,H,F,x,y,w,h);renderer.render(scene,camera);
          if(trainCache.width!==w||trainCache.height!==h){trainCache.width=w;trainCache.height=h;}
          const c=trainCache.getContext('2d');c.clearRect(0,0,w,h);c.drawImage(renderer.domElement,0,0);
          trainRect={x,y};
        }
      }
      trainKey=key;
    }
    if(trainRect)ctx.drawImage(trainCache,trainRect.x,trainRect.y);
    return true;
  }
  return {get ready(){return ready&&!lost},drawTrack,drawProp,drawLocomotive,get locomotiveReady(){return !!locomotive&&!lost}};
}
