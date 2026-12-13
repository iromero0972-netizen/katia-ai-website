// A single camera moves from the service robot to its processor and the warehouse model.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const PI=Math.PI, {sin,cos}=Math;
const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
export function studio(canvas) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) throw Error('WebGL2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,80);
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.035);
  scene.environment=env.texture;
  scene.environmentIntensity=1.36;
  room.dispose();pmrem.dispose();
  function add(parent,child,x=0,y=0,z=0) {
    parent.add(child);child.position.set(x,y,z);return child;
  }
  const group=(parent,...pos)=>add(parent,new T.Group(),...pos);
  const metal=(color,metalness=.65,roughness=.24)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const light=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  const shell=metal(0x292d37,.85,.21), glass=metal(0x080b12,.55,.105), rubber=metal(0x13161c,.3,.57);
  const silver=metal(0xd5dae3,.94,.19),steel=metal(0x667080,.85,.29),white=metal(0xd9dce0,.42,.29);
  const yellow=metal(0xffb900,.44,.23),gold=light(0xffcc16),led=light(0xffde54),dim=light(0x54585e);
  const geoms=new Map();
  function shape(key,create) {
    if(!geoms.has(key))geoms.set(key,create());return geoms.get(key);
  }
  function mesh(p,g,m,...pos){return add(p,new T.Mesh(g,m),...pos)}
  function box(p,m,x,y,z,w,h,d,r=0) {
    const g=shape([w,h,d,r].join('/'),()=>r?new RoundedBoxGeometry(w,h,d,r>.25?6:2,r):new T.BoxGeometry(w,h,d));
    return mesh(p,g,m,x,y,z);
  }
  function cyl(p,m,x,y,z,r,h,axis='y') {
    const c=mesh(p,shape('c'+r+'/'+h,()=>new T.CylinderGeometry(r,r,h,r<.09?16:48)),m,x,y,z);
    if(axis==='z') c.rotation.x=PI/2;
    if(axis==='x') c.rotation.z=PI/2;
    return c;
  }
  function ring(p,m,x,y,z,r,s,horizontal=false,arc=2*PI) {
    const o=mesh(p,shape('t'+[r,s,arc],()=>new T.TorusGeometry(r,s,7,96,arc)),m,x,y,z);
    if(horizontal)o.rotation.x=PI/2;
    return o;
  }
  function line(p,m,x1,y1,x2,y2,z,width=.018) {
    const b=box(p,m,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),width,width);
    b.rotation.z=Math.atan2(y2-y1,x2-x1);return b;
  }
  // Repeated bolts, rack beams and cartons share geometry and draw calls.
  function batch(p) {
    const sets=new Map();
    p.traverse(m=>{
      if(!m.isMesh)return;
      const key=m.geometry.id+':'+m.material.id;
      if(!sets.has(key))sets.set(key,[]);
      sets.get(key).push(m);
    });
    p.updateWorldMatrix(true,true);
    const local=p.matrixWorld.clone().invert();
    for(const ms of sets.values()){
      if(ms.length<2)continue;
      const inst=new T.InstancedMesh(ms[0].geometry,ms[0].material,ms.length);
      ms.forEach((m,i)=>{inst.setMatrixAt(i,m.matrixWorld.clone().premultiply(local));m.removeFromParent()});
      p.add(inst);
    }
  }
  // A softly feathered glow, blended only around actual light sources.
  const tex=document.createElement('canvas');tex.width=tex.height=128;
  const ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [i,a] of [[0,1],[.18,.52],[.54,.13],[1,0]])grad.addColorStop(i,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const halo=new T.CanvasTexture(tex);
  function shine(p,x,y,z,w,h,opacity=.32) {
    const sprite=add(p,new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffb000,opacity,depthWrite:false,blending:T.AdditiveBlending,transparent:true,toneMapped:false})),x,y,z);
    sprite.scale.set(w,h,1);return sprite;
  }
  add(scene,new T.DirectionalLight(0xfffaf1,2.1),-4,7,5);
  add(scene,new T.DirectionalLight(0xc2ddff,4),3,3,-4);
  add(scene,new T.DirectionalLight(0xffbf38,2),-4,1,-4);
  const rig=group(scene), bot=group(rig), head=group(bot,0,.32,0);
  const back=group(head), screen=group(head), chip=group(head), torso=group(bot);
  box(back,shell,0,0,0,2.39,1.72,1.45,.61);
  box(back,silver,0,0,.305,2.28,1.5,1.04,.49);
  box(back,rubber,0,0,.39,2.21,1.42,.94,.46);
  cyl(back,steel,0,1.023,-.07,.042,.39);
  cyl(back,silver,0,.888,-.07,.11,.08);
  mesh(back,new T.SphereGeometry(.112,32,24),yellow,0,1.245,-.07);
  shine(back,0,1.26,.02,.55,.55);
  box(screen,glass,0,0,.815,2.14,1.36,.32,.16);
  const eyes=[],ears=[];
  for(const s of [-1,1]){
    const eye=group(screen,s*.403,.04,1);
    box(eye,led,0,0,0,.168,.43,.084,.042);shine(eye,0,0,.05,.57,.9,.46);eyes.push(eye);
    const ear=group(head);
    cyl(ear,steel,s*1.19,-.04,-.025,.42,.123,'x');
    cyl(ear,rubber,s*1.252,-.04,-.025,.38,.15,'x');
    cyl(ear,silver,s*1.322,-.04,-.025,.29,.095,'x');
    cyl(ear,shell,s*1.376,-.04,-.025,.22,.019,'x');
    cyl(ear,gold,s*1.392,-.04,-.025,.087,.018,'x');
    ears.push(ear);
  }
  cyl(torso,steel,0,-.65,0,.41,.43);
  cyl(torso,gold,0,-.68,0,.425,.027);
  box(torso,shell,0,-1.21,0,1.89,1.04,1.21,.44);
  cyl(torso,rubber,0,-1.707,0,.52,.1);
  ring(torso,led,0,-1.16,.605,.152,.023);
  shine(torso,0,-1.16,.64,.79,.79,.25);
  // The exposed logic board and the K-shaped luminous core.
  box(chip,shell,0,0,0,1.83,1.14,.10,.045);
  box(chip,steel,0,0,.056,1.77,1.08,.024,.01);
  box(chip,rubber,0,0,.075,1.73,1.04,.024,.01);
  for(const s of [-1,1])for(let i=-4;i<=4;i++){
    const y=i*.091;
    line(chip,i%2?yellow:silver,s*.32,y*.65,s*.54,y*.65,.093,.011);
    line(chip,i%2?yellow:silver,s*.54,y*.65,s*.67,y,.093,.011);
    line(chip,i%2?yellow:silver,s*.67,y,s*.785,y,.093,.011);
    cyl(chip,led,s*.792,y,.094,.018,.015,'z');
    box(chip,yellow,s*.348,y*.63,.111,.069,.022,.04);
  }
  box(chip,gold,0,0,.118,.664,.664,.09,.04);
  box(chip,shell,0,0,.17,.61,.61,.06,.026);
  for(const [a,b,c,d] of [[-.118,-.155,-.118,.155],[-.118,-.015,.132,.16],[-.118,-.015,.132,-.16]])line(chip,led,a,b,c,d,.21,.043);
  batch(chip);shine(chip,0,0,.24,1.58,1.54,.42);
  const pulse=add(head,new T.PointLight(0xffaf08,0,2.25),0,0,1.05);
  const stage=group(rig,0,-2.03,0);
  const bands=[];
  for(let i=0;i<3;i++){
    ring(stage,dim,0,0,0,1.1+i*.35,.004,true);
    bands.push(ring(stage,i===1?gold:silver,0,.012,0,1.1+i*.35,.012,true,1.2+i*.45));
  }
  shine(stage,0,.04,0,3.25,.38,.46);
  const world=group(scene), deck=group(world),stock=group(world);
  const graphite=metal(0x232930,.55,.52),carton=metal(0x98734d,.15,.61);
  function shadow(p,x,z,w,d,strength) {
    const material=new T.MeshBasicMaterial({map:halo,color:0x000000,transparent:true,opacity:strength,depthWrite:false});
    const s=mesh(p,new T.PlaneGeometry(w,d),material,x,.035,z);
    s.rotation.x=-PI/2;
  }
  shadow(world,0,-1.51,10,3.6,.84);
  shadow(world,.69,.10,7.45,2.46,.92);
  shadow(world,-2.35,0,2.68,2.25,1);
  const tracker=group(world);
  shadow(tracker,.28,0,2.88,1.58,.96);
  shadow(tracker,-.93,0,1.73,1.5,.55);
  box(deck,shell,0,-.22,0,7.3,.42,5.55,.17);
  box(deck,gold,0,-.12,0,7.295,.029,5.535,.012);
  box(deck,graphite,0,-.012,0,7.2,.056,5.46,.026);
  for(let i=-6;i<=6;i++)box(deck,dim,i*.55,.018,0,.009,.004,5.4);
  for(let j=-4;j<=4;j++)box(deck,dim,0,.018,j*.55,7.1,.004,.009);
  // Floor lanes follow the autonomous pallet truck, with a transfer bay at left.
  for(let i=0;i<19;i++)for(const z of [.68,2.34])box(deck,gold,-3.18+i*.35,.026,z,.21,.01,.028);
  for(let i=0;i<5;i++){
    const x=-2.6+i*1.28;
    for(const s of [-1,1])box(deck,white,x,.03,1.5+s*.098,.27,.01,.045).rotation.y=s*.72;
  }
  function parcel(p,x,y,z,w,h,d,mat=carton) {
    const pack=group(p,x,y,z);
    box(pack,mat,0,h/2,0,w,h,d,.025);
    box(pack,mat===white?steel:yellow,0,h+.003,0,w*.11,.012,d);
    box(pack,mat===white?steel:yellow,0,h*.8,d*.5,w*.11,h*.4,.01);
    box(pack,white,w*.235,h*.36,d*.51,w*.26,h*.23,.01);
    return pack;
  }
  for(let i=0;i<6;i++){
    const x=-3.18+i*1.25;
    for(const z of [-2.37,-1.23]){
      box(stock,steel,x,1.4,z,.073,2.8,.08);
      box(stock,yellow,x,.245,z,.135,.49,.14,.018);
    }
    if(i===5)continue;
    for(let row=0;row<4;row++){
      const y=.09+row*.87;
      box(stock,steel,x+.625,y,-1.80,1.25,.08,1.14);
      box(stock,row===3?gold:yellow,x+.625,y,-1.225,1.25,.074,.055);
      if(row<3)for(let j=0;j<2;j++) {
        if((i*13+row*3+j)%7===0)continue;
        parcel(stock,x+.337+j*.58,y+.05,-1.78,.533,.52+((row+j)%2)*.12,.91,(i+row+j)%3===0?white:carton);
      }
    }
  }
  batch(stock);batch(deck);
  const scan=group(world);
  box(scan,led,0,1.38,-1.10,.034,2.72,.028);
  const beam=new T.MeshBasicMaterial({color:0xffcd23,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  box(scan,beam,0,1.4,-1.75,.012,2.76,1.3);
  shine(scan,0,1.4,-1.08,.6,4,.5);
  // Autonomous forklift, moving carriage, optical sensor and steerable wheels.
  const lift=group(world,0,.016,1.5),carriage=group(lift),wheels=[];
  box(lift,rubber,.36,.24,0,1.21,.28,.87,.10);
  box(lift,yellow,.39,.51,0,1.145,.56,.86,.12);
  box(lift,shell,.42,.81,0,.92,.19,.72,.065);
  for(const s of [-1,1]){
    box(lift,steel,-.22,1,s*.32,.09,1.96,.09);
    box(lift,steel,-.36,.80,s*.25,.065,1.55,.064);
    box(carriage,silver,-.86,.045,s*.24,1.04,.065,.09);
    box(carriage,yellow,-.38,.28,s*.24,.072,.51,.09);
    for(const x of [.03,.74]){
      const tire=group(lift,x,.175,s*.42);
      cyl(tire,rubber,0,0,0,.179,.12,'z');cyl(tire,silver,0,0,s*.057,.092,.03,'z');
      box(tire,shell,0,0,s*.08,.124,.024,.009);
      wheels.push(tire);
    }
  }
  box(lift,shell,-.22,1.95,0,.16,.12,.79);
  box(lift,gold,-.22,2.02,0,.12,.028,.72);
  box(lift,rubber,-.22,.99,0,.047,1.9,.06);
  cyl(lift,steel,.66,1.17,0,.039,.61);
  cyl(lift,rubber,.66,1.49,0,.112,.14);
  cyl(lift,led,.66,1.52,0,.119,.048);
  shine(lift,.66,1.58,0,.55,.42);
  for(let i=0;i<3;i++) box(carriage,carton,-.9,.128,(i-1)*.32,.86,.1,.14);
  parcel(carriage,-.9,.19,0,.84,.65,.72,white);
  // Six-axis arm. The wrist stays level while both links articulate.
  const arm=group(world,-2.37,.02,-.04);
  cyl(arm,rubber,0,.10,0,.55,.2);
  cyl(arm,silver,0,.23,0,.49,.12);
  cyl(arm,yellow,0,.39,0,.42,.26);
  const pivot=group(arm,0,.56,0),elbow=group(pivot,0,1.46,0),wrist=group(elbow,0,1.27,0);
  function joint(p,r){
    cyl(p,rubber,0,0,0,r,r*1.75,'z');
    for(const s of [-1,1]){
      cyl(p,yellow,0,0,s*r*.86,r*.93,r*.24,'z');
      cyl(p,steel,0,0,s*r,r*.58,.03,'z');
    }
  }
  joint(pivot,.285);joint(elbow,.235);joint(wrist,.164);
  box(pivot,yellow,0,.72,0,.38,1.45,.34,.103);
  box(pivot,rubber,0,.72,.172,.115,.70,.027,.012);
  box(elbow,yellow,0,.64,0,.273,1.24,.31,.09);
  box(elbow,silver,.155,.6,0,.056,.96,.17);
  cyl(wrist,silver,0,-.18,0,.092,.29);
  box(wrist,rubber,0,-.315,0,.47,.1,.24);
  for(const s of [-1,1])box(wrist,silver,s*.242,-.449,0,.044,.268,.18);
  parcel(wrist,0,-.737,0,.44,.36,.49);
  const belt=group(world,.84,0,.01);
  box(belt,shell,0,.27,0,4.2,.49,.91,.08);
  for(let i=-10;i<=10;i++)cyl(belt,steel,i*.196,.529,0,.08,.9,'z');
  for(const s of [-1,1])box(belt,yellow,0,.44,s*.461,4.18,.08,.06);
  for(let i=0;i<3;i++)parcel(belt,i*.94-.25,.606,0,.63,.53,.59,i===1?white:carton);
  batch(belt);
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1,1100/Math.max(w,h)));
    renderer.setSize(w,h,false);
  };
  resize();new ResizeObserver(resize).observe(canvas);
  // A ring of data points carries the transition from the chip to the floor plan.
  const points=new Float32Array(260*3);
  for(let i=0;i<260;i++){
    const angle=i*2.399963, radius=.65+(i%29)/27;
    points[i*3]=cos(angle)*radius;points[i*3+1]=sin(angle)*radius;
    points[i*3+2]=(i%41)/10-2;
  }
  const dustGeo=new T.BufferGeometry();
  dustGeo.setAttribute('position',new T.BufferAttribute(points,3));
  const dust=add(scene,new T.Points(dustGeo,new T.PointsMaterial({
    size:.055,map:halo,color:0xffca1a,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })));
  // A light gate spans the change of scale between circuit and warehouse.
  const gate=group(scene);
  for(let j=0;j<4;j++){
    const a=ring(gate,j%2?gold:silver,0,0,0,1+j*.15,j===0?.021:.007,false,PI*(1.3+.18*j));
    a.rotation.z=j*PI*.51;
  }
  shine(gate,0,0,0,2.35,2.35,.71);
  const focus=new T.Vector3();
  return function draw(p,t,px,py,entry,rate,armView=0,liftView=0){
    const explode=ease(.035,.41,p),swap=ease(.55,.87,p);
    const expand=explode*(1-ease(.54,.75,p));
    const fit=Math.max(1,1.07/camera.aspect);
    camera.position.set(0,0,9.25*fit);
    camera.lookAt(0,0,0);
    const energy=sin(swap*PI);
    gate.visible=energy>.001;
    gate.scale.setScalar(energy*1.19);
    gate.rotation.set(.22*sin(t),-.4+swap*.8,t*.4+swap*PI);
    rig.visible=swap<.51;world.visible=swap>.49;
    dust.visible=p>.35&&p<.94;
    if(dust.visible){
      dust.rotation.y=.15*t+swap*PI;
      dust.rotation.z=swap*.9;
      dust.material.opacity=(.24+.76*sin(swap*PI))*ease(.35,.55,p)*(1-ease(.76,.94,p));
      dust.scale.setScalar(1.25+swap*1.15);
    }
    if(rig.visible){
      rig.scale.setScalar((.77+.23*entry)*(1-ease(0,.51,swap)));
      rig.rotation.set(.13+py*.1,-.32+.23*px+.07*sin(t*.7)-.76*expand+1.8*swap+.94*(1-entry),-.045+.06*expand);
      bot.position.y=.1+.065*sin(t*1.75)+.55*(1-entry);
      head.rotation.y=.08*sin(t*1.2)+px*.16;
      back.position.z=-1.29*expand;
      screen.position.z=1.12*expand;
      screen.rotation.y=-.18*expand;
      chip.visible=expand>.009;chip.position.z=.43+.08*expand;
      chip.rotation.y=.28*expand;
      pulse.intensity=expand*1.9;
      torso.position.y=-.39*expand;
      const blink=1-.94*Math.pow(Math.max(0,cos(t*1.56)),128);
      eyes.forEach((e,i)=>{e.scale.y=blink;e.position.x=(i?1:-1)*.403+px*.083;e.position.y=.04-py*.065});
      ears.forEach((e,i)=>{e.position.x=(i?1:-1)*.72*expand;e.position.z=-.49*expand});
      bands.forEach((b,i)=>b.rotation.z=(i%2?-1:1)*t*(.47+i*.22)+i*2);
    }
    if(world.visible){
      const f=ease(.49,1,swap);
      const zoom=1+armView*1.12+liftView*1.27;
      world.scale.setScalar(.60*f/Math.max(1,1.18/camera.aspect)*fit*zoom);

      world.rotation.set(.43+py*.09+.22*(1-f)-.19*armView,-.43+px*.18+.06*sin(t*.44)+1.35*(1-f)+.84*armView-.08*liftView,0,'XYZ');
      stock.position.y=(1-f)*1.4;
      scan.position.x=3.1*sin(t*.72);
      const angle=t*.55*rate;
      lift.position.x=.23+1.99*cos(angle);
      tracker.position.x=lift.position.x;
      tracker.position.z=lift.position.z;
      // Track the moving target in camera space instead of stretching the canvas.
      focus.set(-1.89*armView+(lift.position.x-.11)*liftView,1.31*armView+1.0*liftView,1.5*liftView);
      focus.multiplyScalar(world.scale.x).applyQuaternion(world.quaternion);
      world.position.set(-focus.x,-focus.y-.41*f*(1-armView-liftView),-focus.z);
      carriage.position.y=.047+.58*ease(.67,1,Math.abs(cos(angle)));
      wheels.forEach(w=>w.rotation.z=-lift.position.x/.18);
      arm.rotation.y=.36*sin(t*1.03*rate);
      pivot.rotation.z=.28+.29*cos(t*1.3*rate);
      elbow.rotation.z=-1.62-.32*cos(t*1.3*rate)-.18*sin(t*1.31*rate);
      wrist.rotation.z=-(pivot.rotation.z+elbow.rotation.z);
    }
    renderer.render(scene,camera);
  };
}
