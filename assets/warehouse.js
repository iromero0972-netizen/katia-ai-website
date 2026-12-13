(() => {
 const en=document.documentElement.lang==='en';
 function mount(section,asset,story,cues,follow,exit){
  const robot=asset==='robot-cell',stage=section.querySelector('.aisle');
  const canvas=stage.querySelector('canvas'),video=stage.querySelector('video');
  const quality=stage.querySelector('.lift-quality'),modes=stage.querySelectorAll('[data-mode]');
  const title=stage.querySelector('.lift-phase'),index=stage.querySelector('.lift-index'),hint=stage.querySelector('.lift-hint');
  const distance=stage.querySelector('[data-lift=distance]'),height=stage.querySelector('[data-lift=height]');
  const progress=stage.querySelector('[data-film-progress]');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const phases=en?['Autonomous motion.','Pallet pickup.','In transit.','At dispatch.']:['Movimiento autónomo.','Recogida del pallet.','En tránsito.','Entrega en despacho.'];
  const clamp=n=>Math.max(0,Math.min(n,1));
  let studio,visible=false,frame=0,position=0,first=true,last=0,phase=-1,high=!navigator.connection?.saveData;
  let film=true,ready=false,nearby=false,targetTime=0,modelLoading=false;
  function resolution(){
   quality.textContent=high?'4K':'HD';quality.setAttribute('aria-pressed',String(high));
   quality.title=(en?'Switch to ':'Cambiar a ')+(high?'HD':'4K');
   quality.setAttribute('aria-label',quality.title);
   if(!film&&!robot)studio?.quality(high);
  }
  function request(){
   if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  // Keep only the latest destination while the browser decodes a frame.
  function seek(){
   if(film&&visible&&ready&&!video.seeking&&!document.hidden&&Math.abs(video.currentTime-targetTime)>.012){
    video.currentTime=targetTime;
   }
  }
  function loadFilm(){
   if(!nearby||reduce.matches)return;
   const src='/assets/industrial/'+asset+'-'+(high?'3840':'1920')+'.mp4';
   if(video.getAttribute('src')===src&&!video.error)return;
   ready=false;
   section.classList.remove('loaded','failed');
   video.src=src;video.load();
  }
  video.addEventListener('loadeddata',()=>{
   ready=Number.isFinite(video.duration);
   if(film&&ready){section.classList.add('loaded');request()}
  });
  video.addEventListener('seeked',seek);
  video.addEventListener('error',()=>{
   ready=false;
   if(!film)return;
   if(high){high=false;resolution();loadFilm();return}
   modes[0].disabled=true;
   switchMode(false);
  });
  async function loadModel(){
   if(studio||modelLoading)return;
   modelLoading=true;
   try{
    const module=await import('/assets/lift/scene.js');
    studio=await module.warehouse(canvas);
    if(!film){resolution();section.classList.add('loaded');request()}
   }catch(error){
    console.warn('Warehouse preview',error);
    modes[1].disabled=true;
    if(!film)switchMode(true);
   }finally{modelLoading=false}
  }
  function switchMode(next){
   if(modes[0].disabled&&modes[1].disabled){
    section.classList.add('failed');section.classList.remove('loaded');
    title.textContent=en?'Industrial automation':'Automatización industrial';
    hint.textContent=en?'Preview unavailable.':'Vista previa no disponible.';return;
   }
   film=next;first=true;phase=-1;
   modes.forEach(b=>b.setAttribute('aria-pressed',String(film===(b.dataset.mode==='film'))));
   section.classList.toggle('cinematic',film);
   section.classList.toggle('loaded',film?ready:robot||!!studio);
   stage.classList.remove('technical','exploded');
   resolution();
   if(film)loadFilm();
   else if(!robot){studio?.resize();loadModel()}
   request();
  }
  modes.forEach(button=>button.addEventListener('click',()=>switchMode(button.dataset.mode==='film')));
  quality.addEventListener('click',()=>{
   high=!high;resolution();if(film)loadFilm();request();
  });
  function draw(now){
   frame=0;
   if(!visible||document.hidden||section.classList.contains('failed'))return;
   const rect=section.getBoundingClientRect(),span=rect.height-stage.offsetHeight;
   const top=parseFloat(getComputedStyle(stage).top)||0;
   const p=reduce.matches||span<1?(film?0:.65):clamp((top-rect.top)/span);
   const dt=Math.min(.065,Math.max(.001,(now-last)/1000));last=now;
   position=first||reduce.matches?p:position+(p-position)*(1-Math.exp(-dt*14));
   first=false;
   if(Math.abs(position-p)<.0004)position=p;
   let next;
   if(film){
    if(ready){
     targetTime=position*Math.max(0,video.duration-.022);
     seek();
    }
    next=cues.filter(cue=>position>=cue).length;
    progress.textContent=Math.round(position*100)+'%';
   }else if(robot){
    stage.style.setProperty('--travel',position);
    if(position!==p)request();
    return;
   }else{
    if(!studio)return;
    const data=studio.draw(position);
    next=position<.31?0:data.p<.30?1:data.p<.785?2:3;
    stage.classList.toggle('technical',next===0);
    stage.classList.toggle('exploded',data.split>.23);
    const w=canvas.clientWidth,h=canvas.clientHeight,ratio=canvas.width/canvas.height;
    stage.style.setProperty('--lidar-x',(w+Math.max(w,h*ratio)*data.point[0])/2+'px');
    stage.style.setProperty('--lidar-y',(h-Math.max(h,w/ratio)*data.point[1])/2+'px');
    distance.textContent=data.distance.toFixed(1)+' m';height.textContent=Math.round(data.lift*100)+' cm';
   }
   if(phase!==next){
    hint.textContent=next===3?exit:follow;
    phase=next;title.textContent=(film?story:phases)[phase];index.textContent='0'+(phase+1)+' / 04';
    if(!reduce.matches)title.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:280,easing:'ease-out'});
   }
   stage.style.setProperty('--travel',position);
   if(position!==p)request();
  }
  function resized(){if(!film)studio?.resize();request()}
  const near=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   near.disconnect();nearby=true;if(film)loadFilm();
  },{rootMargin:'1450px 0px'});
  near.observe(section);
  const active=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;section.classList.toggle('in-aisle',visible);first=true;request();
  });
  active.observe(stage);
  resolution();
  window.addEventListener('scroll',request,{passive:true});
  new ResizeObserver(resized).observe(stage);
  reduce.addEventListener('change',()=>{if(film)loadFilm();resized()});
  document.addEventListener('visibilitychange',request);
 }
 mount(document.getElementById('montacargas'),'aisle',
  en?['Autonomous motion.','Pallet transport.','Aisle crossing.','Final approach.']:
     ['Movimiento autónomo.','Traslado del pallet.','Cruce de pasillos.','Tramo final.'],
  [.22,.4,.84],en?'Scroll to follow the load ↓':'Desliza para seguir la carga ↓',
  en?'Continue to the dashboard ↓':'Continúa al dashboard ↓');
 // 24 fps. The carton clears the first rollers, rotates, then settles on the second belt.
 mount(document.getElementById('brazo-3d'),'robot-cell',
  en?['Grip.','Lift.','Controlled rotation.','Placement.']:
     ['Agarre.','Elevación.','Giro controlado.','Colocación.'],
  [17/168,42/168,98/168],en?'Scroll to advance ↓':'Desliza para avanzar ↓',
  en?'Continue to the next stage ↓':'Continúa con el recorrido ↓');
})();
