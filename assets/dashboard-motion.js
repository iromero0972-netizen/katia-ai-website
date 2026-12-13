// Shared motion for the operations and accounting demos.
window.dashboardMotion = function dashboardMotion({root,chart,header,advance}){
  const en=document.documentElement.lang==='en';
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const button=document.createElement('button');
  button.type='button';
  button.className='dashboard-toggle';
  header.lastElementChild.append(button);
  const line=chart.querySelector('path[stroke]'), dot=chart.querySelector('circle');
  const series=Array.from(root.querySelectorAll('[aria-live]'));
  let visible=false,auto=!reduce.matches,timer,raf,animations=[];

  function reset(){
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    for(const animation of animations)animation.cancel();
    animations=[];
    if(line){
      complete();
      dot.setAttribute('cx','495');
      dot.setAttribute('cy',line.getPointAtLength(line.getTotalLength()).y);
    }
  }
  function draw(){
    if(!visible||document.hidden||reduce.matches)return;
    if(line){
      const area=chart.querySelector('path');
      const length=line.getTotalLength();
      const duration=1550;
      const t0=performance.now();
      // Follow the exact SVG curve; reveal the fill only as the marker passes.
      function trace(t){
        const p=Math.max(0,Math.min(1,(t-t0)/duration));
        const progress=1-(1-p)**2;
        const point=line.getPointAtLength(length*progress);
        dot.setAttribute('cx',point.x);
        dot.setAttribute('cy',point.y);
        line.style.strokeDasharray='1';
        line.style.strokeDashoffset=1-progress;
        area.style.clipPath='inset(0 '+(100-point.x/5)+'% 0 0)';
        if(p<1)raf=requestAnimationFrame(trace);
        else complete();
      }
      trace(t0);
    }else{
      chart.querySelectorAll('button').forEach((bar,i)=>{
        const options={duration:760,delay:i*85,easing:'cubic-bezier(.16,.72,.22,1)',fill:'backwards'};
        animations.push(bar.querySelector('i').animate([{scale:'1 0.03'},{scale:'1 1'}],options));
        animations.push(bar.firstElementChild.animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],options));
      });
    }
    for(const value of root.querySelectorAll('.ops-metrics strong,.suite-stat strong')){
      animations.push(value.animate([{opacity:.2,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:570,easing:'ease-out'}));
    }
  }
  function complete(){
    if(!line)return;
    line.style.removeProperty('stroke-dasharray');
    line.style.removeProperty('stroke-dashoffset');
    chart.querySelector('path').style.removeProperty('clip-path');
  }
  function sync(){
    reset();
    const label=auto?(en?'Pause demo':'Pausar demo'):(en?'Play demo':'Reproducir demo');
    button.setAttribute('aria-label',label);
    button.title=label;
    button.textContent=auto?'Ⅱ':'▶';
    for(const region of series)region.setAttribute('aria-live',auto?'off':'polite');
    if(!visible||document.hidden||!auto)return;
    draw();
    timer=setTimeout(advance,6800);
  }
  function stop(event){
    if(auto&&event.target!==button&&event.target.closest('button')){auto=false;sync()}
  }
  // A visitor choosing a tab, a shift or a bar always takes priority.
  root.addEventListener('focusin',stop);
  root.addEventListener('click',stop,true);
  root.addEventListener('pointermove',event=>{
    if(event.pointerType==='mouse'&&event.target.closest('.ops-bars button'))stop(event);
  });
  button.addEventListener('click',()=>{auto=!auto;sync()});
  reduce.addEventListener('change',()=>{auto=!reduce.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  const observer=new IntersectionObserver(([entry])=>{
    const next=entry.isIntersecting&&entry.intersectionRatio>=.22;
    if(next!==visible){visible=next;sync()}
  },{threshold:[0,.22],rootMargin:'-72px 0px 0px'});
  observer.observe(chart);
  return function replay(){
    if(auto)sync();
    else {reset();draw()}
  };
};
