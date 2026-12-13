/* Photography follows the existing industry selector and validated entry links. */
(function(){
 'use strict';
 // Separate the moving background from type and controls on a single camera axis.
 const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
 const scenes=document.querySelectorAll('.industrial-hero,.story-stage,.photo-intro,.detail-hero,.project-cover-intro,.visual-practice.has-photo,.world-card');
 for(const scene of scenes){
  let pending=0;
  scene.addEventListener('pointermove',event=>{
   if(!motion.matches||event.pointerType!=='mouse'||document.body.classList.contains('films-paused'))return;
   cancelAnimationFrame(pending);
   pending=requestAnimationFrame(()=>{
    const box=scene.getBoundingClientRect();
    if(!box.width||!box.height)return;
    scene.style.setProperty('--mx',((event.clientX-box.left)/box.width*2-1).toFixed(3));
    scene.style.setProperty('--my',((event.clientY-box.top)/box.height*2-1).toFixed(3));
   });
  },{passive:true});
  scene.addEventListener('pointerleave',()=>{
   cancelAnimationFrame(pending);
   scene.style.removeProperty('--mx');scene.style.removeProperty('--my');
  });
 }
 const photo=document.getElementById('industry-photo');
 const caption=document.getElementById('industry-photo-caption');
 if(!photo||!caption)return;
 const cases={"retail": {"key": "retail", "width": 3840, "height": 2160, "es": "Interior de una tienda de ropa", "en": "Clothing store interior", "labelEs": "Comercio", "labelEn": "Retail", "focus": "43% 50%"}, "professional": {"key": "consulting", "width": 3840, "height": 2160, "es": "Sesión de trabajo con una computadora abierta", "en": "A working session with an open laptop", "labelEs": "Servicios profesionales", "labelEn": "Professional services", "focus": "43% 50%"}, "construction": {"key": "build", "width": 3840, "height": 2160, "es": "Profesional con casco en una obra", "en": "A worker in a hard hat at a construction site", "labelEs": "Construcción", "labelEn": "Construction", "focus": "44% 50%"}, "food": {"key": "coffee", "width": 3840, "height": 2160, "es": "Preparación de café en una cafetería", "en": "Coffee being prepared at a café", "labelEs": "Restaurantes", "labelEn": "Restaurants", "focus": "59% 48%"}, "beauty": {"key": "salon", "width": 3840, "height": 2160, "es": "Profesional de peluquería trabajando con secador y cepillo", "en": "A professional stylist with a hair dryer and brush", "labelEs": "Belleza", "labelEn": "Beauty", "focus": "48% 50%"}};
 const en=document.documentElement.lang==='en';
 const buttons=Array.from(document.querySelectorAll('[data-industry]'));
 function select(key){
  if(!Object.prototype.hasOwnProperty.call(cases,key))return;
  const item=cases[key];
  const src='/assets/industrial/'+item.key+'-';
  photo.srcset=src+'1280.webp 1280w, '+src+'1920.webp 1920w, '+src+'3840.webp 3840w';
  photo.src=src+'1920.webp';
  photo.width=item.width;photo.height=item.height;
  photo.alt=en?item.en:item.es;
  photo.style.objectPosition=item.focus;
  caption.textContent=en?item.labelEn:item.labelEs;
 }
 buttons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.industry)));
 const requested=new URLSearchParams(window.location.search).get('sector');
 const target=buttons.find(button=>button.dataset.industry===requested);
 if(target)target.click();
}());
