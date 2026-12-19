import {relicSurfaces,fadeRelic,lampPair,relicVisibility,relicHeight} from './carriageAtmosphere.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { relicGeometry } from './relics.js';

// Experimental GPU scene; original canvas remains available as fallback.
export function createCarriage3D(canvas, ids, hasMemory, forest) {
  const renderer = new T.WebGLRenderer({antialias:true, powerPreference:'default'});
  const scene = new T.Scene(); scene.background = new T.Color('#171c19'); scene.fog = new T.FogExp2('#171c19', .06);
  const camera = new T.PerspectiveCamera(65,1,.15,40);
  renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping;
  const el=renderer.domElement; el.className='carriageCanvas'; el.style.pointerEvents='none'; el.setAttribute('aria-hidden','true');
  const mats=new Map(), geometries=new Set(), artifacts=[], seatSlots=[], placeholders=[], imported=[];
  let disposed=false;
  const assetFiles={wake:'alarm_clock.glb',secret0:'pocket_watch.glb',hesitate:'hourglass.glb',choice3:'suitcase.glb',alternative:'railway_switch.glb',documents:'notebook.glb',stay:'station_bench.glb',secret3:'matchbox.glb',secret2:'unsent_letter.glb',board:'railway_ticket.glb',repeat:'overlapping_tickets.glb',all:'broken_mirror.glb',secret1:'wooden_carving.glb',choice0:'railway_tokens.glb',choice1:'family_photograph.glb',choice2:'witness_statements.glb',final:'last_memory.glb'};
  const loader=new GLTFLoader(), loadedRelics=new Map(), pendingRelics=new Map();
  const pmrem=new T.PMREMGenerator(renderer), room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();scene.environment=environment.texture;scene.environmentIntensity=.42;
  function loadRelic(a){
    if(!assetFiles[a.id]||pendingRelics.has(a.id)||disposed)return;
    a.mesh.visible=false;
    const showFallback=()=>{if(!disposed){a.mesh.visible=true;a.ready=true;a.surfaces=relicSurfaces([a.mesh.material]);}};
    const task=loader.loadAsync(import.meta.env.BASE_URL+'assets/'+assetFiles[a.id]).then(({scene:root})=>{
      if(disposed){releaseAsset(root);return;}
      const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
      if(bounds.isEmpty()||!Number.isFinite(size.length())||Math.max(size.x,size.y,size.z)<=0){releaseAsset(root);showFallback();return;}
      const fit=Math.min(.52/size.x,.46/size.y,.40/Math.max(size.z,.001)), model=new T.Group();model.scale.setScalar(fit);root.position.sub(center);model.add(root);
      // The aisle camera uses a reflected projection to retain the original controls.
      // Reflect the model locally as well so printed text remains readable.
      const mount=new T.Group();mount.rotation.y=-a.s*Math.PI/2;mount.scale.x=-1;mount.add(model);
      if(a.id==='alternative')model.rotation.x=.20;
      if(a.id==='station_bench'||a.id==='stay')model.rotation.y=Math.PI;
      const materials=[];root.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){m.side=T.DoubleSide;materials.push(m);}});a.surfaces=relicSurfaces(materials);a.pivot.add(mount);a.mesh.visible=false;a.display=mount;a.ready=true;loadedRelics.set(a.id,{root,model});
    }).catch(error=>{showFallback();console.warn('Relic asset unavailable: '+a.id,error);});pendingRelics.set(a.id,task);
  }
  function photograph(id,canvas){
    const entry=loadedRelics.get(id);if(!entry||disposed||lost)return false;
    const photoScene=new T.Scene();photoScene.background=new T.Color('#25251e');photoScene.environment=environment.texture;photoScene.environmentIntensity=.8;
    const model=entry.model.clone(true);photoScene.add(model);photoScene.add(new T.HemisphereLight('#eee5cf','#5d4735',2));
    const key=new T.DirectionalLight('#ffe4b6',2);key.position.set(-2,3,4);photoScene.add(key);
    const aspect=canvas.width/canvas.height;
    const flat=['wake','secret0','board','repeat','all','secret1','secret2','choice0','choice1','choice2','final','documents'].includes(id);
    const cam=new T.OrthographicCamera(-1,1,1,-1,.01,10);
    cam.position.set(flat?0:.65,flat?0:.48,2);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);
    model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model);
    const viewBounds=new T.Box3();for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])viewBounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse));
    const extent=viewBounds.getSize(new T.Vector3()), center=viewBounds.getCenter(new T.Vector3());
    const span=Math.max(extent.y,extent.x/aspect)*1.25;cam.left=center.x-span*aspect/2;cam.right=center.x+span*aspect/2;cam.top=center.y+span/2;cam.bottom=center.y-span/2;cam.updateProjectionMatrix();
    const oldSize=renderer.getSize(new T.Vector2()),oldRatio=renderer.getPixelRatio();
    try{renderer.setPixelRatio(1);renderer.setSize(canvas.width,canvas.height,false);renderer.render(photoScene,cam);const ctx=canvas.getContext('2d');ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(el,0,0,canvas.width,canvas.height);
      const w=canvas.width,h=canvas.height;
      const vignette=ctx.createRadialGradient(w*.49,h*.45,h*.25,w*.5,h*.5,w*.58);
      vignette.addColorStop(0,'rgba(34,26,16,0)');
      vignette.addColorStop(.65,'rgba(24,18,10,.09)');
      vignette.addColorStop(1,'rgba(12,10,6,.58)');
      ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
      ctx.restore();return true;}
    catch(error){console.warn('Relic photograph unavailable',error);return false;}
    finally{renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);renderer.render(scene,camera);}
  }
  async function photographWhenReady(id,canvas){const a=artifacts.find(a=>a.id===id);if(!a||disposed||lost)return false;loadRelic(a);await pendingRelics.get(id);if(disposed||lost||!canvas.isConnected||canvas.closest("[hidden]"))return false;return photograph(id,canvas);}
  const staticBoxes=[], unitBox=new T.BoxGeometry(1,1,1);geometries.add(unitBox);
  const cabinTextures=new Set();
  const woodland=new T.CanvasTexture(forest);woodland.colorSpace=T.SRGBColorSpace;woodland.wrapS=T.RepeatWrapping;woodland.minFilter=T.LinearFilter;woodland.magFilter=T.LinearFilter;woodland.generateMipmaps=false;
  const windowMaterial=new T.MeshBasicMaterial({map:woodland,side:T.DoubleSide,toneMapped:false,fog:true});mats.set('woodland',windowMaterial);
  // A single shared glass map: soft edge condensation and diffuse warm reflection, no hard lines.
  const glass=document.createElement('canvas');glass.width=glass.height=256;const gc=glass.getContext('2d');
  const edge=gc.createRadialGradient(128,128,66,128,128,181);edge.addColorStop(0,'rgba(164,173,164,0)');edge.addColorStop(1,'rgba(164,173,164,.18)');gc.fillStyle=edge;gc.fillRect(0,0,256,256);
  const reflection=gc.createRadialGradient(72,32,0,72,32,115);reflection.addColorStop(0,'rgba(213,199,172,.15)');reflection.addColorStop(1,'rgba(213,199,172,0)');gc.fillStyle=reflection;gc.fillRect(0,0,256,256);
  const glassMap=new T.CanvasTexture(glass);glassMap.colorSpace=T.SRGBColorSpace;cabinTextures.add(glassMap);
  const glassMaterial=new T.MeshBasicMaterial({map:glassMap,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false,toneMapped:false});mats.set('windowGlass',glassMaterial);
  const lampMaterial=new T.MeshStandardMaterial({color:'#d4c494',emissive:'#cda96b',emissiveIntensity:.62,roughness:.55});mats.set('#d4c494',lampMaterial);
  function windowPane(s,a,i){
    const x=s*1.69,z0=a+.18,z1=a+2.32,y0=1.16,y1=2.15;
    const build=(offset,material,uv)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([x+offset,y0,z0,x+offset,y0,z1,x+offset,y1,z1,x+offset,y1,z0],3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();geometries.add(g);scene.add(new T.Mesh(g,material));};
    // Continuous panorama coordinates across adjacent bays; glass uses its own local UVs.
    const u=(i*640+(s>0?900:0))/2048,v=u+640*(2.14/2.5)/2048;
    build(0,windowMaterial,[u,0,v,0,v,1,u,1]);build(-s*.012,glassMaterial,[0,0,1,0,1,1,0,1]);
  }
  function releaseAsset(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material)){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}}});for(const t of ts)t.dispose();for(const m of ms)m.dispose();for(const g of gs)g.dispose();}
  // Small, deterministic, shared material textures. Neutral maps tint the original palette.
  function texture(kind){
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d'),im=ctx.createImageData(256,256);let seed=418;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const tau=Math.PI*2;
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const u=x/256,v=y/256;
      const warp=.055*Math.sin(tau*(v+u))+.022*Math.sin(tau*(v*3-u));
      const grain=Math.sin(tau*(u*24+warp*8))*.035+Math.sin(tau*(u*9+warp))*.043;
      const fine=(random()-.5)*.055;
      const weave=(Math.sin(tau*u*64)+Math.sin(tau*v*64))*.035;
      const value=kind==='wood'? .87+grain+fine:kind==='cloth'? .84+weave+fine:.92+fine;
      const i=(y*256+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=Math.round(255*Math.max(0,Math.min(1,value)));im.data[i+3]=255;
    }
    ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());cabinTextures.add(tex);return tex;
  }
  const timberMap=texture('wood'),clothMap=texture('cloth'),paintMap=texture('paint');
  const brassColors=new Set(['#88734f','#887656','#8c7956','#796548','#aa9265']);
  const clothColors=new Set(['#34372e','#626557','#555c4e']);
  const paintColors=new Set(['#625d4e','#606e62']);
  function mat(color){
    if(!mats.has(color)){
      const brass=brassColors.has(color),cloth=clothColors.has(color),paint=paintColors.has(color);
      mats.set(color,new T.MeshStandardMaterial({color,map:brass?null:cloth?clothMap:paint?paintMap:timberMap,
        roughness:brass?.46:cloth?.94:paint?.82:.64,metalness:brass?.65:0,side:T.DoubleSide}));
    }return mats.get(color);
  }
  function box(x,y,z,w,h,d,color){const m=new T.Mesh(unitBox,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);staticBoxes.push(m);return m;}
  scene.add(new T.HemisphereLight('#cfd7cf','#45392c',.86));
  const light=new T.DirectionalLight('#d8ddd4',.52);light.position.set(0,3,4);scene.add(light);
  const cabinLight=new T.PointLight('#ffd8a0',4.8,5.6,2);scene.add(cabinLight);
  const fillLight=new T.PointLight('#a9b4ac',1.25,4.4,2);scene.add(fillLight);
  const nextLamp=new T.PointLight('#ffd8a0',4.8,5.6,2);scene.add(nextLamp);
  const ambientGlow=new T.PointLight('#a58b5c',.45,12,2);ambientGlow.position.set(0,1.6,11.2);scene.add(ambientGlow);
  const architecture=Object.fromEntries(["ceiling_lamp", "luggage_rack", "carriage_end_door", "railway_window_frame"].map(name=>[name,{slots:[],fallback:[],root:null}]));
  function slot(name,x,y,z,angle=0){architecture[name].slots.push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),new T.Vector3(1,1,1)));}
  function fallback(name,...meshes){architecture[name].fallback.push(...meshes);}
  // A single shared falloff for warm opal glass and the pool on the runner.
  const soft=document.createElement('canvas');soft.width=soft.height=128;
  const sc=soft.getContext('2d'),lightFalloff=sc.createRadialGradient(64,64,0,64,64,64);
  for(const [r,alpha] of [[0,1],[.24,.72],[.56,.23],[1,0]])lightFalloff.addColorStop(r,'rgba(255,255,255,'+alpha+')');
  sc.fillStyle=lightFalloff;sc.fillRect(0,0,128,128);
  const feather=new T.CanvasTexture(soft);cabinTextures.add(feather);
  const glowMat=new T.SpriteMaterial({side:T.DoubleSide,map:feather,color:'#ffda95',opacity:.18,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false});
  mats.set('opalGlow',glowMat);
  const poolMat=new T.MeshBasicMaterial({map:feather,color:'#e9bd7d',opacity:.13,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,fog:false});
  mats.set('runnerLight',poolMat);
  const floorPatch=new T.PlaneGeometry(1.45,2.48);geometries.add(floorPatch);
  const pools=new T.InstancedMesh(floorPatch,poolMat,9);scene.add(pools);imported.push(pools);
  const halos=[];
  for(let i=0;i<9;i++){
    const a=i*2.5;
    const halo=new T.Sprite(glowMat);halo.position.set(0,2.49,a+1.25);halo.scale.set(.98,.78,1);
    scene.add(halo);halos.push(halo);
    pools.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2).setPosition(0,.033,a+1.25));
    const falloff=1-.45*Math.abs(i-4)/4;
    pools.setColorAt(i,new T.Color(falloff,falloff,falloff));
    for(let j=0;j<11;j++)box(-1.5+j*.3,-.035,a+1.25,.29,.07,2.5,['#514839','#433d32','#494237'][j%3]);
    box(0,.018,a+1.25,1.04,.025,2.5,'#34372e');
    for(const x of [-.418,.418])box(x,.032,a+1.25,.006,.004,2.5,'#796548');
    for(const x of [-.46,.46])box(x,.032,a+1.25,.015,.006,2.5,'#75684e');
    // Continuous curved roof, with narrow raised ribs at each bay boundary.
    for(let j=0;j<16;j++){
      const t0=j*Math.PI/16,t1=(j+1)*Math.PI/16;
      const x0=1.65*Math.cos(t0),x1=1.65*Math.cos(t1),y0=2.36+.38*Math.sin(t0),y1=2.36+.38*Math.sin(t1);
      const length=Math.hypot(x1-x0,y1-y0), tilt=Math.atan2(y1-y0,x1-x0);
      box((x0+x1)/2,(y0+y1)/2,a+1.25,length+.018,.055,2.5,'#625d4e').rotation.z=tilt;
      box((x0+x1)/2,(y0+y1)/2-.035,a+.035,length+.018,.07,.075,'#423b30').rotation.z=tilt;
    }
    slot('ceiling_lamp',0,2.70,a+1.25);fallback('ceiling_lamp',box(0,2.65,a+1.25,.48,.08,.40,'#88734f'),box(0,2.59,a+1.25,.37,.04,.28,'#d4c494'));
    for(const x of [-.53,.53])box(x,.028,a+1.25,.025,.018,2.5,'#887656');
    for(const s of [-1,1]){
      box(s*1.65,.58,a+1.25,.09,1.16,2.5,'#493c2d');box(s*1.65,2.26,a+1.25,.09,.27,2.5,'#51493a');
      for(const zz of [.14,2.36])box(s*1.65,1.65,a+zz,.1,1.02,.09,'#706047');
      fallback('railway_window_frame',box(s*1.65,1.65,a+1.25,.1,1.02,.09,'#706047'));
      slot('railway_window_frame',s*1.65,1.66,a+1.25,-s*Math.PI/2);
      windowPane(s,a,i);
      // Layered window surrounds, timber panels and brass luggage racks.
      for(const y of [1.15,2.15])fallback('railway_window_frame',box(s*1.59,y,a+1.25,.13,.065,2.35,'#8b7555'));
      fallback('railway_window_frame',box(s*1.585,1.66,a+1.25,.10,.035,2.18,'#75684e'));
      for(const zz of [a+.21,a+2.29])fallback('railway_window_frame',box(s*1.626,1.655,zz,.045,.94,.035,'#302c25'));
      for(const yy of [1.19,2.12])fallback('railway_window_frame',box(s*1.626,yy,a+1.25,.045,.028,2.08,'#302c25'));
      fallback('railway_window_frame',box(s*1.56,1.105,a+1.25,.18,.032,2.35,'#6b533b'));
      for(let j=0;j<4;j++){
        const zz=a+.35+j*.6;
        box(s*1.595,.57,zz,.035,.82,.51,'#6b533b');
        box(s*1.573,.57,zz,.025,.70,.43,'#493c2d');
      }
      for(const y of [.13,1.03,2.29])box(s*1.56,y,a+1.25,.08,.045,2.5,'#857152');
      slot('luggage_rack',s*1.59,2.35,a+1.25,-s*Math.PI/2);
      for(let j=0;j<5;j++)fallback('luggage_rack',box(s*(1.16+j*.09),2.24,a+1.25,.025,.025,2.13,'#8c7956'));
      for(const zz of [a+.28,a+2.22])fallback('luggage_rack',box(s*1.37,2.22,zz,.46,.055,.06,'#796548'));
      fallback('luggage_rack',box(s*1.13,2.29,a+1.25,.035,.10,2.2,'#8c7956'));
      seatSlots.push(new T.Matrix4().compose(new T.Vector3(s*1.11,0,a+1.1),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI),new T.Vector3(1,1,1)));
      placeholders.push(box(s*1.11,.3,a+1.1,.94,.35,1.18,'#4a4032'),box(s*1.11,.49,a+1.1,.94,.16,1.18,'#626557'),box(s*1.11,.84,a+1.65,.94,.67,.16,'#555c4e'),box(s*.64,.69,a+1.1,.08,.08,1.05,'#8b7653'));
      const id=ids[i*2+(s===1?1:0)];if(!id||!hasMemory(id))continue;
      const positions=[],colors=[];
      for(const {p,col} of relicGeometry[id]){const color=new T.Color(col);for(let k=1;k<p.length-1;k++)for(const v of [p[0],p[k],p[k+1]]){positions.push(v[0],v[1]-.04,v[2]);colors.push(color.r,color.g,color.b);}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();geometries.add(g);
      const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,side:T.DoubleSide});mats.set('artifact:'+id,material);
      const pivot=new T.Group(), mesh=new T.Mesh(g,material);pivot.add(mesh);scene.add(pivot);pivot.position.set(s*1.06,1.48,a+1);pivot.scale.setScalar(1.38);
      if(id==='wake'||id==='secret0'){mesh.rotation.set(-Math.PI/2,0,s*Math.PI/2); // map original face normal toward aisle
        mesh.matrixAutoUpdate=false;mesh.matrix.set(0,-s,0,0,0,0,-1,0,-s,0,0,0,0,0,0,1);
      }else mesh.rotation.z=s*Math.PI*.34;
      mesh.visible=false;pivot.visible=false;
      artifacts.push({id,pivot,mesh,i,s,ready:false});
    }
  }
  for(const z of [0,22.5]){
    // Extend the wall through the arch, behind the last ceiling rib.
    box(0,1.39,z,3.3,2.78,.09,'#454136');
    const inward=z===0?1:-1,inset=inward*.15;
    // The export is open between mouldings. Keep a continuous backing
    // and a recessed pane behind the sash, clear of the walnut bevels.
    box(0,1.08,z+inward*.108,.96,2.16,.026,'#412e21');
    box(0,1.6,z+inward*.191,.659,.675,.01,'#364240');
    slot('carriage_end_door',0,0,z+inset,z===0?0:Math.PI);
    fallback('carriage_end_door',box(0,1.08,z+inset,.98,2.16,.045,'#756044'),box(0,1.06,z+inset*1.5,.83,2.12,.035,'#38372e'),box(0,1.62,z+inset*2,.58,.63,.03,'#606e62'),box(.31,.91,z+inset*2,.065,.09,.045,'#aa9265'));

  }
  // Batch repeated cabin boxes by material; keep fallback seats separate so they can be hidden.
  const fallbackSet=new Set([...placeholders,...Object.values(architecture).flatMap(a=>a.fallback)]), batches=new Map();
  for(const mesh of staticBoxes){if(fallbackSet.has(mesh))continue;mesh.updateMatrix();if(!batches.has(mesh.material))batches.set(mesh.material,[]);batches.get(mesh.material).push(mesh);}
  const cabinInstances=[];
  for(const [material,meshes] of batches){const batch=new T.InstancedMesh(unitBox,material,meshes.length);meshes.forEach((m,i)=>{batch.setMatrixAt(i,m.matrix);scene.remove(m)});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch);cabinInstances.push(batch);}

  // Load the initial visible bays before showing their detailed artefacts.
  for(const a of artifacts)if(a.i<=3)loadRelic(a);

  // Load each architectural module once and instance its material primitives across the cabin.
  for(const [name,entry] of Object.entries(architecture)){
    loader.loadAsync(import.meta.env.BASE_URL+'assets/'+name+'.glb').then(({scene:root})=>{
      if(disposed){releaseAsset(root);return;}
      const staged=[];
      try{
        root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root);
        if(bounds.isEmpty()||!bounds.min.toArray().concat(bounds.max.toArray()).every(Number.isFinite))throw Error('Invalid architecture bounds');
        root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;
          for(const m of [].concat(o.material)){
            m.side=T.DoubleSide;
            if(name==='ceiling_lamp'&&m.name.endsWith('opal glass'))m.emissiveIntensity=2.65;
          }
          const batch=new T.InstancedMesh(o.geometry,o.material,entry.slots.length);
          entry.slots.forEach((slot,i)=>batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(slot,o.matrixWorld)));
          batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();staged.push(batch);
        });
        if(!staged.length)throw Error('Empty architecture asset');
        entry.root=root;for(const batch of staged){scene.add(batch);imported.push(batch);}
        for(const mesh of entry.fallback)mesh.visible=false;
      }catch(error){for(const batch of staged)batch.dispose();releaseAsset(root);console.warn('Architecture fallback: '+name,error);}
    }).catch(error=>console.warn('Architecture fallback: '+name,error));
  }
  let assetRoot=null;
  new GLTFLoader().load(import.meta.env.BASE_URL+'assets/railway_seat.glb',({scene:root})=>{
    if(disposed){releaseAsset(root);return;}
    assetRoot=root;root.updateMatrixWorld(true);
    // Fit the imported seat to the reserved bay, without changing its proportions.
    const bounds=new T.Box3().setFromObject(root), size=bounds.getSize(new T.Vector3()), center=bounds.getCenter(new T.Vector3());
    if(bounds.isEmpty()||![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0)){releaseAsset(root);assetRoot=null;return;}
    const fit=Math.min(.94/size.x,1.17/size.y,1.18/size.z);
    const normalize=new T.Matrix4().makeScale(fit,fit,fit).multiply(new T.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
    let seatCount=0;root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;seatCount++;for(const m of [].concat(o.material)){m.side=T.DoubleSide;if(/^Walnut/i.test(m.name))m.roughness=Math.max(.58,m.roughness);if(/^Forest moquette/i.test(m.name))m.roughness=Math.max(.9,m.roughness);}const mesh=new T.InstancedMesh(o.geometry,o.material,seatSlots.length);seatSlots.forEach((slot,i)=>mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(slot,normalize).multiply(o.matrixWorld)));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);imported.push(mesh);});
    if(seatCount)for(const o of placeholders)o.visible=false;
  },undefined,error=>console.warn('Seat asset unavailable; retaining original seats',error));
  let lost=false;el.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;el.hidden=true;});
  const projected=new T.Vector3(), hitBounds=new T.Box3();let lastW=0,lastH=0,lastScale=0,lastForestTime=null;
  canvas.after(el);
  return {photograph,photographWhenReady,render({w,h,scale,z,angle,t,still,rotation,grab,dt,n,dir,target,forestTime}){
    if(lost||disposed)return null;
    if(forestTime!==lastForestTime){woodland.needsUpdate=true;lastForestTime=forestTime;}
    const [near,far]=lampPair(z);
    cabinLight.position.set(0,2.46,near.z);nextLamp.position.set(0,2.46,far.z);
    for(const halo of halos){
      const strength=T.MathUtils.smoothstep(16-Math.abs(halo.position.z-z),0,10);
      halo.visible=strength>0;halo.scale.set(.98*strength,.78*strength,1);
    }
    const height=relicHeight(angle,h<520);
    fillLight.position.set(0,1.85,z);
    if(w!==lastW||h!==lastH||scale!==lastScale){renderer.setPixelRatio(Math.max(.5,scale));renderer.setSize(w,h,false);lastW=w;lastH=h;lastScale=scale;camera.aspect=w/h;camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*Math.min(w*.85,h*.95))));camera.updateProjectionMatrix();camera.projectionMatrix.elements[0]*=-1;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();}
    camera.position.set(0,1.6,z);camera.lookAt(Math.sin(angle),1.6,z+Math.cos(angle));camera.updateMatrixWorld();
    const hit=[];
    for(const a of artifacts){const {id,pivot,mesh,i,s}=a;const distance=i*2.5+1-z;
      if(Math.abs(distance)<11.5)loadRelic(a);
      const visibility=relicVisibility(distance);
      pivot.visible=a.ready&&visibility>0;
      if(pivot.visible&&a.lastVisibility!==visibility){
        fadeRelic(a.surfaces,visibility);
        a.lastVisibility=visibility;
      }
      const r=rotation(id);if(grab?.id!==id){if(still){r.vx=r.vy=0;}else{r.yaw+=r.vx*dt;r.pitch+=r.vy*dt;const decay=Math.exp(-dt/110);r.vx*=decay;r.vy*=decay;}}r.yaw%=Math.PI*2;r.pitch%=Math.PI*2;if(!pivot.visible)continue;pivot.rotation.set(r.pitch,r.yaw,0,'XYZ');pivot.position.y=height+(still?0:Math.sin(t*.0012+i*.8+s)*.014);pivot.updateMatrixWorld(true);
      if(i===n&&Math.abs(distance)<.12&&s===(dir===1?1:-1)&&(dir===1||dir===3)&&Math.abs(target-angle)<.18){const bounds=hitBounds.setFromObject(a.display||mesh);let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const zz of [bounds.min.z,bounds.max.z]){projected.set(x,y,zz).project(camera);const px=(projected.x+1)*w/2,py=(1-projected.y)*h/2;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}hit.push({id,d:1,x0,x1,y0,y1});}
    }
    const pulse=still ? 1 : 1 + Math.sin(t*.00045+z*.22)*.009;
    cabinLight.intensity=5.4*near.gain*pulse;nextLamp.intensity=5.4*far.gain*pulse;fillLight.intensity=still?1.18:1.18+Math.cos(t*.00035+z*.16)*.018;
    renderer.render(scene,camera);return hit;
  },dispose(){if(disposed)return;disposed=true;for(const {root} of loadedRelics.values())releaseAsset(root);loadedRelics.clear();pendingRelics.clear();environment.dispose();for(const batch of cabinInstances)batch.dispose();woodland.dispose();for(const tex of cabinTextures)tex.dispose();for(const mesh of imported){scene.remove(mesh);mesh.dispose();}if(assetRoot)releaseAsset(assetRoot);for(const entry of Object.values(architecture))if(entry.root)releaseAsset(entry.root);for(const g of geometries)g.dispose();for(const m of mats.values())m.dispose();renderer.dispose();renderer.forceContextLoss();el.remove();}};
}
