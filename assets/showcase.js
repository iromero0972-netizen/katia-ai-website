(() => {
 'use strict';
 const en=document.documentElement.lang==='en';
 const $=s=>document.querySelector(s);
 const tr=(es,eng)=>en?eng:es;
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const studio=$('#arm-studio'),stage=$('.arm-stage'),toggle=$('#axis-pause');
 const cameras=Array.from(studio.querySelectorAll('.arm-views button'));
 const note=$('.arm-feedback');
 let arm,inView=false,paused=reduce.matches,frame=0;
 function setPause(value){
  paused=value;arm?.pause(value);
  toggle.textContent=paused?tr('▶ Reproducir','▶ Play'):tr('Ⅱ Pausar','Ⅱ Pause');
 }
 function track(){
  frame=0;
  if(!arm||!inView||document.hidden||paused)return;
  const section=$('#brazo-3d'),pin=studio.parentElement;
  const r=section.getBoundingClientRect();
  const p=((parseFloat(getComputedStyle(pin).top)||0)-r.top)/Math.max(1,r.height-pin.offsetHeight);
  arm.travel(Math.max(0,Math.min(1,p)));
 }
 function requestTrack(){
  if(arm&&inView&&!frame&&!paused)frame=requestAnimationFrame(track);
 }
 function sync(){
  arm?.active(inView&&!document.hidden);
  requestTrack();
 }
 async function prepare(){
  try{
   note.textContent=tr('Cargando modelo 3D…','Loading 3D model…');
   const model=await import('/assets/arm/viewer.js');
   arm=await model.createArm(stage.querySelector('canvas'));
   note.textContent='';
   setPause(paused);
   toggle.hidden=false;$('.arm-views').hidden=false;
   studio.classList.add('model-ready');
   sync();
  }catch(err){
   studio.classList.add('model-unavailable');
   note.textContent=tr('Vista 3D no disponible en este dispositivo.','3D unavailable on this device.');
   stage.querySelector('canvas').hidden=true;
   studio.querySelector('small').hidden=true;
   $('.arm-copy>p:not(.eyebrow)').textContent=tr('Selecciona Video para ver el brazo en funcionamiento.','Select Video to watch the arm in action.');
   console.warn('3D',err);
  }
 }
 // The model panel is hidden until selected. Keep WebGL idle in video mode.
 const warmup=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){warmup.disconnect();prepare()}
 },{rootMargin:'850px 0px'});
 warmup.observe(stage);
 const observer=new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;sync();
 },{rootMargin:'-72px 0px 0px'});
 observer.observe(stage);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('scroll',requestTrack,{passive:true});
 window.addEventListener('resize',requestTrack);
 cameras.forEach((button,i)=>button.addEventListener('click',()=>{
  cameras.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));arm.camera(i);
 }));
 reduce.addEventListener('change',()=>setPause(reduce.matches));
 toggle.addEventListener('click',()=>setPause(!paused));
})();
