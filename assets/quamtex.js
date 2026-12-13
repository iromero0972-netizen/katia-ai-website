(() => {
 'use strict';
 const root=document.querySelector('#saas.q-demo');
 if(!root)return;
 const en=document.documentElement.lang==='en',t=(es,english)=>en?english:es;
 const narrow=matchMedia('(max-width:790px) and (orientation:portrait), (max-width:540px)');
 const api=window.QuamtexCharts,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const $=s=>root.querySelector(s),pin=$('.q-pin'),board=$('.suite-screen');
 const label=t('Administración y contabilidad','Operations and accounting');
 board.innerHTML=`
 <header><h2 id="suite-title"><span class="q-brand" aria-label="Quamtex">${api.brand()}</span><span class="q-title">${label}</span></h2><span class="q-source">${t('Datos simulados','Sample data')}</span></header>
 <div class="q-body">
  <div class="q-graph"></div>
  <div class="q-lenses" role="group" aria-label="${t('Indicador del gráfico','Chart metric')}"><button type="button"></button><button type="button"></button><button type="button"></button></div>
  <div class="q-month-buttons" role="group" aria-label="${t('Ver mes','View month')}"></div>
  <span class="q-sr" role="img"></span>
 </div>
 <div class="q-controls">
  <button type="button" class="q-play"></button>
  <span class="q-guide">${t('Desliza para recorrer los meses','Scroll through the months')}</span>
  <input type="range" min="0" max="5" step=".001" value="5" aria-label="${t('Mes del panel','Dashboard month')}">
  <output class="q-date" aria-live="off"></output>
 </div>`;
 const graph=$('.q-graph'),range=$('input[type=range]'),play=$('.q-play'),output=$('.q-date');
 const lenses=[...$('.q-lenses').children],months=api.sample.map((_,j)=>{
  const b=document.createElement('button');b.type='button';
  b.onclick=()=>jump(j);$('.q-month-buttons').append(b);return b;
 });
 let overview=true,rows=api.sample,focus=1,view,refs,small=false,previous=-1;
 let p=1,target=p,raf=0,last=0,start=0,playing=false,visible=false,manual=false;
 const clamp=v=>Math.min(1,Math.max(0,v));
 function syncButton(){
  const name=playing?t('Pausar','Pause'):t('Reproducir recorrido','Play timeline');
  play.title=name;play.setAttribute('aria-label',name);
  play.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="'+(playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M6 3L21 12L6 21Z')+'"/></svg>';
 }
 function stop(){if(playing){playing=false;syncButton()}}
 function paint(){
  const s=view.paint(refs,p);
  root.style.setProperty('--q-progress',p);
  range.style.setProperty('--q-fill',(p*100)+'%');
  range.value=p*5;
  if(previous===s.i)return;
  previous=s.i;
  output.textContent=s.date;
  range.setAttribute('aria-valuetext',s.date);
  lenses.forEach((b,i)=>{
   const caption=view.primary[i]+' · '+s.formatted[i]+' · '+s.changes[i]+(s.i?t(' frente al mes anterior',' vs previous month'):'');
   b.setAttribute('aria-label',caption);b.title=caption;
  });
  months.forEach((b,i)=>b.setAttribute('aria-pressed',String(s.i===i)));
  $('.q-sr').setAttribute('aria-label',[s.date,view.primary[focus],s.formatted[focus],s.detail,t('Pagos conciliados','Matched payments'),s.rate].join(' · '));
 }
 function rebuild(){
  small=narrow.matches;
  root.classList.toggle('q-small',small);
  view=api.create(rows,en,small,focus,rows!==api.sample);
  graph.innerHTML=view.scene(p);
  refs=Object.fromEntries([...graph.querySelectorAll('[data-q]')].map(n=>[n.dataset.q,n]));
  lenses.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===focus)));
  months.forEach((b,j)=>{
   b.setAttribute('aria-label',view.dates[j]);b.title=view.dates[j]+' · '+view.frame(j/5).formatted[focus];
  });
  previous=-1;paint();
 }
 function request(){
  if(!raf&&!document.hidden&&(visible||playing))raf=requestAnimationFrame(tick);
 }
 function tick(now){
  raf=0;
  if(document.hidden)return;
  if(playing){
   p=target=clamp((now-start)/9000);
   if(p===1)stop();
  }else{
   const dt=Math.min(.06,Math.max(.001,(now-last)/1000));
   p+=(target-p)*(1-Math.exp(-dt*16));
   if(Math.abs(target-p)<.00045||reduce.matches)p=target;
  }
  last=now;paint();
  if(playing||p!==target)request();
 }
 function jump(index){
  stop();manual=true;target=p=index/5;paint();
 }
 function follow(){
  if(!visible||reduce.matches||$('.panel-screen[open]')||$('.panel-csv[open]')||$('.q-report[open]'))return;
  const rect=root.getBoundingClientRect(),span=rect.height-pin.offsetHeight;
  if(span<3)return;
  const scroll=clamp(((parseFloat(getComputedStyle(pin).top)||0)-rect.top)/span);
  const landing=scroll<.035;
  stop();manual=false;
  // Show the latest complete view on arrival. Scrub from the first month once the tour starts.
  target=landing?1:clamp((scroll-.05)/.90);
  if(landing!==overview){
   overview=landing;p=target;
   graph.animate([{opacity:.70},{opacity:1}],{duration:240});
  }
  request();
 }
 lenses.forEach((b,i)=>b.onclick=()=>{
  if(focus===i)return;
  focus=i;rebuild();
  if(!reduce.matches)graph.animate([{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0px)'}],{duration:220});
 });
 range.addEventListener('input',()=>jump(+range.value));
 range.addEventListener('keydown',e=>{
  const n=['ArrowLeft','ArrowDown'].includes(e.key)?-1:['ArrowRight','ArrowUp'].includes(e.key)?1:0;
  if(n){e.preventDefault();jump(Math.max(0,Math.min(5,Math.round(p*5)+n)))}
 });
 play.onclick=()=>{
  manual=true;
  if(playing){stop();return}
  if(p>=.999)p=0;
  playing=true;start=performance.now()-p*9000;syncButton();request();
 };
 syncButton();rebuild();
 window.panelData('gestion',data=>{
  rows=data||api.sample;stop();manual=true;
  p=target=1;focus=1;rebuild();
 });
 // The monthly breakdown is computed only from the rows currently on screen.
 const report=document.createElement('dialog');
 report.className='q-report';report.setAttribute('aria-labelledby','q-report-title');
 report.onclose=()=>report.replaceChildren();
 root.append(report);
 const detail=document.createElement('button');
 detail.type='button';detail.textContent=t('Detalle','Details');
 detail.setAttribute('aria-haspopup','dialog');
 $('.q-source .panel-tools').prepend(detail);
 detail.onclick=()=>{
  stop();
  const columns=[t('Mes','Month'),t('Pedidos','Orders'),t('Por facturar','To invoice'),
   t('Cobros USD','Collected USD'),t('Vencido USD','Past due USD'),t('Conciliados','Matched'),t('Por revisar','To review')];
  report.innerHTML=`<div><h2 id="q-report-title">${t('Detalle mensual','Monthly breakdown')}</h2>
   <button type="button" aria-label="${t('Cerrar detalle','Close details')}">×</button></div>
   <p>Quamtex · ${rows===api.sample?t('Datos simulados','Sample data'):t('CSV local','Local CSV')}</p>
   <div class="q-table" tabindex="0"><table><thead><tr>${columns.map(c=>'<th scope="col">'+c+'</th>').join('')}</tr></thead>
   <tbody>${rows.map((r,i)=>'<tr'+(i===previous?' class="q-current"':'')+'><th scope="row"><button type="button">'+view.dates[i]+'</button></th>'+
    r.slice(1).map((n,k)=>'<td>'+(k===2||k===3?'$':'')+n.toLocaleString('en-US')+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
   <p>${t('Selecciona un mes para verlo en el panel. Los porcentajes comparan cada indicador con el mes anterior.','Select a month to view it on the dashboard. Percentages compare each metric with the previous month.')}</p>`;
  report.querySelector('button').onclick=()=>report.close();
  report.querySelectorAll('tbody button').forEach((b,i)=>b.onclick=()=>{report.close();jump(i)});
  report.showModal();
 };
 // Keep the application's own layout intact while it moves into the enlarged dialog.

 function reflow(){
  if(small!==narrow.matches)rebuild();
  if(!manual)follow();
 }
 root.addEventListener('panelresize',reflow);
 narrow.addEventListener('change',reflow);
 const resize=new ResizeObserver(reflow);
 resize.observe(board);resize.observe(pin);
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  root.classList.toggle('q-active',visible);
  if(!visible){stop();manual=false;return}
  if(!manual)follow();else request();
 });
 observer.observe(root);
 // Focusing a card or closing a dialog can scroll the browser automatically.
 // Resume the tour only when the visitor navigates the page again.
 function resume(){
  if(manual&&!root.querySelector('dialog[open]'))manual=false;
 }
 window.addEventListener('wheel',resume,{passive:true});
 window.addEventListener('touchmove',e=>{if(e.target!==range)resume()},{passive:true});
 window.addEventListener('pointerdown',e=>{
  if(e.clientX>=document.documentElement.clientWidth||e.button===1)resume();
 },{passive:true});
 window.addEventListener('keydown',e=>{
  if(!e.defaultPrevented&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)
    &&e.target!==range&&!(e.key===' '&&e.target.closest('button')))resume();
 });
 window.addEventListener('scroll',()=>{if(!manual)follow()},{passive:true});
 window.addEventListener('resize',()=>{if(!manual)follow()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else request()});
 reduce.addEventListener('change',()=>{if(reduce.matches)jump(5);else follow()});
})();
