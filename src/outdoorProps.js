import { chapters } from './story.js';
// Shared anchors keep Canvas hit targets, 3D props and the turnout in agreement.
export const SWITCH_PIVOT=.22, SWITCH_LENGTH=.8, SWITCH_THROW=.325;
export function switchPose(v){
  v=Math.max(0,Math.min(1,v));
  const angle=(v-.5)*2*Math.asin(SWITCH_THROW/SWITCH_LENGTH);
  return {angle,x:Math.sin(angle)*SWITCH_LENGTH,y:SWITCH_PIVOT+Math.cos(angle)*SWITCH_LENGTH,rodTravel:v*.085};
}
export const BENCH_SEAT=.52;
export const SECRET_MODELS=['pocket_watch','wooden_carving','unsent_letter','matchbox'];
export const DOCUMENTS=[
  {kind:'ticket',w:.32,d:.17,title:'RETURN SERVICE',sub:'23:17'},
  {kind:'photo',w:.30,d:.23,title:'',sub:''},
  {kind:'report',w:.34,d:.24,title:'SIGNAL OFFICE',sub:'STATEMENT'},
  {kind:'report',w:.34,d:.23,title:'LAST SERVICE',sub:'RETURN TICKET'}
];
function random(seed){return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
// Raster texture is created once per document. Text in the inspection modal
// remains HTML and accessible, not baked into the prop.
export function createDocument(T,index){
  const spec=DOCUMENTS[index],c=document.createElement('canvas');c.width=384;c.height=256;
  const g=c.getContext('2d'),r=random(891+index);
  const bg=g.createLinearGradient(0,0,384,256);bg.addColorStop(0,'#cdbd9c');bg.addColorStop(.46,'#e2d5b8');bg.addColorStop(1,'#bca785');
  g.fillStyle=bg;g.fillRect(0,0,384,256);
  for(let i=0;i<2500;i++){g.fillStyle=i%2?'rgba(82,65,42,.09)':'rgba(255,244,212,.12)';g.fillRect(r()*384,r()*256,1+r()*3,1);}
  g.strokeStyle='#8c7c60';g.lineWidth=2;g.strokeRect(9,9,366,238);
  if(spec.kind==='photo'){
    const b=g.createRadialGradient(210,90,5,192,125,200);b.addColorStop(0,'#aea48c');b.addColorStop(1,'#494a41');g.fillStyle=b;g.fillRect(18,18,348,199);
    g.fillStyle='#787866';g.fillRect(60,28,108,88);g.fillStyle='#989580';g.fillRect(66,33,43,74);g.fillRect(116,33,45,74);
    const wood=g.createLinearGradient(0,114,0,210);wood.addColorStop(0,'#92826a');wood.addColorStop(1,'#504638');g.fillStyle=wood;g.beginPath();g.moveTo(86,114);g.lineTo(325,114);g.lineTo(357,210);g.lineTo(27,210);g.closePath();g.fill();
    g.strokeStyle='#a49a7733';for(let i=0;i<14;i++){g.beginPath();g.moveTo(86+i*17,115);g.lineTo(27+i*24,210);g.stroke()}
    for(const x of [135,249]){
      g.fillStyle='#554b3d75';g.beginPath();g.ellipse(x+5,163,33,9,0,0,Math.PI*2);g.fill();
      const cup=g.createLinearGradient(x-14,0,x+16,0);cup.addColorStop(0,'#b3ad97');cup.addColorStop(.65,'#d1c3a6');cup.addColorStop(1,'#89816b');
      g.strokeStyle='#b7ad91';g.lineWidth=5;g.beginPath();g.arc(x+13,144,10,-Math.PI*.5,Math.PI*.5);g.stroke();
      g.fillStyle=cup;g.beginPath();g.moveTo(x-16,133);g.lineTo(x+16,133);g.lineTo(x+12,157);g.quadraticCurveTo(x,164,x-12,157);g.closePath();g.fill();
      g.fillStyle='#d4c4a5';g.beginPath();g.ellipse(x,133,16,5,0,0,Math.PI*2);g.fill();g.fillStyle='#6a5741';g.beginPath();g.ellipse(x,133,12,3,0,0,Math.PI*2);g.fill();
    }
    const fade=g.createRadialGradient(192,120,45,192,120,195);fade.addColorStop(0,'#2c2a2200');fade.addColorStop(1,'#2c2a2288');g.fillStyle=fade;g.fillRect(18,18,348,199);
  }else{
    g.fillStyle='#58503e';g.textAlign='center';g.font='bold 26px Georgia';g.fillText(spec.title,192,49);
    g.font='20px monospace';g.fillText(spec.sub,192,78);g.textAlign='left';g.fillStyle='#807358';g.fillRect(28,91,328,2);
    g.font='17px monospace';g.fillStyle='#554e3d';
    if(spec.kind==='ticket'){
      g.fillText('Destination: —',35,128);g.strokeStyle='#8c7455';g.setLineDash([7,5]);g.beginPath();g.moveTo(25,180);g.lineTo(359,180);g.stroke();g.setLineDash([]);
      g.font='italic 18px Georgia';g.fillText('One way',35,210);
    }else{
      const lines=index===2?['23:17 · Collision reported.','Signal operator absent.','Witness statement attached.']:['No further services.','No road access.','Return ticket enclosed.'];
      lines.forEach((line,i)=>g.fillText(line,29,128+i*33));
    }
  }
  // Soft fold and curled corner highlights stay subtle at world scale.
  const fold=g.createLinearGradient(182,0,201,0);fold.addColorStop(0,'#51452e00');fold.addColorStop(.48,'#51452e20');fold.addColorStop(.55,'#f6e5c83b');fold.addColorStop(1,'#f6e5c800');g.fillStyle=fold;g.fillRect(182,0,19,256);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  const geometry=new T.PlaneGeometry(spec.w,spec.d,14,10);geometry.rotateX(-Math.PI/2);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/spec.w*2,z=p.getZ(i)/spec.d*2;
    const curl=.014*Math.pow(Math.max(0,x),5)*Math.pow(Math.max(0,-z),4);
    p.setY(i,.003+.004*Math.abs(x)+.003*Math.abs(z)+curl);
  }
  p.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map:tx,color:0xffffff,roughness:.97,side:T.DoubleSide}));
  mesh.name='BenchDocument'+index;return mesh;
}
export function createNoticeFace(T,chapter=0){
  const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d');
  g.fillStyle='#c4c1ae';g.fillRect(0,0,512,192);
  // The 3D camera is horizontally reflected (see railway3d setup), so pre-mirror the artwork to read correctly on screen.
  g.translate(c.width,0);g.scale(-1,1);
  g.fillStyle='#43473e';g.textAlign='center';g.font='bold 30px Georgia';g.fillText('SIGNAL NOTICE',256,45);
  g.fillRect(30,60,452,2);
  g.font='19px Georgia';g.textAlign='left';const words=chapters[chapter].clue.split(' ');let line='',y=91;for(const word of words){const next=line?line+' '+word:word;if(g.measureText(next).width>440){g.fillText(line,36,y);y+=23;line=word;}else line=next;}if(line)g.fillText(line,36,y);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(1.01,.37),new T.MeshStandardMaterial({map:tex,roughness:.95,side:T.DoubleSide}));
}
