(() => {
 const warehouse=document.querySelector('.warehouse'),stage=warehouse.querySelector('.aisle');
 const canvas=stage.querySelector('canvas'),quality=stage.querySelector('button');
 const title=stage.querySelector('.lift-phase'),index=stage.querySelector('.lift-index');
 const distance=stage.querySelector('[data-lift=distance]'),height=stage.querySelector('[data-lift=height]');
 const en=document.documentElement.lang==='en',reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const phases=en?['Autonomous motion.','Pallet pickup.','In transit.','At dispatch.']:['Movimiento autónomo.','Recogida del pallet.','En tránsito.','Entrega en despacho.'];
 const clamp=n=>Math.max(0,Math.min(n,1));
 let studio,visible=false,frame=0,position=0,first=true,last=0,phase=-1,high=!navigator.connection?.saveData;
 function resolution(){
  quality.textContent=high?'4K':'HD';quality.setAttribute('aria-pressed',String(high));
  quality.title=(en?'Switch to ':'Cambiar a ')+(high?'HD':'4K');
  quality.setAttribute('aria-label',quality.title);
  studio?.quality(high);
 }
 quality.addEventListener('click',()=>{high=!high;resolution()});
 function request(){
  if(visible&&studio&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);
 }
 function draw(now){
  frame=0;if(!visible||document.hidden)return;
  const rect=warehouse.getBoundingClientRect(),span=rect.height-stage.offsetHeight;
  const top=parseFloat(getComputedStyle(stage).top)||0;
  const p=reduce.matches||span<1?.65:clamp((top-rect.top)/span);
  const dt=Math.min(.065,Math.max(.01,(now-last)/1000));last=now;
  position=first||reduce.matches?p:position+(p-position)*(1-Math.exp(-dt*12));
  first=false;
  if(Math.abs(position-p)<.0004)position=p;
  const data=studio.draw(position);
  const next=position<.31?0:data.p<.30?1:data.p<.785?2:3;
  stage.classList.toggle('technical',next===0);
  stage.classList.toggle('exploded',data.split>.23);
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=canvas.width/canvas.height;
  stage.style.setProperty('--lidar-x',(w+Math.max(w,h*ratio)*data.point[0])/2+'px');
  stage.style.setProperty('--lidar-y',(h-Math.max(h,w/ratio)*data.point[1])/2+'px');
  if(phase!==next){
   stage.querySelector('.lift-hint').textContent=next===3?
    (en?'Continue to the dashboard ↓':'Continúa al dashboard ↓'):
    (en?'Scroll to follow the load ↓':'Desliza para seguir la carga ↓');
   phase=next;title.textContent=phases[phase];index.textContent='0'+(phase+1)+' / 04';
   if(!reduce.matches)title.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:280,easing:'ease-out'});
  }
  distance.textContent=data.distance.toFixed(1)+' m';height.textContent=Math.round(data.lift*100)+' cm';
  stage.style.setProperty('--travel',position);
  if(position!==p)request();
 }
 function resized(){studio?.resize();request()}
 const near=new IntersectionObserver(async ([entry])=>{
  if(!entry.isIntersecting)return;
  near.disconnect();
  try{
   const module=await import('/assets/lift/scene.js');
   studio=await module.warehouse(canvas);
   resolution();warehouse.classList.add('loaded');request();
  }catch(error){
   warehouse.classList.add('failed');
   stage.querySelector('h2').textContent=en?'Warehouse operations':'Operación de bodega';
   title.textContent=en?'Moving goods.':'Traslado de mercancía.';
   stage.querySelector('.lift-hint').textContent=en?'3D unavailable on this device.':'Vista 3D no disponible en este dispositivo.';
   console.warn('Warehouse preview',error);
  }
 },{rootMargin:'1550px 0px'});
 near.observe(warehouse);
 const active=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;warehouse.classList.toggle('in-aisle',visible);first=true;request();
 });
 active.observe(stage);
 window.addEventListener('scroll',request,{passive:true});
 new ResizeObserver(resized).observe(canvas);
 reduce.addEventListener('change',resized);
 document.addEventListener('visibilitychange',request);
})();
