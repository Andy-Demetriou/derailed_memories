// A perspective-correct soft light mask on the ground plane. No opaque beam
// polygons, no polygon clipping seams and no screen-space rectangles.
const RANGE=46, LAMP_OFFSET=.78, GROUND_Y=.205, CAMERA_Y=1.65;
const clamp=v=>Math.max(0,Math.min(1,v));
function smooth(v){return v*v*(3-2*v);}
// Intensity is continuous at each beam edge and at the far/near endpoints.
export function groundBeamStrength(forward,lateral){
  if(forward<=0||forward>=RANGE)return 0;
  const near=smooth(Math.min(1,forward/2.4));
  const remaining=1-forward/RANGE;
  const longitudinal=near*remaining*(.65+.35*remaining);
  const spread=.63+forward*.10,inv=1/spread;
  const left=clamp(1-Math.abs(lateral-LAMP_OFFSET)*inv);
  const right=clamp(1-Math.abs(lateral+LAMP_OFFSET)*inv);
  return longitudinal*(smooth(left)+smooth(right))*.33;
}
// Project each low-resolution screen sample back onto the same horizontal
// world plane used by the rail head. Rotate that point into locomotive space.
// Sampling inverse projection avoids the hard corners of flat projected quads.
export function createGroundHeadlights(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let image=null,last='';
  function draw(g,cam,W,H,F,pose,gain=1){
    if(!Number.isFinite(gain)||gain<=.002||W<1||H<1||F<=0)return;
    const width=Math.min(320,Math.max(1,Math.ceil(W/4))),top=Math.floor(H*.46);
    const regionHeight=H-top,height=Math.min(180,Math.max(1,Math.ceil(regionHeight/4)));
    const key=[cam.x,cam.z,cam.a,W,H,F,pose.x,pose.z,pose.yaw,gain].join(':');
    if(!image||canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;image=ctx.createImageData(width,height);last='';
      for(let i=0;i<image.data.length;i+=4){image.data[i]=255;image.data[i+1]=241;image.data[i+2]=202;}
    }
    if(key!==last){
      const delta=cam.a-pose.yaw,cos=Math.cos(delta),sin=Math.sin(delta);
      const tc=Math.cos(pose.yaw),ts=Math.sin(pose.yaw);
      const dx=cam.x-pose.x,dz=cam.z-pose.z;
      const localX=dx*tc-dz*ts,localZ=dx*ts+dz*tc;
      const pixelWidth=W/width,pixelHeight=regionHeight/height;
      const a=image.data;
      for(let row=0;row<height;row++){
        const py=top+(row+.5)*pixelHeight;
        const depth=F*(CAMERA_Y-GROUND_Y)/(py-H*.46);
        const lateral0=(pixelWidth*.5-W/2)*depth/F,step=pixelWidth*depth/F;
        let lateral=localX+lateral0*cos+depth*sin;
        let forward=localZ-lateral0*sin+depth*cos;
        const dl=step*cos,df=-step*sin;
        let i=(row*width)*4+3;
        // Points on or above the horizon have no valid ground intersection.
        if(depth<=0||!Number.isFinite(depth)){for(let col=0;col<width;col++,i+=4)a[i]=0;continue;}
        for(let col=0;col<width;col++,i+=4,lateral+=dl,forward+=df){
          a[i]=Math.round(255*clamp(groundBeamStrength(forward,lateral)*gain));
        }
      }
      ctx.putImageData(image,0,0);last=key;
    }
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=1;g.imageSmoothingEnabled=true;
    g.drawImage(canvas,0,top,W,regionHeight);g.restore();
  }
  return {draw};
}
