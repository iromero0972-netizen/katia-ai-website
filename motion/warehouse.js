// Full-scale warehouse in metres, Y up. +Z follows the aisle.
// Adapted tevy meshes and Poly Haven materials, see industrial/credits.txt.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const root='/assets/lift/',pi=Math.PI,half=pi/2;
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const std=(color,metalness=.2,roughness=.46)=>new T.MeshStandardMaterial({color,metalness,roughness});
const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
function at(parent,obj,x=0,y=0,z=0){
 parent.add(obj);obj.position.set(x,y,z);return obj;
}
function mesh(parent,geom,mat,...xyz){
 const o=at(parent,new T.Mesh(geom,mat),...xyz);
 o.castShadow=o.receiveShadow=!!mat.isMeshStandardMaterial;
 return o;
}
function box(parent,mat,x,y,z,w,h,d,r=0){
 return mesh(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat,x,y,z);
}
function cyl(parent,mat,x,y,z,r,h){
 return mesh(parent,new T.CylinderGeometry(r,r,h,40),mat,x,y,z);
}
function tag(draw,w=1024,h=256){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');draw(c);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshStandardMaterial({map,roughness:.54,metalness:.08});
}
function decal(parent,mat,x,y,z,w,h,angle){
 const o=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
 o.rotation.y=angle;o.castShadow=false;return o;
}
function contactTexture(){
 const size=128,bytes=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const d=Math.hypot(x/64-1,y/64-1);
  bytes[(y*size+x)*4+3]=Math.round(255*(1-ease(.35,1,d)));
 }
 const map=new T.DataTexture(bytes,size,size);map.needsUpdate=true;map.magFilter=T.LinearFilter;
 return map;
}
function batch(group){
 // Collapse fixed details sharing a finish; moving assemblies stay separate.
 const groups=new Map();
 for(const m of group.children){
  if(!m.isMesh||Array.isArray(m.material)||m.material.transparent)continue;
  if(!groups.has(m.material))groups.set(m.material,[]);
  groups.get(m.material).push(m);
 }
 for(const [mat,items] of groups){
  if(items.length<2)continue;
  const geos=items.map(o=>{
    o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    group.remove(o);return g.applyMatrix4(o.matrix);
  });
  const merged=mesh(group,mergeGeometries(geos),mat);
  merged.castShadow=items[0].castShadow;merged.receiveShadow=items[0].receiveShadow;
  geos.forEach(g=>g.dispose());
 }
}
export async function warehouse(canvas){
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
 if(!context)throw Error('WebGL2 unavailable');
 const loader=new GLTFLoader(),textures=new T.TextureLoader();
 const files=['unit','steel-pallet-rack','wrapped-pallet-load','wooden-pallet','cardboard-boxes'];
 const [vehicle,rack,pack,pallet,cartons,env,diffuse,normal,rough]=await Promise.all([
  ...files.map(n=>loader.loadAsync(root+n+'.glb').then(g=>g.scene)),
  new HDRLoader().loadAsync(root+'warehouse.hdr'),
  ...['floor','normal','rough'].map(n=>textures.loadAsync(root+n+'.jpg'))
 ]);
 const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,16/9,.05,76);
 scene.background=new T.Color(0xcfd9df);
 scene.fog=new T.FogExp2(0x99a8b1,.028);
 env.mapping=T.EquirectangularReflectionMapping;
 scene.environment=env;scene.environmentIntensity=.65;scene.environmentRotation.y=1.22;
 const sun=new T.DirectionalLight(0xfff1d7,3.25);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:1,far:36});
 sun.shadow.bias=-.00022;sun.shadow.normalBias=.007;
 scene.add(sun,sun.target);
 const fill=new T.DirectionalLight(0xc9e2ff,1.24);
 fill.position.set(-6,5,-1);scene.add(fill);
 scene.add(new T.HemisphereLight(0xe6f1ff,0x7d7368,.62));
 const yellow=std(0xffb810,.22,.29),charcoal=std(0x21272b,.65,.32),rubber=std(0x111416,.03,.7);
 const silver=std(0x9da5ab,.84,.29),steel=std(0x586770,.57,.44),paint=std(0xe4ad26,.02,.72);
 const windowMat=lit(0xe9f6ff),led=lit(0xbbfaff),orange=lit(0xffab1f),red=std(0xad160a);
 const glass=std(0x14222c,.59,.09);
 const shadeMap=contactTexture();
 function shadow(parent,x,z,w,d,opacity){
  const shade=new T.MeshBasicMaterial({map:shadeMap,transparent:true,opacity,depthWrite:false});
  const m=mesh(parent,new T.PlaneGeometry(w,d),shade,x,.006,z);m.rotation.x=-half;return m;
 }
 for(const t of [diffuse,rough,normal]){
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,10);t.anisotropy=8;
 }
 diffuse.colorSpace=T.SRGBColorSpace;
 const floor=new T.MeshStandardMaterial({map:diffuse,normalMap:normal,normalScale:new T.Vector2(.17,.17),
  color:0xb2b8be,roughnessMap:rough,roughness:.66,metalness:.12});
 const ground=mesh(scene,new T.PlaneGeometry(36,60),floor);ground.rotation.x=-half;ground.castShadow=false;
 const shell=at(scene,new T.Group());
 const wall=std(0x8e999f,.28,.68),roof=std(0x65737c,.36,.7),joints=std(0x444d52,.12,.77);
 box(shell,roof,0,8.4,0,29,.12,51);
 const sign=tag(c=>{
  c.fillStyle='#181e23';c.fillRect(0,0,1024,256);c.fillStyle='#ffca18';c.fillRect(0,0,26,256);
  c.fillStyle='#f7f7f7';c.font='600 136px Helvetica, Arial';c.fillText('KATIA',64,177);
  c.fillStyle='#ffca18';c.fillText('.AI',461,177);
  c.font='600 77px Helvetica, Arial';c.fillStyle='#cdd3d6';c.fillText('AGV  01',680,154);
 });
 const sticker=tag(c=>{
  c.fillStyle='#e9e8df';c.fillRect(0,0,512,320);c.fillStyle='#141719';c.fillRect(15,16,482,53);
  c.fillStyle='#fff';c.font='bold 36px Helvetica';c.fillText('HOUSTON   •   TX',31,56);
  c.fillStyle='#111';c.font='bold 55px Helvetica';c.fillText('A–04     0728',22,131);
  for(let x=27;x<485;x+=7)c.fillRect(x,156,1+(x*x%6),90);
  c.font='26px monospace';c.fillText('KT–00689–114 / 08',38,293);
 },512,320);
 const hazard=tag(c=>{
  c.fillStyle='#ffbc0d';c.fillRect(0,0,1024,192);c.fillStyle='#191c1f';
  for(let x=-200;x<1100;x+=145){c.beginPath();c.moveTo(x,0);c.lineTo(x+74,0);c.lineTo(x+196,192);c.lineTo(x+122,192);c.fill()}
 },1024,192);
 const bayLabels=Array.from({length:6},(_,i)=>tag(c=>{
  c.fillStyle='#17242e';c.fillRect(0,0,512,256);c.fillStyle='#fffffa';c.font='bold 162px Helvetica';c.fillText('A0'+(i+1),70,180);
  c.fillStyle='#f9bd12';c.fillRect(0,220,512,36);
 },512,256));
 for(const s of [-1,1]){
  box(shell,wall,0,4.1,s*22,28,8.2,.18);
  box(shell,wall,s*12,4,0,.2,8.2,46);
  for(let j=-38;j<=38;j++)box(shell,wall,.29*j,3.1,s*21.877,.025,6.2,.054);
  for(const side of [-1,1]){
   for(let j=0;j<4;j++){
    box(shell,steel,side*(2.7+j*2.28),3.22,s*21.81,.13,6.44,.20);
   }
   box(shell,roof,side*5.95,.47,s*21.74,6.91,.94,.15);
   box(shell,charcoal,side*3.91,1.29,s*21.58,1.35,2.58,.17);
   box(shell,steel,side*3.91,1.26,s*21.456,1.20,2.43,.10);
   box(shell,glass,side*3.91,1.81,s*21.38,.77,.68,.09);
   decal(shell,bayLabels[side===1?3:2],side*3.91,3.38,s*21.54,1.28,.64,s===1?pi:0);
  }
  box(shell,steel,0,2.04,s*21.83,4.6,4.1,.23);
  box(shell,roof,0,4.32,s*21.65,5.1,.38,.61);
  for(let i=-3;i<=3;i++){
   box(shell,glass,i*.54,1.72,s*21.59,.45,.29,.15);
   box(shell,windowMat,i*.54,1.72,s*21.50,.39,.235,.045);
  }
  for(let n=0;n<=24;n++)box(shell,roof,0,.12+n*.16,s*21.69,4.46,.143,.08);
  for(let x=-9;x<=9;x+=3){
   box(shell,windowMat,x,6.98,s*21.84,2.8,1.44,.05);
   box(shell,steel,x,6.98,s*21.77,.05,1.48,.05);
  }
  for(const i of [-1,1]){
   box(shell,steel,i*2.39,2.1,s*21.64,.22,4.2,.42);
   box(shell,paint,i*2.39,.64,s*21.39,.24,1.28,.13);
  }
  box(shell,paint,s*1.54,.0015,0,.082,.002,40);
  box(shell,joints,s*3.75,.0006,0,.009,.001,43);
  box(shell,paint,s*4.28,.0015,0,.11,.002,42);
  for(let z=-20;z<=20;z+=2)box(shell,paint,s*1.74,.0015,z,.061,.002,.64);
  for(let z=-19;z<=20;z+=3){
   box(shell,steel,s*4.47,3.83,z,.15,7.66,.15);
   box(shell,paint,s*4.47,.45,z,.23,.9,.23);
   box(shell,windowMat,s*2.6,7.22,z,1.6,.055,.25);
   box(shell,charcoal,s*2.6,7.29,z,1.65,.08,.28);
  }
  for(let z=-19;z<=20;z+=6){
   box(shell,windowMat,s*7.8,6.93,z,0.14,1.8,5.75);
   box(shell,steel,s*7.7,7.03,z,.15,.06,5.75);
   box(shell,steel,s*7.7,7.03,z,.15,1.9,.075);
  }
  for(let j=0;j<14;j++)box(shell,roof,s*(.32+j*.65),8.13,0,.065,.35,44);
  for(const z of [-3.48,7.62]){
   box(shell,paint,s*.6,.003,z,.052,.002,1.52);
   box(shell,paint,s*.445,.003,z+.76,.36,.002,.05);
   box(shell,paint,s*.445,.003,z-.76,.36,.002,.05);
  }
 }

 for(let z=-21;z<=21;z+=3){
  box(shell,steel,0,7.72,z,23,.41,.13);
  box(shell,steel,0,7.54,z,23,.06,.32);
  box(shell,joints,0,.0005,z,21,.001,.013);
 }
 for(const x of [-1,1]){
  const pipe=cyl(shell,red,.7*x,7.33,0,.054,43);pipe.rotation.x=half;
 }
 // Instance repeated rack spans and varied loads, retaining their PBR textures.
 function copies(source,transforms){
  source.updateMatrixWorld(true);
  source.traverse(o=>{
   if(!o.isMesh||o.material.name==='stretch_film')return;

   const material=o.material.clone();
   if(source===pack)material.color.multiplyScalar(6.2);
   const group=new T.InstancedMesh(o.geometry,material,transforms.length);
   group.castShadow=false;group.receiveShadow=false;
   transforms.forEach(([x,y,z,angle,sy,c],i)=>{
    const m=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(1,sy,1)).setPosition(x,y,z);
    group.setMatrixAt(i,m.multiply(o.matrixWorld));
    if(c)group.setColorAt(i,new T.Color(c));
   });
   scene.add(group);
  });
 }
 const racks=[],loads=[],empty=[],parcels=[];
 let seed=73;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(const s of [-1,1])for(let n=-2;n<=2;n++){
  const z=n*8.55;
  racks.push([s*5.39,0,z,-s*half,1]);
  shadow(scene,s*5.38,z,3.4,13,.55);
  for(let j=0;j<9;j++){
   const slot=z+(j-4)*.933;
   for(let k=0;k<4;k++){
    const y=k===0?0:.015+k*1.45;
    if(rand()<.12)continue;
    const tone=rand(),size=.63+rand()*.39;
    if(tone<.12&&Math.abs(z)<10&&k<3){
     empty.push([s*5.39,y,slot,half,1]);parcels.push([s*5.38,y+.146,slot,half,1]);
    }else{
     loads.push([s*5.39,y,slot,-s*half,size,tone<.27?0x7d8896:tone<.45?0x434d58:tone<.7?0xffd19c:0xfff5e5]);
     if(rand()>.4)decal(shell,sticker,s*4.75,y+.64*size,slot,.21,.134,-s*half);
    }
   }
  }
  for(let j=-1;j<=1;j++)decal(shell,bayLabels[(n*3+9+j)%6],s*4.56,3.98,z+2.8*j,.82,.41,-s*half);
 }
 copies(rack,racks);copies(pack,loads);copies(pallet,empty);copies(cartons,parcels);
 batch(shell);shell.children.forEach(o=>{o.castShadow=false;o.receiveShadow=false});
 // Refit the counterbalance chassis with a sealed electric cabinet and a scanning head.
 scene.add(vehicle);
 vehicle.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const body=at(vehicle,new T.Group());
 box(body,charcoal,0,1.012,-.29,1.169,.30,2.34,.075);
 box(body,yellow,0,1.245,-.26,1.143,.408,2.17,.098);
 box(body,charcoal,0,1.468,-.26,1.13,.123,2.12,.053);
 box(body,yellow,0,1.555,-.27,1.08,.099,2.045,.046);
 box(body,charcoal,0,1.617,-.15,.72,.052,.89,.021);
 box(body,rubber,0,.775,.366,1.11,.525,.69,.063);

 for(const s of [-1,1]){
  decal(body,sign,s*.575,1.26,-.294,.877,.219,s*half);
  decal(body,hazard,s*.588,.977,-1.02,.52,.09,s*half);
  for(let j=0;j<8;j++)box(body,rubber,s*.574,1.276,.267+j*.048,.008,.146,.019,.003);
  for(const z of [-1.13,.55]){
   box(body,charcoal,s*.565,1.464,z,.042,.097,.258,.013);
   box(body,led,s*.589,1.464,z,.008,.036,.217,.004);
   for(let j=0;j<2;j++)box(body,silver,s*.579,1.238,z+j*.06,.014,.023,.024,.004);
  }
  box(body,rubber,s*.576,.625,.306,.02,.335,.47,.026);
  for(let j=0;j<6;j++)box(body,steel,s*.59,.515+j*.046,.296,.012,.012,.35);
  cyl(body,charcoal,s*.394,1.659,-1.06,.067,.13);
  cyl(body,orange,s*.394,1.768,-1.06,.061,.09);
  cyl(body,charcoal,s*.394,1.826,-1.06,.063,.023);
  box(body,charcoal,s*.51,1.569,.76,.18,.17,.25,.032);
  box(body,led,s*.51,1.574,.887,.142,.054,.012,.005);
  box(body,rubber,s*.44,1.263,-1.32,.194,.105,.09,.021);
  box(body,red,s*.44,1.263,-1.369,.169,.043,.012);
 }
 box(body,rubber,0,1.24,-1.38,.63,.22,.06,.026);
 decal(body,sign,0,1.24,-1.414,.56,.14,pi);
 cyl(body,charcoal,0,1.721,-.34,.119,.162);
 cyl(body,silver,0,1.94,-.34,.069,.36);
 cyl(body,charcoal,0,2.159,-.34,.163,.123);
 cyl(body,led,0,2.224,-.34,.143,.013);
 cyl(body,glass,0,2.29,-.34,.146,.115);
 cyl(body,yellow,0,2.37,-.34,.153,.054);
 cyl(body,charcoal,0,2.407,-.34,.121,.023);
 const hood=at(vehicle,new T.Group()),head=at(vehicle,new T.Group());
 for(const part of [...body.children]){
   if(part.position.y>1.61&&Math.abs(part.position.x)<.19&&part.position.z<-.28)head.add(part);
   else if(part.position.y>1.095)hood.add(part);
 }
 batch(body);batch(hood);batch(head);
 const scanner=at(vehicle,new T.Group(),0,2.29,-.34);
 box(scanner,led,0,0,.146,.038,.042,.007);
 shadow(vehicle,0,-.25,2.26,4.8,.82);
 shadow(vehicle,0,-.19,4.3,5.8,.24);
 const tires=['FL','FR','RL','RR'].map(key=>vehicle.getObjectByName('wheel_'+key));
 const contacts=tires.map(w=>shadow(vehicle,w.position.x,w.position.z,.56,.95,.92));
 const carriage=vehicle.getObjectByName('carriage');
 for(const side of ['L','R'])vehicle.getObjectByName('fork_'+side).position.x=side==='L'?.205:-.205;
 const load=at(scene,new T.Group());
 pallet.rotation.y=half;load.add(pallet);
 const cartonMat=std(0xb8956e,.0,.77),seal=std(0x956e47,.1,.49);
 const grain=diffuse.clone();grain.repeat.set(.4,.4);
 cartonMat.map=grain;cartonMat.color.set(0xf8bf82);
 for(let k=0;k<3;k++)for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
  const x=.197*i,z=.296*j,y=.296+k*.305;
  box(load,cartonMat,x,y,z,.389,.30,.587,.006);
  box(load,seal,x,y,z,.063,.302,.591,.001);
  if(k===1||k===2)decal(load,sticker,x+i*.195,y,z,.196,.123,i*half);
  if(k===1)decal(load,sticker,x+.082,y,z+j*.297,.134,.083,j>0?0:pi);
 }
 for(const s of [-1,1])box(load,rubber,s*.254,.602,0,.016,.926,1.187,.002);
 batch(load);
 const finishes=new Map();
 load.traverse(part=>{
  if(!part.isMesh)return;
  const m=part.material;
  if(!finishes.has(m))finishes.set(m,m.clone());
  part.material=finishes.get(m);
 });
 const loadShadow=shadow(scene,0,0,1.68,2.09,.8);
 // Presentation stage: separate the scanner, control housing, drive axles and mast,
 // then seat the components before the vehicle moves. The dock stays in world space.
 const dock=at(scene,new T.Group(),0,0,-7.56);
 const edge=lit(0x64fffb),nav=lit(0x164044);
 const slab=std(0x18252b,.62,.27);
 box(dock,slab,0,-.029,.36,3.86,.064,5.36,.025);
 for(const side of [-1,1]){
  box(dock,edge,1.92*side,.006,.36,.022,.008,5.30);
  box(dock,edge,0,.006,.36+side*2.65,3.84,.008,.022);
  for(let k=-12;k<=12;k++){
   box(dock,nav,1.81*side,.006,.36+k*.2,k%4===0?.19:.087,.008,.009);
  }
 }
 const beam=at(dock,new T.Group(),0,.07,.20);
 const rings=[];
 for(const [r,t,opacity] of [[2.02,.009,1],[2.05,.003,.9],[2.13,.002,.8],[2.02,.038,.17],[2.02,.105,.05]]){
  const mat=new T.MeshBasicMaterial({color:0x57fff3,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const ring=mesh(beam,new T.TorusGeometry(r,t,8,144),mat);
  ring.rotation.x=half;ring.scale.y=1.25;rings.push([mat,opacity]);
 }
 const glow=new T.PointLight(0x50ffff,6,4);beam.add(glow);
 const halo=new T.PointLight(0x75f9fa,8,3.5);halo.position.set(1.6,0,.55);beam.add(halo);
 const guideMat=new T.LineDashedMaterial({color:0x77f9fa,dashSize:.058,gapSize:.032,transparent:true,opacity:.82});
 const guides=at(vehicle,new T.Group());
 function guide(x,y,z,X,Y,Z){
  const g=new T.BufferGeometry().setFromPoints([new T.Vector3(x,y,z),new T.Vector3(X,Y,Z)]);
  const l=new T.Line(g,guideMat);l.computeLineDistances();guides.add(l);
 }
 guide(0,1.38,-.34,0,3.69,-.34);
 for(const s of [-1,1]){
  guide(s*.4,1.04,-.91,s*.4,1.89,-.91);
  guide(s*.4,1.04,.51,s*.4,1.89,.51);
  guide(s*.43,.82,.86,s*.43,.82,2.07);
 }
 const axle=at(vehicle,new T.Group());
 for(const [y,z] of [[.335,.72],[.27,-.86]]){
  guide(-1.42,y,z,1.42,y,z);
  cyl(axle,steel,0,y,z,.082,1.86).rotation.z=half;
  for(const s of [-1,1]){
   cyl(axle,silver,s*.82,y,z,.164,.086).rotation.z=half;
   cyl(axle,charcoal,s*.909,y,z,.12,.066).rotation.z=half;
   for(let a=0;a<6;a++)cyl(axle,silver,s*.955,y+.085*Math.cos(a*pi/3),z+.085*Math.sin(a*pi/3),.018,.041).rotation.z=half;
  }
 }
 batch(axle);batch(dock);
 // The two forks slide apart on their own guides.
 const forks=['L','R'].map(side=>vehicle.getObjectByName('fork_'+side));
 const mast=vehicle.getObjectByName('mast'),ax=tires.map(o=>o.position.x);
 // A shallow service tray lives under the cover. Keep all its details rigid
 // as one group when it is lifted clear of the chassis.
 const tray=at(vehicle,new T.Group());
 const alloy=std(0x9baab4,.66,.32),copper=std(0xe37d28,.32,.35);
 box(tray,alloy,0,1.164,-.26,1.06,.036,1.94,.013);
 for(let i=0;i<7;i++){
  const z=-1.024+i*.254;
  box(tray,steel,0,1.24,z,.93,.134,.239,.018);
  box(tray,charcoal,0,1.312,z,.88,.016,.209,.006);
  for(let j=0;j<5;j++)box(tray,alloy,.467,1.24,z+.04*(j-2),.013,.092,.012);
  for(const side of [-1,1]){
   cyl(tray,rubber,side*.329,1.337,z,.038,.039);
   cyl(tray,alloy,side*.329,1.363,z,.024,.022);
   if(i<6)box(tray,copper,side*.329,1.349,z+.127,.055,.012,.255,.004);
  }
 }
 for(const side of [-1,1]){
  box(tray,alloy,side*.498,1.215,-.26,.024,.077,1.89,.005);
  for(const z of [-1.12,.63])cyl(tray,steel,side*.497,1.263,z,.018,.022);
 }
 batch(tray);
 const keyLight=new T.DirectionalLight(0xfff5e1,0);
 keyLight.position.set(6,4,5);scene.add(keyLight);
 const floorColor=floor.color.clone(),sky=scene.background.clone();
 const labelPoint=new T.Vector3();
 function separate(t){
  // Stagger independent rigid assemblies and reverse their paths on return.
  const split=clamp((t-.006)/.146)*(1-ease(.168,.306,t));
  const optics=ease(0,.65,split),cover=ease(.12,.77,split);
  const drive=ease(.23,.91,split),liftFrame=ease(.36,1,split);
  const studio=1-ease(.243,.35,t);
  const scan=ease(.166,.221,t)*(1-ease(.305,.352,t));
  const depth=1-.78*studio;
  scene.fog.density=.028+.053*studio;
  scene.fog.color.copy(sky).multiplyScalar(.012+.72*(1-studio));
  floor.color.copy(floorColor).multiplyScalar(depth);
  ground.position.y=-.068*studio;
  dock.visible=studio>0;
  dock.position.y=-.088*(1-studio);
  beam.visible=scan>0;
  beam.position.y=.09+2.56*ease(.178,.345,t);
  glow.intensity=scan*9;halo.intensity=scan*6;
  for(const [mat,alpha] of rings)mat.opacity=alpha*scan;
  const rig=1+.5*studio;
  sun.intensity=3.25*depth;fill.intensity=1.24*rig;
  keyLight.intensity=1.65*studio;
  scene.environmentIntensity=.63+.1*studio;
  tray.visible=cover>.04;
  tray.position.y=.17*ease(.32,.96,split);
  guides.visible=split>.04;guideMat.opacity=split*.77;
  axle.visible=drive>.01;axle.scale.x=.4+drive*.6;
  hood.position.y=.72*cover;
  head.position.y=1.28*optics;
  scanner.position.y=2.29+head.position.y;
  mast.position.z=1+1.015*liftFrame;
  forks.forEach((fork,i)=>fork.position.x=(i?-1:1)*(.205+.16*ease(.6,1,split)));
  tires.forEach((wheel,i)=>{
   wheel.position.x=ax[i]+Math.sign(ax[i])*.83*drive;
   contacts[i].position.x=wheel.position.x;
  });
  return {split,studio};
 }
 let w=0,h=0,uhd=true,latest=0;
 function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const ratio=width/height;
  const wide=ratio>=1;
  const max=uhd?3840:1920;
  // Full UHD back buffer. The viewport takes a centered crop, without stretching.
  const W=wide?max:max*9/16,H=wide?max*9/16:max;
  if(w!==W||h!==H){w=W;h=H;renderer.setSize(w,h,false)}
  camera.aspect=W/H;
  const vfov=wide?(ratio<1.5?55:46):68;
  const crop=Math.max(1,ratio/camera.aspect);
  camera.fov=2*Math.atan(Math.tan(vfov*pi/360)*crop)*180/pi;
  camera.updateProjectionMatrix();
 }
 function draw(t){
  latest=t;
  const p=clamp((t-.35)/.65);
  const {split,studio}=separate(t);
  const approach=ease(.01,.215,p),travel=ease(.30,.785,p),withdraw=ease(.873,.999,p);
  const z=-7.56+2.16*approach+11.1*travel-1.84*withdraw;
  const lift=.225*(ease(.215,.30,p)-ease(.785,.87,p));
  vehicle.position.z=z;
  carriage.position.y=.056+lift;
  tires.forEach((t,i)=>t.rotation.x=z/(i<2?.335:.27));
  load.position.set(0,lift,-3.48+11.1*travel);
  const reveal=ease(.25,.345,t);
  load.visible=loadShadow.visible=reveal>0;
  for(const mat of finishes.values()){
   mat.opacity=reveal;
   if(mat.transparent!==(reveal<1)){mat.transparent=reveal<1;mat.needsUpdate=true}
  }
  loadShadow.position.z=load.position.z;loadShadow.material.opacity=reveal*(.88-lift*1.35);
  sun.position.set(-5,9,z+4);sun.target.position.set(0,.3,z);
  scanner.rotation.y=p*94;
  const turn=ease(0,1,p);
  const narrow=clamp((1.7-canvas.clientWidth/canvas.clientHeight)/.85);
  const x=3.34+1.04*Math.sin(p*pi)-.53*narrow;
  const dz=5.08-7.44*turn+1.15*ease(.64,.98,p)+narrow*(2.36+6.3*turn);
  const startX=4.16-.97*narrow;
  const startZ=3.68+1.94*narrow+split*1.68+1.1*narrow*split-1.24*ease(.01,.235,t);
  const transition=ease(.211,.35,t),blend=(a,b)=>a+(b-a)*transition;
  camera.position.set(blend(startX,x),blend(1.41+split*1.11,.98+1.25*ease(0,.48,p)+.82*ease(.56,.94,p)),z+blend(startZ,dz));
  camera.lookAt(0,blend(1.06+.62*split+.19*narrow,.93),z+blend(.36+.58*split,.46+.57*(1-approach+withdraw)));
  camera.zoom=1-.225*split*(1-narrow);
  camera.setViewOffset(w,h,-w*.14*studio*(1-narrow),h*.021*studio,w,h);
  renderer.render(scene,camera);
  labelPoint.set(0,2.37+head.position.y,z-.34).project(camera);
  return {split,studio,p,point:[labelPoint.x,labelPoint.y],distance:2.16*approach+11.1*travel+1.84*withdraw,lift};
 }
 return {draw,resize,quality(enabled){uhd=enabled;resize();draw(latest)}};
}
