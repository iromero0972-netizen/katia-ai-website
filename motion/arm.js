// Interactive illustration. Link frames derived from ROS-Industrial LR Mate 200iD.
// See assets/arm/LICENSE.txt. Distances in metres, Z up.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
const {PI,sin,cos,atan2,hypot,acos}=Math;
const half=PI/2;
function parts(bytes){
  const d=new DataView(bytes);
  let offset=0;
  return Array.from({length:7},()=>{
    const size=d.getUint32(offset,true),count=d.getUint32(offset+4,true);
    offset+=8;
    const pos=new Float32Array(size*3),normal=new Int16Array(size*3);
    for(let j=0;j<size;j++,offset+=18)for(let k=0;k<3;k++){
      pos[3*j+k]=d.getFloat32(offset+k*4,true);
      normal[3*j+k]=d.getInt16(offset+12+k*2,true);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,count),1));
    offset+=2*count;
    return g;
  });
}
export async function createArm(canvas){
 const context=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
 if(!context)throw Error('WebGL2');
 const [links,hdr]=await Promise.all([
  fetch('/assets/arm/axis.bin').then(r=>r.arrayBuffer()).then(parts),
  new HDRLoader().loadAsync('/assets/arm/studio.hdr')
 ]);
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.03;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,16);
 camera.up.set(0,0,1);
 hdr.mapping=T.EquirectangularReflectionMapping;
 scene.environment=hdr;
 scene.environmentRotation.set(half,0,.25);
 scene.environmentIntensity=.69;
 const key=new T.DirectionalLight(0xfff7eb,2.45);
 key.position.set(.3,-1,2);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.1,far:4});
 key.shadow.mapSize.set(1536,1536);
 key.shadow.bias=-.00015;key.shadow.normalBias=.00075;key.shadow.radius=3;
 const rim=new T.DirectionalLight(0xcce4ff,3);
 rim.position.set(0,2,1);
 scene.add(key,rim);
 const paint=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const yellow=paint(0xffb800,.25,.31),dark=paint(0x20252b,.77,.32),rubber=paint(0x0e1014,.07,.66);
 const steel=paint(0xcad0d5,.91,.25),plate=paint(0x5f6973,.8,.39),black=paint(0x313841,.65,.38);
 const light=new T.MeshBasicMaterial({color:0xffce25,toneMapped:false});
 function put(parent,obj,x=0,y=0,z=0){
   obj.position.set(x,y,z);parent.add(obj);return obj;
 }
 function mesh(parent,geo,mat,...pos){
   const m=put(parent,new T.Mesh(geo,mat),...pos);
   m.castShadow=m.receiveShadow=true;return m;
 }
 const block=(parent,mat,x,y,z,w,h,d,r=.002)=>mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
 function disk(parent,mat,x,y,z,r,h,axis='z',sides=48){
   const m=mesh(parent,new T.CylinderGeometry(r,r,h,sides),mat,x,y,z);
   if(axis==='z')m.rotation.x=half;
   if(axis==='x')m.rotation.z=half;
   return m;
 }
 // Machined tooling table, recessed channels and two indexed nests.
 const bed=put(scene,new T.Group(),.226,0,-.04);
 block(bed,dark,0,0,-.045,.95,.87,.085,.019);
 block(bed,plate,0,0,.006,.946,.866,.015,.007);
 for(let i=-5;i<=5;i++)block(bed,black,0,i*.078,.021,.942,.077,.015,.002);
 block(bed,light,0,-.435,-.033,.82,.001,.003);
 for(const s of [-1,1]){
   block(bed,dark,.474,0,-.046,.009,.79,.068);
   block(bed,light,.479,.265*s,-.026,.001,.195,.002);
 }
 block(scene,steel,0,0,-.005,.252,.246,.013,.004);
 for(const s of [-1,1])for(const k of [-1,1]){
   disk(scene,dark,s*.108,k*.105,.005,.009,.008,'z',6);
   disk(scene,steel,s*.108,k*.105,.009,.004,.001,'z',6);
 }
 const px=.464,py=.216,seat=.097;
 for(const s of [-1,1]){
   const base=put(scene,new T.Group(),px,s*py,0);
   block(base,steel,0,0,-.004,.248,.203,.016);
   block(base,dark,0,0,.037,.232,.183,.072,.007);
   block(base,plate,0,0,.076,.235,.184,.009);
   block(base,rubber,0,0,.089,.177,.122,.016);
   for(let k=-3;k<=3;k++)block(base,black,k*.026,0,.037,.007,.19,.062);
   for(const k of [-1,1])block(base,yellow,k*.096,0,.089,.01,.117,.018);
   block(base,light,.117,0,.048,.001,.092,.005);
 }
 const load=put(scene,new T.Group());
 block(load,steel,0,0,.032,.156,.103,.064,.005);
 block(load,dark,0,0,.035,.158,.105,.034);
 block(load,black,0,0,.065,.15,.099,.009);
 for(let i=-4;i<=4;i++)block(load,plate,i*.015,0,.071,.008,.08,.005,.001);
 block(load,yellow,.08,0,.035,.002,.073,.023);
 for(let j=0;j<7;j++)block(load,dark,.0814,j*.007-.021,.035,.001,.003,.017);
 const frames=[[0,0,0],[0,0,.33],[.05,0,0],[0,0,.33],[0,0,.035],[.335,0,0],[.08,0,0]];
 const arm=[];
 frames.forEach((p,i)=>{
  arm[i]=put(arm[i-1]||scene,new T.Group(),...p);
  mesh(arm[i],links[i],i===6?steel:yellow);
 });
 disk(arm[0],dark,0,0,.17,.074,.005);
 disk(arm[4],dark,.089,0,0,.044,.006,'x');
 // Adapter and pneumatic parallel jaws. +X at the flange points down.
 const tool=arm[6];
 disk(tool,steel,.009,0,0,.028,.018,'x');
 disk(tool,dark,.026,0,0,.034,.017,'x');
 block(tool,black,.055,0,0,.043,.149,.065,.005);
 block(tool,steel,.078,0,0,.009,.146,.054);
 block(tool,light,.053,0,.033,.011,.078,.002);
 // Separate hardware sits on the outside faces of the drive housings.
 for(const side of [-1,1]){
  for(const [node,x,z,offset,radius] of [
   [arm[1],.05,0,.1175,.036],[arm[2],0,.33,.1135,.031],[arm[4],.335,0,.05,.024]
  ]){
   const hub=put(node,new T.Group(),x,side*offset,z);
   disk(hub,rubber,0,0,0,radius,.004,'y');
   disk(hub,plate,0,side*.002,0,radius*.93,.004,'y');
   disk(hub,black,0,side*.004,0,radius*.62,.003,'y');
   disk(hub,steel,0,side*.006,0,radius*.34,.0015,'y');
   for(let i=0;i<6;i++){
    const a=PI*i/3;
    disk(hub,steel,cos(a)*radius*.788,side*.005,sin(a)*radius*.788,radius*.085,.003,'y',6);
   }
  }
  block(arm[4],dark,.176,.051*side,0,.126,.003,.029,.001);
  block(arm[4],steel,.176,.053*side,0,.118,.001,.022,.0004);
  for(let k=0;k<13;k++)block(arm[4],dark,.126+k*.004,side*.054,0,.001+(k%3)*.0005,.0008,.015,.0002);
  block(arm[4],black,.202,side*.054,.003,.046,.001,.006);
  block(arm[4],black,.197,side*.054,-.005,.036,.001,.003);
  for(let k=0;k<4;k++)disk(arm[4],steel,.257+.011*k,.046*side,0,.003,.011,'y',6);
  for(let i=0;i<4;i++)disk(tool,steel,.051,side*(.049+i*.006),.033,.002,.003,'z',6);
  for(const k of [-1,1]){
   disk(tool,steel,.053,side*.055,k*.034,.004,.006,'z',6);
   disk(tool,rubber,.053,side*.055,k*.037,.0017,.001,'z',6);
  }
 }
 const jaws=[-1,1].map(s=>{
  const jaw=put(tool,new T.Group());
  block(jaw,dark,.094,s*.001,0,.025,.023,.051);
  block(jaw,steel,.126,s*.006,0,.067,.012,.041);
  block(jaw,rubber,.141,-s*.002,0,.037,.004,.036);
  for(const k of [-1,1])disk(jaw,black,.105,s*.013,k*.011,.004,.004,'y',6);
  return jaw;
 });
 // Inverse kinematics in the shoulder plane. The final axis keeps the part parallel to the nests.
 const ease=x=>x*x*x*(10+x*(6*x-15));
 const wrist=new T.Vector3();
 function pose(seconds){
  const t=seconds%10,dir=t<5?1:-1,u=t%5;
  const move=(a,b)=>ease(T.MathUtils.clamp((u-a)/(b-a),0,1));
  const crossing=move(1.28,3.71),grip=move(.73,1.07)-move(3.92,4.26);
  const lift=.173*(1-move(0,.72)+move(1.08,1.97)-move(3.02,3.91)+move(4.27,5));
  const x=px+.052*sin(crossing*PI),y=dir*py*(2*crossing-1);
  const z=seat+.074+.108+.08+lift;
  const r=hypot(x,y)-.05,h=z-.33,l=.33,b=hypot(.335,.035);
  const elbow=acos(T.MathUtils.clamp((r*r+h*h-l*l-b*b)/(2*l*b),-1,1));
  const angle=atan2(r,h)-atan2(b*sin(elbow),l+b*cos(elbow));
  const forearm=angle+elbow-atan2(.335,.035);
  const yaw=atan2(y,x);
  arm[1].rotation.z=yaw;
  arm[2].rotation.y=angle;
  arm[3].rotation.y=forearm-angle;
  arm[5].rotation.y=half-forearm;
  arm[6].rotation.x=yaw;
  jaws[0].position.y=-(.077-.0205*grip);
  jaws[1].position.y=-jaws[0].position.y;
  load.position.set(x,y,seat+(u>=1.07&&u<=3.92?lift:0));
  wrist.set(x,y,z-.167);
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let active=false,paused=reduced.matches,raf=0,last=0,time=2.45,az=-1.12,el=.32,dist=2.03;
 let wantedAz=az,wantedEl=el,wantedDist=dist,view=0,drag=null,automatic=true;
 const target=new T.Vector3(.236,0,.33);
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request();
 }
 function render(now){
   raf=0;if(!active)return;
   const dt=last?Math.min(.08,(now-last)/1000):.016;last=now;
   if(!paused&&!drag)time+=dt;
   pose(time);
   const k=reduced.matches||drag?1:1-Math.exp(-dt*8);
   az+=(wantedAz-az)*k;el+=(wantedEl-el)*k;dist+=(wantedDist-dist)*k;
   const center=view===1?wrist:new T.Vector3(.236,0,view===2?.14:.285);
   target.lerp(center,k);
   const d=dist*Math.max(1,1.05/camera.aspect);
   camera.position.set(cos(az)*cos(el)*d,sin(az)*cos(el)*d,sin(el)*d).add(target);
   camera.lookAt(target);renderer.render(scene,camera);
   if(!paused&&!drag||Math.abs(az-wantedAz)+Math.abs(el-wantedEl)+Math.abs(dist-wantedDist)+target.distanceTo(center)>.0001)request();
 }
 function request(){if(active&&!raf)raf=requestAnimationFrame(render)}
 const obs=new ResizeObserver(resize);obs.observe(canvas);
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  automatic=false;
  drag={x:e.clientX,y:e.clientY,az,el,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  wantedAz=drag.az-(e.clientX-drag.x)*.009;
  wantedEl=T.MathUtils.clamp(drag.el+(e.clientY-drag.y)*.006,.08,1.51);request();
 });
 canvas.addEventListener('lostpointercapture',()=>{drag=null;request()});
 canvas.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  automatic=false;
  e.preventDefault();
  wantedAz+=(e.key==='ArrowLeft'?.28:e.key==='ArrowRight'?-.28:0);
  wantedEl=T.MathUtils.clamp(wantedEl+(e.key==='ArrowUp'?.16:e.key==='ArrowDown'?-.16:0),.08,1.51);request();
 });
 return {
  active(value){if(value===active)return;active=value;last=0;if(active)resize()},
  pause(value){paused=value;request()},
  travel(p){
    if(!automatic||paused||reduced.matches)return;
    // The camera follows a shallow arc. Time still drives the pick-and-place cycle.
    wantedAz=-1.67+1.10*ease(p);
    wantedEl=.30+.30*(2*p-1)**2;
    wantedDist=2.03+.22*(2*p-1)**2;
    request();
  },
  camera(n){automatic=false;view=n;[wantedAz,wantedEl,wantedDist]=[[-1.12,.32,2.03],[-.42,.22,.84],[-1.57,1.49,2.14]][n];request()}
 };
}
