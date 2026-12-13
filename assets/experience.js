(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const en=document.documentElement.lang==='en';
  const tr=(es,english)=>en?english:es;
  const story=$('.story');
  if(!story)return;
  const clamp=n=>Math.min(1,Math.max(0,n));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const compact=matchMedia('(max-height:580px), (max-width:760px) and (max-height:700px)');
  const hero=$('.industrial-hero'),pin=$('.story-pin');
  const chapters=[...story.querySelectorAll('[data-chapter]')], views=[...story.querySelectorAll('[data-view]')];
  const frames=[...story.querySelectorAll('.story-frame')];
  const films=[...story.querySelectorAll('.film')];
  const stop=$('.story-stop'), heroStop=$('.film-toggle');
  const saver=Boolean(navigator.connection?.saveData);
  let uhd=innerWidth*devicePixelRatio>1920 && !saver && innerWidth>720;
  let running=!reduced.matches&&!saver,chapter=-1,view=0,currentFilm;
  const visible=new Map(),qualities=[];
  const filmSource=f=>'/assets/industrial/'+f.dataset.film+'-'+(uhd?'3840':'1920')+'.mp4';
  function playback(){
    // When two clips intersect, decode only the one covering more of the viewport.
    const cover=visible.get(hero)||0, stage=visible.get(pin)||0;
    const active=stage>cover?currentFilm:$('.film-motion');
    const minimum=Math.min(135,innerHeight*.22);
    for(const f of [$('.film-motion'),...films]){
      const v=f.querySelector('video');
      const on=f===active&&Math.max(cover,stage)>=minimum;
      if(!on||!running||document.hidden){if(!v.paused)v.pause();continue}
      const url=filmSource(f);
      if(v.getAttribute('src')!==url){
        f.classList.remove('rolling');
        v.muted=true;v.src=url;
      }
      if(v.paused)v.play().catch(e=>{
        if(e.name==='NotAllowedError'){running=false;controls()}
      });
    }
  }
  function controls(){
    const label=running?tr('Pausar video','Pause video'):tr('Reproducir video','Play video');
    for(const btn of [stop,heroStop]){
      btn.hidden=false;btn.title=label;btn.setAttribute('aria-label',label);
      btn.querySelector('path').setAttribute('d',running?'M8 5v14M16 5v14':'M7 4 20 12 7 20Z');
    }
    for(const q of qualities){
      q.setAttribute('aria-pressed',String(uhd));
      q.textContent=uhd?'4K':'HD';
      q.title=tr('Cambiar a ','Switch to ')+(uhd?'HD':'4K');
      q.setAttribute('aria-label',q.title);
    }
    document.body.classList.toggle('films-paused',!running);
    playback();
  }
  for(const btn of [stop,heroStop]){
    const bar=document.createElement('div');bar.className='film-settings';
    btn.before(bar);
    const quality=document.createElement('button');quality.type='button';quality.className='quality';
    quality.addEventListener('click',()=>{uhd=!uhd;controls()});
    bar.append(quality,btn);qualities.push(quality);
    btn.addEventListener('click',()=>{running=!running;controls()});
  }
  for(const f of document.querySelectorAll('.film')){
    const v=f.querySelector('video');
    v.addEventListener('playing',()=>f.classList.add('rolling'));
    v.addEventListener('error',()=>{
      f.classList.remove('rolling');
      if(uhd&&v.getAttribute('src')?.includes('3840')){uhd=false;controls()}
    });
  }
  function showFilm(){
    const next=films[chapter===2?2+view:chapter];
    if(currentFilm===next)return;
    for(const f of films)f.classList.toggle('on',f===next);
    currentFilm=next;playback();
  }
  function choose(n){
    view=n;
    views.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===view)));
    showFilm();
  }
  function select(n){
    if(chapter===n)return;
    chapter=n;
    frames.forEach((el,i)=>{
      el.classList.toggle('current',i===n);el.inert=i!==n;
      el.setAttribute('aria-hidden',String(i!==n));
      chapters[i].setAttribute('aria-pressed',String(i===n));
    });
    story.dataset.scene=n;
    choose(0);
  }
  function jump(n){
    const range=story.offsetHeight-pin.offsetHeight;
    if(range>2){
      const top=scrollY+story.getBoundingClientRect().top-parseFloat(getComputedStyle(pin).top);
      window.scrollTo({top:top+range*n/2,behavior:'instant'});
    }
    select(n);
  }
  chapters.forEach((b,i)=>b.addEventListener('click',()=>jump(i)));
  views.forEach((b,i)=>b.addEventListener('click',()=>{jump(2);choose(i)}));
  let pending=false;
  function position(){
    pending=false;
    const rect=story.getBoundingClientRect();
    if(rect.top>innerHeight+100||rect.bottom<0)return;
    const top=parseFloat(getComputedStyle(pin).top);
    const range=rect.height-pin.offsetHeight;
    if(range>2){
      const p=clamp((top-rect.top)/range);
      select(p<.24?0:p<.66?1:2);
      pin.style.setProperty('--depth',Math.min(1,Math.abs(p-chapter*.5)*3));
    }
    const inset=reduced.matches?0:clamp((rect.top-top)/innerHeight)**2;
    pin.style.setProperty('--edge',inset*6+'%');
    pin.style.setProperty('--round',inset*80+'px');
  }
  function request(){if(!pending){pending=true;requestAnimationFrame(position)}}
  function layout(){
    story.classList.toggle('pinned',!reduced.matches&&!compact.matches);
    story.classList.toggle('still',reduced.matches);
    position();
  }
  function deepLink(){
    if(location.hash==='#bodega')select(2);
    if(location.hash==='#demo')select(0);
  }
  story.classList.add('enhanced');
  $('.story-controls').hidden=false;$('.story-views').hidden=false;
  select(0);layout();deepLink();controls();
  reduced.addEventListener('change',()=>{running=!reduced.matches&&!saver;layout();controls()});
  compact.addEventListener('change',layout);
  window.addEventListener('hashchange',deepLink);
  window.addEventListener('resize',request);
  window.addEventListener('scroll',request,{passive:true});
  document.addEventListener('visibilitychange',playback);
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const item of entries){
        if(item.isIntersecting)visible.set(item.target,item.intersectionRect.height);else visible.delete(item.target);
      }
      document.body.classList.toggle('in-demo',visible.size>0);
      playback();request();
    },{threshold:Array.from({length:21},(_,i)=>i/20)});
    [hero,pin,$('.ops'),$('#brazo-3d .aisle'),$('.suite')].forEach(e=>observer.observe(e));
  }else{
    const check=()=>{
      for(const el of [hero,pin]){
        const r=el.getBoundingClientRect();
        visible.set(el,Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top)));
      }
      playback();
    };
    window.addEventListener('scroll',check,{passive:true});check();
  }

  // Demonstration data only. Each zone has equal capacity, and each shift is independent.
  const demoShifts=[
    {start:6,received:320,output:[26,32,42,48,39,34,43,40],zones:[62,85,91,74]},
    {start:14,received:440,output:[48,46,54,57,61,47,39,36],zones:[94,88,98,80]},
    {start:22,received:184,output:[18,25,24,19,29,20,24,21],zones:[42,63,58,49]}
  ];
  let shifts=demoShifts;
  const shiftsUI=Array.from(document.querySelectorAll('[data-shift]'));
  const tabs=Array.from(document.querySelectorAll('[data-tab]'));
  const read=(id,value)=>{$('[data-read="'+id+'"]').textContent=value};
  const hour=h=>String(h%24).padStart(2,'0')+':00';
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const bars=$('.ops-bars'), caption=$('.ops-caption');
  let shift=0,mode='flow';
  $('.ops-shifts').hidden=false;$('.ops-detail').hidden=false;
  function update(){
    const {start,received,output,zones}=shifts[shift],flow=mode==='flow';
    const ready=sum(output),queue=received-ready,occupancy=sum(zones)/zones.length;
    const data=flow?output:zones;
    const peak=data.indexOf(Math.max(...data));
    const rate=sum(output.slice(-2)),mins=rate?Math.ceil(queue*120/rate):null;

    read('hours',hour(start)+' – '+hour(start+8));
    read('total',received);read('ready',ready);read('queue',queue);read('used',occupancy+'%');
    read('forecast',flow?queue===0?tr('Turno al día','Queue cleared'):mins===null?tr('Sin actividad reciente','No recent activity'):tr(mins+' min para terminar',mins+' min to clear the queue'):
      tr('Zona '+ 'ABCD'[peak]+' al '+zones[peak]+'%','Zone '+ 'ABCD'[peak]+' is '+zones[peak]+'% full'));
    read('analysis',flow?
      queue===0?tr('Se prepararon todos los pedidos recibidos.','All incoming orders have been prepared.'):
      mins===null?tr('Quedan '+queue+' pedidos. Sin salidas en las últimas dos horas no se puede estimar el tiempo restante.',queue+' orders remain. No estimate is available without output in the last two hours.'):
      tr('Tiempo estimado para preparar los '+queue+' pedidos pendientes al ritmo de las últimas dos horas, sin nuevas entradas.',
         'Estimated time for the '+queue+' pending orders at the pace of the last two hours, with no new arrivals.'):
      Math.min(...zones)===100?tr('Todas las zonas están llenas.','All zones are full.'):
      tr('Orienta las próximas entradas a la zona '+ 'ABCD'[zones.indexOf(Math.min(...zones))]+', con un '+(100-Math.min(...zones))+'% de espacio libre.',
         'Route incoming goods to zone '+ 'ABCD'[zones.indexOf(Math.min(...zones))]+', with '+(100-Math.min(...zones))+'% free space.'));
    shiftsUI.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===shift)));
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===mode)));
    bars.replaceChildren();
    function detail(i){
      const label=flow?tr(hour(start+i)+' – '+hour(start+i+1)+' · '+data[i]+' pedidos preparados',hour(start+i)+' – '+hour(start+i+1)+' · '+data[i]+' orders prepared'):
        tr('Zona '+'ABCD'[i]+' · '+data[i]+'% ocupada','Zone '+'ABCD'[i]+' · '+data[i]+'% occupied');
      return label;
    }
    function highlight(i) {
      Array.from(bars.children).forEach((bar,j)=>bar.setAttribute('aria-pressed',String(i===j)));
      caption.textContent=detail(i);
    }
    data.forEach((v,i)=>{
      const b=document.createElement('button');
      b.type='button';b.setAttribute('aria-label',detail(i));
      b.style.setProperty('--amount',v/(flow?Math.max(70,...data):100));
      const amount=document.createElement('span'),tick=document.createElement('span');
      amount.textContent=v+(flow?'':'%');
      tick.textContent=flow?hour(start+i).slice(0,2):'ABCD'[i];
      const column=document.createElement('i');
      column.setAttribute('aria-hidden','true');
      b.append(amount,column,tick);
      for(const event of ['click','focus','pointerenter']) b.addEventListener(event,()=>highlight(i));
      bars.append(b);
    });
    highlight(peak);
    replay();
  }
  shiftsUI.forEach((b,i)=>b.addEventListener('click',()=>{shift=i;update()}));
  tabs.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.tab;update()}));
  const replay=window.dashboardMotion({
    root:$('.ops'),chart:bars,header:$('.ops-strip'),
    advance:()=>{shift=(shift+1)%shifts.length;update()}
  });
  const heading=$('.ops-ai h3').lastChild,note=$('.ops-ai small');
  const demoHeading=heading.nodeValue,demoNote=note.textContent;
  window.panelData('bodega',rows=>{
    shifts=rows?rows.map(([start,received,...rest])=>({start,received,output:rest.slice(0,8),zones:rest.slice(8)})):demoShifts;
    heading.nodeValue=rows?tr(' Análisis del turno',' Shift analysis'):demoHeading;
    note.textContent=rows?tr('Cálculo local con los datos del turno.','Calculated locally from shift data.'):demoNote;
    shift=0;mode='flow';update();
  });
  update();
})();
