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

 // Six illustrative monthly totals per workflow. No financial or client data leaves the page.
 const demoPanels=[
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
 let current=0,panels=demoPanels;
 function select(i){
  current=i;
  const [label,values,other,amount,message]=panels[i];
  const format=n=>(i===1?'$':'')+n.toLocaleString('en-US');
  tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
  stats[0].firstElementChild.textContent=label;stats[0].lastElementChild.textContent=format(values[5]);
  stats[1].firstElementChild.textContent=other;stats[1].lastElementChild.textContent=amount;
  $('.suite-insight p').textContent=message;
  const lo=Math.min(...values),hi=Math.max(...values);
  const points=values.map((v,j)=>[5+j*98,hi===lo?58:106-96*(v-lo)/(hi-lo)]);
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
  replay();
 }
 tabs.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
 const replay=window.dashboardMotion({
  root:$('.suite-screen'),chart:$('.trend'),header:$('.suite-screen header'),
  advance:()=>select((current+1)%tabs.length)
 });
 const months=Array.from($('.suite-months').children),labels=months.map(m=>m.textContent);
 const insight=$('.suite-insight b'),demoTitle=insight.textContent;
 window.panelData('gestion',rows=>{
  insight.textContent=rows?tr('Variación mensual','Monthly change'):demoTitle;
  months.forEach((m,i)=>{m.textContent=rows?rows[i][0].slice(5)+'/'+rows[i][0].slice(2,4):labels[i]});
  panels=rows?demoPanels.map(([key,,other],i)=>{
   const values=rows.map(r=>r[2*i+1]),diff=Math.round((values[5]-values[4])*100)/100;
   const format=n=>(i===1?'$':'')+n.toLocaleString('en-US');
   const label=i===1?tr('Cobrado (USD)','Collected (USD)'):key;
   const change=diff===0?tr('Sin cambios','No change'):(diff>0?'+':'−')+format(Math.abs(diff));
   return [label,values,other,format(rows[5][2*i+2]),change+tr(' respecto al mes anterior.',' compared to the previous month.')];
  }):demoPanels;
  $('.suite-screen').classList.toggle('local-data',!!rows);
  select(0);
 });
 select(0);
})();
