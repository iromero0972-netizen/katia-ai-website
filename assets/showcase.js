(() => {
 'use strict';
 const en=document.documentElement.lang==='en';
 const $=s=>document.querySelector(s);
 const tr=(es,eng)=>en?eng:es;
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const hero=$('.industrial-hero'),studio=$('#arm-studio'),toggle=$('#axis-pause');
 const cameras=Array.from(studio.querySelectorAll('.arm-views button'));
 let asset,arm,open=false,inView=false,paused=reduce.matches;
 function show(){
  studio.hidden=!open;
  hero.classList.toggle('show-arm',open);
  hero.setAttribute('aria-labelledby',open?'axis-title':'industry-title');
  hero.dispatchEvent(new Event('armview'));
  arm?.active(open&&inView&&!document.hidden);
 }
 studio.querySelector('h2').id='axis-title';
 function setPause(value){
  paused=value;arm?.pause(value);
  toggle.textContent=paused?tr('▶ Reproducir','▶ Play'):tr('Ⅱ Pausar','Ⅱ Pause');
 }
 const note=$('.arm-feedback');
 async function route(){
  const requested=location.hash==='#brazo-3d';
  if(!requested){
   note.textContent='';
   if(open){open=false;show();if(location.hash==='#industria')$('#arm-enter').focus({preventScroll:true})}
   return;
  }
  try{
   note.textContent=tr('Cargando modelo 3D…','Loading 3D model…');
   asset??=import('/assets/arm/viewer.js').then(m=>m.createArm(studio.querySelector('canvas')));
   arm=await asset;note.textContent='';
   if(location.hash!=='#brazo-3d')return;
   open=true;setPause(paused);show();
   if(document.activeElement?.id==='arm-enter'||document.activeElement===document.body){
    (cameras.find(el=>el.getAttribute('aria-pressed')==='true')||cameras[0]).focus({preventScroll:true});
   }
  }catch(err){
   asset=null;open=false;show();
   note.textContent=tr('No se pudo abrir el modelo 3D. Puedes ver el brazo en el video.','3D unavailable. Watch the arm in the video instead.');
   console.warn('3D',err);
  }
 }
 const observer=new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;arm?.active(open&&inView&&!document.hidden);
 });
 observer.observe(hero);
 document.addEventListener('visibilitychange',()=>arm?.active(open&&inView&&!document.hidden));
 cameras.forEach((button,i)=>button.addEventListener('click',()=>{
  cameras.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));arm.camera(i);
 }));
 reduce.addEventListener('change',()=>setPause(reduce.matches));
 toggle.addEventListener('click',()=>setPause(!paused));
 window.addEventListener('hashchange',route);
 document.querySelectorAll('[href="#brazo-3d"]').forEach(a=>a.addEventListener('click',()=>{
  if(location.hash==='#brazo-3d'&&!open)route();
 }));
 route();

 // Six illustrative monthly totals per workflow. No financial or client data leaves the page.
 const panels=[
  [tr('Pedidos del mes','Orders this month'),[124,166,151,201,193,248],tr('Por facturar','To invoice'),'16',
   tr('16 pedidos esperan factura. Revisa primero los 4 que ya se entregaron.','16 orders await invoicing. Review the 4 already delivered first.')],
  [tr('Cobrado en junio','June collections'),[23200,21100,32800,27600,39300,48600],tr('Saldo vencido','Past due'),'$6,420',
   tr('Tres facturas concentran $4,800 del saldo vencido. Revisa los pagos recientes antes de enviar recordatorios.','Three invoices account for $4,800 of past-due balances. Check recent payments before sending reminders.')],
  [tr('Pagos conciliados','Matched payments'),[119,138,163,142,185,211],tr('Por revisar','Needs review'),'3',
   tr('Hay dos depósitos sin referencia y una diferencia de $85. Compara los movimientos con las facturas antes del cierre.','Two deposits have no reference and one payment is $85 off. Compare them against invoices before closing the books.')]
 ];
 const tabs=Array.from(document.querySelectorAll('.suite-tabs button'));
 const stats=document.querySelectorAll('.suite-stat div');
 const graph=$('.trend svg'),[area,line]=graph.querySelectorAll('path');
 function select(i){
  const [label,values,other,amount,message]=panels[i];
  const format=n=>(i===1?'$':'')+n.toLocaleString('en-US');
  tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
  stats[0].firstElementChild.textContent=label;stats[0].lastElementChild.textContent=format(values[5]);
  stats[1].firstElementChild.textContent=other;stats[1].lastElementChild.textContent=amount;
  $('.suite-insight p').textContent=message;
  const lo=Math.min(...values),hi=Math.max(...values);
  const points=values.map((v,j)=>[5+j*98,106-96*(v-lo)/(hi-lo)]);
  let path='M'+points[0];
  for(let j=1;j<6;j++){
   const [x,y]=points[j],last=points[j-1];
   path+=' C'+(x-58)+' '+last[1]+','+(x-42)+' '+y+','+x+' '+y;
  }
  line.setAttribute('d',path);area.setAttribute('d',path+'V126H5Z');
  graph.querySelector('circle').setAttribute('cy',points[5][1]);
  const months=$('.suite-months').children;
  Array.from(months).forEach((month,j)=>month.title=format(values[j]));
  $('.trend').setAttribute('role','img');
  $('.trend').setAttribute('aria-label',values.map((v,j)=>months[j].textContent+' '+format(v)).join(', '));
  if(!reduce.matches&&line.animate)line.animate([{strokeDashoffset:'1',strokeDasharray:'1'},{strokeDashoffset:'0',strokeDasharray:'1'}],{duration:620,easing:'ease-out'});
 }
 tabs.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
 select(0);
})();
