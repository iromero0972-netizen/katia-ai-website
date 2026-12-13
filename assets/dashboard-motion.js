// The warehouse's horizontal time axis follows vertical page progress.
(() => {
 'use strict';
 const root=document.querySelector('#dashboard.wms');
 if(!root)return;
 const en=document.documentElement.lang==='en',t=(a,b)=>en?b:a;
 const api=window.WarehouseCharts,$=s=>root.querySelector(s);
 const pin=$('.q-pin'),panel=$('.suite-screen');
 const compact=matchMedia('(max-width:790px) and (orientation:portrait), (max-width:540px)');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const clamp=n=>Math.max(0,Math.min(1,n));
 let data=api.sample,view,refs,small,visible=false,manual=false,playing=false;
 let progress=0,target=0,zone=-1,frame=0,start=0,last=0,previous='';
 panel.innerHTML=`
 <header><h2 id="ops-title"><svg viewBox="0 0 24 24" aria-hidden="true">${api.icon(api.warehouse,0,0,1,'#ffca4d')}</svg>${t('Bodega 01','Warehouse 01')}</h2>
 <div class="w-shifts" role="group" aria-label="${t('Turno','Shift')}"></div>
 <span class="q-source">${t('Datos simulados','Sample data')}</span></header>
 <div class="q-body">
  <div class="q-graph"></div>
  <div class="w-hours" role="group" aria-label="${t('Preparados por hora','Orders prepared per hour')}"></div>
  <div class="w-zones" role="group" aria-label="${t('Ocupación por zona','Zone occupancy')}"></div>
  <span role="img" class="q-sr"></span>
 </div>
 <div class="q-controls"><button type="button" class="q-play"></button>
 <span class="q-guide">${t('Desliza para recorrer los turnos','Scroll through the shifts')}</span>
 <input type="range" min="0" max="23" step=".01" value="0" aria-label="${t('Hora de preparación','Preparation hour')}">
 <output class="q-date" aria-live="off"></output></div>`;
 const graph=$('.q-graph'),range=$('input[type=range]'),play=$('.q-play'),output=$('.q-date');
 function controls(selector,count,onClick){
  return Array.from({length:count},(_,i)=>{
   const button=document.createElement('button');
   button.type='button';button.onclick=()=>onClick(i);
   $(selector).append(button);return button;
  });
 }
 const shifts=controls('.w-shifts',3,i=>jump(i*8+Math.round(progress*23)%8));
 const hours=controls('.w-hours',8,j=>jump(Math.floor(Math.round(progress*23)/8)*8+j));
 const zones=controls('.w-zones',4,j=>{setPlay(false);manual=true;zone=j;target=progress;paint()});
 const status=$('.q-sr');
 function setPlay(value){
  playing=value;
  const label=playing?t('Pausar','Pause'):t('Reproducir turnos','Play shifts');
  play.title=label;play.setAttribute('aria-label',label);
  play.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="'+(playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M6 3L21 12L6 21Z')+'"/></svg>';
 }
 function paint(){
  const {s,i,j,z,detail,index,zoneInfo}=view.paint(refs,progress,zone);
  range.value=progress*23;range.style.setProperty('--q-fill',progress*100+'%');
  root.style.setProperty('--q-progress',progress);
  if(previous===index+'-'+z)return;
  previous=index+'-'+z;
  output.textContent=detail;range.setAttribute('aria-valuetext',s.name+' · '+detail);
  shifts.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  hours.forEach((b,n)=>{
   b.title=api.hour(s.start+n)+' – '+api.hour(s.start+n+1)+' · '+s.orders[n]+t(' preparados',' prepared');
   b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(n===j));
  });
  zones.forEach((b,n)=>{
   b.title=t('Zona ','Zone ')+'ABCD'[n]+' · '+s.zones[n]+t('% ocupada','% occupied');
   b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(n===z));
  });
  status.setAttribute('aria-label',[s.name,s.period,...view.labels.map((l,k)=>l+' '+[s.total,s.ready,s.pending,s.used+'%'][k]),hours[j].title,zoneInfo,s.estimate].join(' · '));
 }
 function rebuild(){
  small=compact.matches;root.classList.toggle('q-small',small);
  view=api.create(data,en,small);
  graph.innerHTML=view.scene(progress,zone);
  refs=Object.fromEntries([...graph.querySelectorAll('[data-w]')].map(n=>[n.dataset.w,n]));
  view.shifts.forEach(({name,period},i)=>{
   shifts[i].textContent=name;shifts[i].title=period;
   shifts[i].setAttribute('aria-label',name+' · '+period);
  });
  previous='';paint();
 }
 function jump(index){
  setPlay(false);manual=true;zone=-1;
  target=progress=clamp(index/23);paint();
 }
 function request(){
  if(!frame&&!document.hidden&&(visible||playing))frame=requestAnimationFrame(tick);
 }
 function tick(now){
  frame=0;
  if(playing){
   progress=target=clamp((now-start)/13500);
   if(progress===1)setPlay(false);
  }else{
   const dt=Math.max(.001,Math.min(.065,(now-last)/1000));
   progress+=(target-progress)*(1-Math.exp(-dt*15));
   if(Math.abs(target-progress)<.0001||reduced.matches)progress=target;
  }
  last=now;paint();
  if(playing||progress!==target)request();
 }
 function follow(){
  if(!visible||manual||reduced.matches||$('dialog[open]'))return;
  const rect=root.getBoundingClientRect(),span=rect.height-pin.offsetHeight;
  if(span<2)return;
  if(playing)setPlay(false);
  zone=-1;
  const fraction=((parseFloat(getComputedStyle(pin).top)||0)-rect.top)/span;
  target=clamp((fraction-.018)/.954);
  request();
 }
 play.onclick=()=>{
  manual=true;zone=-1;
  if(playing){setPlay(false);return}
  if(progress>=.999)progress=target=0;
  start=performance.now()-progress*13500;setPlay(true);request();
 };
 range.oninput=()=>jump(Number(range.value));
 range.onkeydown=e=>{
  const delta=['ArrowLeft','ArrowDown'].includes(e.key)?-1:['ArrowRight','ArrowUp'].includes(e.key)?1:0;
  if(delta){e.preventDefault();jump(Math.round(progress*23)+delta)}
 };
 setPlay(false);rebuild();
 window.panelData('bodega',rows=>{
  data=rows||api.sample;zone=-1;progress=target=0;manual=true;setPlay(false);rebuild();
 });
 const report=document.createElement('dialog');
 report.className='q-report';report.setAttribute('aria-labelledby','w-summary');root.append(report);
 report.onclose=()=>report.replaceChildren();
 const detail=document.createElement('button');
 detail.type='button';detail.textContent=t('Detalle','Details');detail.setAttribute('aria-haspopup','dialog');
 $('.q-source .panel-tools').prepend(detail);
 detail.onclick=()=>{
  setPlay(false);target=progress;
  const cols=[t('Turno','Shift'),...view.labels,t('Tiempo estimado','Estimated time')];
  report.innerHTML=`<div><h2 id="w-summary">${t('Resumen de turnos','Shift summary')}</h2>
   <button type="button" aria-label="${t('Cerrar detalle','Close details')}">×</button></div>
   <p>${data===api.sample?t('Datos simulados','Sample data'):t('CSV local','Local CSV')}</p>
   <div class="q-table" tabindex="0"><table><thead><tr>${cols.map(c=>'<th scope="col">'+c+'</th>').join('')}</tr></thead>
   <tbody>${view.shifts.map((r,i)=>'<tr'+(i===Math.floor(Math.round(progress*23)/8)?' class="q-current"':'')+'><th scope="row"><button type="button">'+r.name+' · '+r.period+'</button></th>'+
   [r.total,r.ready,r.pending,r.used+'%',r.estimate].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
   <p>${t('Selecciona un turno para explorar sus ocho horas. Cada turno es independiente. Las cuatro zonas tienen la misma capacidad.','Choose a shift to explore its eight hours. Each shift is independent. The four zones have equal capacity.')}</p>
   <p>${t('El tiempo restante se estima al ritmo de las dos últimas horas del turno, sin nuevos pedidos.','Remaining time is estimated at the pace of the final two hours of the shift, with no new orders.')}</p>`;
  report.querySelector('button').onclick=()=>report.close();
  report.querySelectorAll('tbody button').forEach((b,i)=>b.onclick=()=>{report.close();jump(i*8+7)});
  report.showModal();
 };
 function resume(){if(manual&&!$('dialog[open]'))manual=false}
 window.addEventListener('wheel',resume,{passive:true});
 window.addEventListener('touchmove',e=>{if(e.target!==range)resume()},{passive:true});
 window.addEventListener('pointerdown',e=>{if(e.clientX>=document.documentElement.clientWidth||e.button===1)resume()},{passive:true});
 window.addEventListener('keydown',e=>{
  if(!e.defaultPrevented&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)&&e.target!==range&&!(e.key===' '&&e.target.closest('button')))resume();
 });
 function reflow(){if(small!==compact.matches)rebuild();follow()}
 compact.addEventListener('change',reflow);root.addEventListener('panelresize',reflow);
 reduced.addEventListener('change',()=>{if(reduced.matches)jump(7);else{manual=false;follow()}});
 new ResizeObserver(reflow).observe(pin);
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;root.classList.toggle('q-active',visible);
  if(!visible){if(playing)setPlay(false);manual=false;return}
  follow();
 }).observe(root);
 window.addEventListener('scroll',follow,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlay(false);else request()});
 if(reduced.matches)jump(7);
})();
