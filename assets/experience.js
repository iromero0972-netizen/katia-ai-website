(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const en=document.documentElement.lang==='en';
  const tr=(es,english)=>en?english:es;
  const story=$('.story');
  if(!story)return;
  const clamp=n=>Math.min(1,Math.max(0,n));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const compact=matchMedia('(max-height:579px)');
  const hero=$('.industrial-hero'),pin=$('.story-pin');
  const chapters=[...story.querySelectorAll('[data-chapter]')], views=[...story.querySelectorAll('[data-view]')];
  const frames=[...story.querySelectorAll('.story-frame')];
  const films=[...story.querySelectorAll('.film')];
  const stop=$('.story-stop'), heroStop=$('.film-toggle');
  const saver=Boolean(navigator.connection?.saveData);
  const portrait=matchMedia('(max-width:760px) and (orientation:portrait)');
  const mobile=matchMedia('(max-width:780px), (max-width:1024px) and (pointer:coarse), (max-width:960px) and (max-height:540px)');
  const autoUhd=()=>innerWidth*devicePixelRatio>1920&&!saver&&!mobile.matches;
  let uhd=autoUhd(),manualQuality=false;
  const fallback=new WeakSet();
  let running=!reduced.matches&&!saver,chapter=-1,view=0,currentFilm;
  const visible=new Map(),qualities=[];
  function filmSource(f){
    const cropped=portrait.matches&&!uhd&&!fallback.has(f);
    f.classList.toggle('cropped',cropped);
    return '/assets/industrial/'+f.dataset.film+'-'+(uhd?'3840':cropped?'mobile':'1920')+'.mp4';
  }
  mobile.addEventListener('change',()=>{if(!manualQuality)uhd=autoUhd();controls()});
  portrait.addEventListener('change',playback);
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
    quality.addEventListener('click',()=>{manualQuality=true;uhd=!uhd;controls()});
    bar.append(quality,btn);qualities.push(quality);
    btn.addEventListener('click',()=>{running=!running;controls()});
  }
  for(const f of document.querySelectorAll('.film')){
    const v=f.querySelector('video');
    v.addEventListener('playing',()=>f.classList.add('rolling'));
    v.addEventListener('error',()=>{
      f.classList.remove('rolling');
      if(v.getAttribute('src')?.endsWith('-mobile.mp4')){fallback.add(f);playback();return}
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
    if(story.classList.contains('pinned')&&range>2){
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
    if(story.classList.contains('pinned')&&range>2){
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
    [hero,pin,$('#dashboard .q-pin'),$('#brazo-3d .aisle'),$('#saas .q-pin')].forEach(e=>observer.observe(e));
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
})();
