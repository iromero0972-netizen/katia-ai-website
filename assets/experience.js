(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const en=document.documentElement.lang==='en';
  const tr=(es,english)=>en?english:es;
  const story=$('.story');
  if(!story)return;
  const clamp=n=>Math.min(1,Math.max(0,n));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const compact=matchMedia('(max-height:570px), (max-width:760px) and (max-height:720px)');
  const pin=$('.story-pin'), canvas=$('.story-art canvas'),poster=$('.story-poster');
  const frames=Array.from(story.querySelectorAll('.story-frame'));
  const chapters=Array.from(story.querySelectorAll('[data-chapter]'));
  const toggle=$('.story-stop');
  const views=Array.from(story.querySelectorAll('[data-view]'));
  let cameraView=0,arm=0,truck=0;
  function focusView(i) {
    cameraView=i;
    views.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    request();
  }
  views.forEach((b,i)=>b.addEventListener('click',()=>{
    if(story.classList.contains('pinned'))jump(2);
    focusView(i);
  }));
  let visible=false,loading=false,draw=null,paused=false,active=-1;
  let t=1.4,rate=1,frame=0,last=0,progress=0,goal=0,arrival=1,playing=false;
  let mx=0,my=0,x=0,y=0;
  function select(n) {
    if(active===n)return;
    active=n;
    frames.forEach((el,i)=>{
      el.classList.toggle('current',i===n);
      el.setAttribute('aria-hidden',String(i!==n));
      el.inert=i!==n;
      chapters[i].setAttribute('aria-pressed',String(i===n));
    });
    story.dataset.scene=n;
    if(n!==2)focusView(0);
    $('.story-views').hidden=!draw;
    if(!draw)poster.src=['/assets/hero/robot.webp','/assets/hero/reports.webp','/assets/warehouse.svg'][n];
  }
  function request(){
    if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(render);
  }
  function render(now){
    frame=0;
    if(!visible||document.hidden)return;
    const dt=Math.min(.064,(now-last)/1000);
    if(playing&&draw&&dt<.016){request();return}
    last=now;
    const k=playing?1-Math.exp(-dt*8):1;
    progress+=(goal-progress)*k;
    if(Math.abs(progress-goal)<.0008)progress=goal;
    x+=(mx-x)*k;y+=(my-y)*k;
    select(progress<.238?0:progress<.708?1:2);
    if(playing)t+=dt;
    arm+=((cameraView===1?1:0)-arm)*k;
    truck+=((cameraView===2?1:0)-truck)*k;
    if(draw)draw(progress,t,x,y,arrival,rate,arm,truck);
    if((playing&&draw)||progress!==goal)request();
  }
  function fallback(){
    draw=null;
    story.classList.remove('has-model');
    toggle.hidden=true;
    active=-1;select(Math.round(goal*2));
  }
  function load(){
    if(loading||navigator.connection?.saveData)return;
    loading=true;
    import('./robot-3d.js').then(({studio})=>{
      draw=studio(canvas);
      draw(progress,t,0,0,arrival,rate);
      story.classList.add('has-model');
      $('.story-views').hidden=false;
      toggle.hidden=reduced.matches;
      request();
    }).catch(fallback);
  }
  function position(){
    const rect=story.getBoundingClientRect();
    if(rect.top>innerHeight+100||rect.bottom<0)return;
    const top=parseFloat(getComputedStyle(pin).top)||0;
    const range=rect.height-pin.offsetHeight;
    if(range>2){
      const next=clamp((top-rect.top)/range);
      goal=next<.005?0:next>.995?1:next;
    }
    arrival=playing?clamp(1-(rect.top-top)/innerHeight):1;
    const inset=(1-arrival)**2;
    pin.style.setProperty('--edge',inset*8+'%');
    pin.style.setProperty('--round',inset*85+'px');
    request();
  }
  function playState(){
    playing=!paused&&!reduced.matches;
    story.classList.toggle('still',!playing);
    toggle.hidden=!draw||reduced.matches;
    const label=paused?tr('Reanudar movimiento','Resume motion'):tr('Pausar movimiento','Pause motion');
    toggle.setAttribute('aria-label',label);
    toggle.title=label;
    toggle.querySelector('path').setAttribute('d',paused?'M7 4 20 12 7 20Z':'M8 5v14M16 5v14');
    request();
  }
  function config(){
    story.classList.toggle('pinned',!reduced.matches&&!compact.matches);
    playState();
    position();
  }
  story.classList.add('enhanced');
  $('.story-controls').hidden=false;
  select(0);config();
  toggle.addEventListener('click',()=>{
    paused=!paused;
    if(paused){mx=x;my=y}
    playState();
  });
  function jump(i){
    goal=i/2;
    const range=story.offsetHeight-pin.offsetHeight;
    if(range>2){
      const top=scrollY+story.getBoundingClientRect().top-parseFloat(getComputedStyle(pin).top);
      window.scrollTo({top:top+range*goal,behavior:'instant'});
    }
    if(!playing)select(i);
    request();
  }
  chapters.forEach((button,i)=>button.addEventListener('click',()=>jump(i)));
  function deepLink(){
    if(location.hash==='#bodega'||location.hash==='#demo'){
      goal=location.hash==='#bodega'?1:0;
      if(!story.classList.contains('pinned')){progress=goal;select(goal*2)}
      request();
    }
  }
  window.addEventListener('hashchange',deepLink);
  deepLink();
  pin.addEventListener('pointermove',e=>{
    if(!playing||e.pointerType!=='mouse')return;
    const r=pin.getBoundingClientRect();
    mx=(e.clientX-r.left)*2/r.width-1;my=(e.clientY-r.top)*2/r.height-1;
  });
  pin.addEventListener('pointerleave',()=>{if(playing)mx=my=0});
  canvas.addEventListener('webglcontextlost',fallback);
  window.addEventListener('scroll',position,{passive:true});
  window.addEventListener('resize',position);
  reduced.addEventListener('change',config);
  compact.addEventListener('change',config);
  document.addEventListener('visibilitychange',request);
  if('IntersectionObserver' in window){
    const busy=new Set();
    const tracker=new IntersectionObserver(entries=>{
      for(const item of entries) {
        if(item.isIntersecting)busy.add(item.target);else busy.delete(item.target);
      }
      document.body.classList.toggle('in-demo',busy.size>0);
    });
    tracker.observe(story);tracker.observe($('.ops'));
    new IntersectionObserver(([entry])=>{if(entry.isIntersecting)load()},{rootMargin:'480px'}).observe(story);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;position()}).observe(story);
  }else{visible=true;load();position()}

  // Demonstration data only. Each zone has equal capacity, and each shift is independent.
  const shifts=[
    {start:6,received:320,output:[26,32,42,48,39,34,43,40],zones:[62,85,91,74]},
    {start:14,received:440,output:[48,46,54,57,61,47,39,36],zones:[94,88,98,80]},
    {start:22,received:184,output:[18,25,24,19,29,20,24,21],zones:[42,63,58,49]}
  ];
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
    const mins=Math.ceil(queue*120/sum(output.slice(-2)));
    rate=[1,1.16,.79][shift];
    read('hours',hour(start)+' – '+hour(start+8));
    read('total',received);read('ready',ready);read('queue',queue);read('used',occupancy+'%');
    read('forecast',flow?tr(mins+' min para terminar',mins+' min to clear the queue'):
      tr('Zona '+ 'ABCD'[peak]+' al '+zones[peak]+'%','Zone '+ 'ABCD'[peak]+' is '+zones[peak]+'% full'));
    read('analysis',flow?
      tr('Tiempo estimado para preparar los '+queue+' pedidos pendientes al ritmo de las últimas dos horas, sin nuevas entradas.',
         'Estimated time for the '+queue+' pending orders at the pace of the last two hours, with no new arrivals.'):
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
      b.style.setProperty('--amount',v/(flow?70:100));
      const amount=document.createElement('span'),tick=document.createElement('span');
      amount.textContent=v+(flow?'':'%');
      tick.textContent=flow?hour(start+i).slice(0,2):'ABCD'[i];
      b.append(amount,tick);
      for(const event of ['click','focus','pointerenter']) b.addEventListener(event,()=>highlight(i));
      bars.append(b);
    });
    highlight(peak);request();
  }
  shiftsUI.forEach((b,i)=>b.addEventListener('click',()=>{shift=i;update()}));
  tabs.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.tab;update()}));
  update();
})();
