// Shared vector scene for the site and the UHD export. A row is an independent
// shift, with eight hourly outputs and four zones of equal storage capacity.
(function(){
 'use strict';
 const {rect,txt,circle,path}=typeof module==='object'?require('./quamtex-charts'):window.QuamtexCharts;
 const sample=[
  [6,320,26,32,42,48,39,34,43,40,62,85,91,74],
  [14,440,48,46,54,57,61,47,39,36,94,88,98,80],
  [22,184,18,25,24,19,29,20,24,21,42,63,58,49]
 ];
 const hour=h=>String(h%24).padStart(2,'0')+':00';
 const sum=a=>a.reduce((s,v)=>s+v,0),clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
 const round=n=>Math.round(n*100)/100;
 const gold='#ffca4d',mint='#6be3cb',blue='#91baff',white='#f5f7fa',gray='#b0bfce',ink='#111a23';
 const num=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
 const icon=(d,x,y,k,c)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+path(d,c,1.9,'stroke-linejoin="round" stroke-linecap="round"')+'</g>';
 const warehouse='M2 21V7L12 2L22 7V21H2ZM6 21V10H18V21M6 14H18M6 17.5H18';
 function create(rows=sample,en=false,mobile=false){
  const t=(a,b)=>en?b:a;
  const names=t(['Mañana','Tarde','Noche'],['Morning','Afternoon','Night']);
  const labels=t(['Recibidos','Preparados','Pendientes','Ocupación'],['Received','Prepared','Pending','Occupancy']);
  const shifts=rows.map(([start,total,...data],i)=>{
   const orders=data.slice(0,8),zones=data.slice(8),ready=sum(orders),pending=total-ready;
   const rate=orders[6]+orders[7],minutes=rate?Math.ceil(pending*120/rate):null;
   const high=Math.max(...zones),low=Math.min(...zones),busiest=zones.indexOf(high),free=zones.indexOf(low);
   const period=hour(start)+' – '+hour(start+8),name=names[i],used=sum(zones)/4;
   const estimate=!pending?t('Sin pedidos pendientes','All orders prepared'):!rate?t('Sin actividad reciente','No recent output'):
    t(num(minutes)+' min para terminar',num(minutes)+' min to clear the queue');
   const advice=low===100?t('Todas las zonas están llenas.','All zones are full.'):
    t('Zona '+'ABCD'[free]+' · '+(100-low)+'% de espacio libre.','Zone '+'ABCD'[free]+' · '+(100-low)+'% available space.');
   return {name,period,start,total,ready,pending,used,orders,zones,estimate,advice,busiest,minutes,mean:ready/8};
  });
  // One shared scale lets visitors compare the three shifts directly.
  const peak=Math.max(1,...shifts.flatMap(s=>s.orders));
  const step=Math.max(1,10**(Math.floor(Math.log10(peak))-1));
  const ceiling=Math.ceil(peak/(4*step))*4*step;
  const W=mobile?368:1280,H=mobile?464:572;
  const left=mobile?40:92,right=mobile?345:778,top=mobile?144:236,bottom=mobile?227:404;
  const rx=mobile?0:838,ry=mobile?270:144,rw=mobile?368:424,rh=mobile?126:316;
  const zoneX=rx+(mobile?34:60),zoneW=mobile?260:278,zoneY=ry+(mobile?41:87),dy=mobile?22:61;
  const X=j=>round(left+j*(right-left)/7);
  const palettes=[blue,gold,'#f7a887',mint];
  const line=vals=>vals.map((y,i)=>i?'C'+[X(i-.62),vals[i-1],X(i-.38),y,X(i),y].join(' '):'M'+X(i)+' '+y).join('');
  function frame(p,zone=-1){
   const f=clamp(p)*23,index=Math.round(f),i=Math.floor(index/8),j=index%8,s=shifts[i];
   const h=Math.max(0,Math.min(7,f-i*8)),k=Math.floor(h);
   // Morph the shapes between shifts. Labels always show the recorded quantities.
   const blend=ease(clamp((f-7)/1))+ease(clamp((f-15)/1));
   const a=shifts[Math.floor(blend)],b=shifts[Math.ceil(blend)],u=blend%1;
   const mix=(v,w)=>v+(w-v)*u;
   const heights=s.orders.map((_,n)=>mix(a.orders[n],b.orders[n]));
   const capacity=s.zones.map((_,n)=>mix(a.zones[n],b.zones[n]));
   const max=ceiling,Y=v=>round(bottom-(bottom-top)*v/max);
   const ys=heights.map(Y),v=h-k;
   const x=X(k+v*(1.14+v*(-.42+.28*v))),y=round(ys[k]+((ys[k+1]??ys[k])-ys[k])*ease(v));
   const z=zone<0?s.busiest:zone,active=s.orders[j];
   const detail=hour(s.start+j)+' – '+hour(s.start+j+1);
   const values=[num(s.total),num(s.ready),num(s.pending),num(s.used)+'%'];
   return {s,i,j,index,z,x,y,ys,capacity,values,active,detail,scale:ceiling,mean:Y(sum(heights)/8),
    zoneInfo:t('Zona ','Zone ')+'ABCD'[z]+' · '+(100-s.zones[z])+t('% libre','% free')};
  }
  const key=k=>'data-w="'+k+'"';
  const card=(x,y,w,h,active=false)=>rect(x,y,w,h,mobile?10:16,active?'url(#wh-gold)':'url(#wh-card)',active?'#cfaa54':'#34414d');
  const text=(name,...args)=>txt(...args,key(name));
  const symbols=['M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M7.5 4.5L16.5 9.5',
    'M3 4H21V20H3ZM8 12L11 15L17 9','M12 2A10 10 0 1 0 12.01 2M12 6V12L16 15',warehouse];
  function scene(p,zone=-1){
   const r=frame(p,zone),{s}=r;
   let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" font-family="Arial, Helvetica, sans-serif" aria-hidden="true">'+
    '<defs><linearGradient id="wh-card" x2=".3" y2="1"><stop stop-color="#1c2731"/><stop offset="1" stop-color="#131b22"/></linearGradient>'+
    '<linearGradient id="wh-gold" x2="1" y2="1"><stop stop-color="#473a20"/><stop offset="1" stop-color="#191c20"/></linearGradient>'+
    '<linearGradient id="wh-area" x2="0" y2="1"><stop stop-color="#ffca4d" stop-opacity=".44"/><stop offset="1" stop-color="#ffca4d" stop-opacity="0"/></linearGradient>'+
    '<clipPath id="wh-follow">'+rect(left-4,top-6,r.x-left+4,bottom-top+8,0,'white','none',key('clip'))+'</clipPath></defs>';
   const cw=mobile?89:300.5,gap=mobile?4:14;
   labels.forEach((label,n)=>{
    const x=(mobile?0:18)+n*(cw+gap),tx=x+(mobile?8:19),color=palettes[n];
    svg+=card(x,mobile?2:5,cw,mobile?67:124,n===1);
    if(!mobile)svg+=rect(tx,21,30,30,8,color,'none','fill-opacity=".13"')+icon(symbols[n],tx+5,26,.82,color);
    svg+=txt(tx+(mobile?0:40),mobile?22:42,label,mobile?11.4:17,n===1?gold:'#cedae6',600);
    svg+=text('val'+n,tx,mobile?49:100,r.values[n],mobile?19:39,white,700,'start');
    if(mobile)return;
    const cx=x+cw-54,cy=69,ratio=n===3?s.used/100:s.total?(n===1?s.ready:s.pending)/s.total:0;
    if(n===0){
     svg+=txt(x+cw-18,48,t('Turno','Shift'),15,gray,500,'end')+text('shift',x+cw-18,90,s.name,18,blue,600,'end');
    }else{
     svg+=circle(cx,cy,34,'none','stroke="#39424a" stroke-width="7"')+
      circle(cx,cy,34,'none','stroke="'+color+'" stroke-width="7" stroke-linecap="round" transform="rotate(-90 '+cx+' '+cy+')" pathLength="100" stroke-dasharray="'+100*ratio+' 100" '+key('ring'+n))+
      text('pct'+n,cx,cy+5,n===3?'A–D':s.total?Math.round(ratio*100)+'%':'—',15,color,600,'middle');
    }
   });
   svg+=mobile?card(0,76,368,187):card(18,144,806,316);
   svg+=txt(mobile?13:42,mobile?100:180,t('Preparados por hora','Orders prepared per hour'),mobile?14:21,white,600);
   const avgX=mobile?242:473,avgY=mobile?96:175;
   svg+=path('M'+avgX+' '+avgY+'h'+(mobile?14:25),mint,2,'stroke-dasharray="4 3"')+
    text('average',avgX+(mobile?19:34),avgY+(mobile?4:6),average(s),mobile?11.5:16,mint,500,'start');
   if(!mobile)svg+=text('period',797,180,s.period,16,gray,500,'end');
   for(let n=0;n<=4;n++){
    const y=bottom-n*(bottom-top)/4;
    svg+=path('M'+left+' '+y+'H'+right,'#384651',1,'stroke-dasharray="3 6"')+
     text('axis'+n,left-(mobile?8:18),y+5,r.scale*n/4,mobile?11:15,gray,400,'end');
   }
   const d=line(r.ys);
   svg+=path('M'+left+' 0H'+right,mint,1.6,'stroke-dasharray="5 5" stroke-opacity=".8" transform="translate(0 '+r.mean+')" '+key('mean'))+
     '<path d="'+d+'V'+bottom+'H'+left+'Z" fill="url(#wh-area)" opacity=".22" '+key('under')+'/>'+
     path(d,'#a48b54',mobile?2:3,key('shadow'))+
     '<g clip-path="url(#wh-follow)"><path d="'+d+'V'+bottom+'H'+left+'Z" fill="url(#wh-area)" '+key('area')+'/>'+
     path(d,gold,mobile?2.8:4,key('line'))+'</g>';
   r.ys.forEach((y,j)=>{
    svg+=circle(X(j),y,mobile?3.1:4.8,ink,'stroke="'+(j<=r.j?gold:gray)+'" stroke-width="2" '+key('dot'+j))+
     text('hour'+j,X(j),mobile?249:439,hour(s.start+j).slice(0,mobile?2:5),mobile?12:16,j===r.j?gold:gray,600,'middle');
   });
   svg+=circle(r.x,r.y,mobile?9:14,gold,'fill-opacity=".21" '+key('halo'))+circle(r.x,r.y,mobile?4.2:7,white,'stroke="'+gold+'" stroke-width="3" '+key('marker'));
   svg+='<g '+key('bubble')+' transform="'+bubble(r)+'">'+rect(mobile?-21:-33,mobile?-21:-31,mobile?42:66,mobile?19:28,7,gold)+txt(0,mobile?-7:-11,r.active,mobile?12:17,ink,700,'middle',key('active'))+'</g>';
   svg+=card(rx,ry,rw,rh)+txt(rx+(mobile?12:24),ry+(mobile?21:36),t('Ocupación por zona','Zone occupancy'),mobile?14:21,white,600);
   svg+=text('zoneInfo',rx+rw-(mobile?10:22),ry+(mobile?21:36),r.zoneInfo,mobile?11:15,mint,500,'end');
   const barH=mobile?12:28;
   s.zones.forEach((v,j)=>{
    const y=zoneY+dy*j,color=v>=90?gold:mint;
    svg+=text('letter'+j,rx+(mobile?17:31),y+(mobile?4:6),'ABCD'[j],mobile?13:18,j===r.z?color:white,600,'middle')+
     rect(zoneX,y-barH/2,zoneW,barH,3,'#34414e')+
     rect(zoneX,y-barH/2,zoneW*r.capacity[j]/100,barH,3,color,'none',key('rack'+j));
    for(let n=1;n<20;n++)svg+=path('M'+(zoneX+n*zoneW/20)+' '+(y-barH/2)+'v'+barH,'#18212a',mobile?2:3);
    svg+=text('zone'+j,rx+rw-(mobile?12:20),y+(mobile?4:6),v+'%',mobile?13:19,color,600,'end');
   });
   svg+=rect(mobile?0:18,mobile?403:474,mobile?368:1244,mobile?60:89,mobile?10:16,'#18272a','#344749');
   svg+=txt(mobile?12:42,mobile?425:510,'✦  KATIA.AI · '+t('Análisis del turno','Shift analysis'),mobile?12:17,mint,600);
   svg+=text('estimate',mobile?12:42,mobile?449:539,s.estimate,mobile?12:17,white,500,'start');
   if(!mobile){
    svg+=path('M403 493v52M861 493v52','#425059')+txt(430,510,t('Ritmo de preparación','Preparation rate'),17,gray,600)+
     text('pace',430,539,pace(s),16,white,500,'start')+txt(889,510,t('Capacidad disponible','Available capacity'),17,gray,600)+
     text('advice',889,539,s.advice,16,white,500,'start');
   }else svg+=text('when',355,425,r.detail,12,gray,500,'end')+text('free',355,449,free(s),11.6,white,500,'end');
   return svg+'</svg>';
  }
  function bubble(r){return 'translate('+Math.max(mobile?55:119,r.x)+' '+(r.y-(mobile?9:14))+')'}
  function average(s){return t('Media ','Avg. ')+num(s.mean)}
  function free(s){return s.advice.replace(' de espacio libre.',' libre').replace(' available space.',' free')}
  function pace(s){return num((s.orders[6]+s.orders[7])/2)+t(' pedidos/h en las últimas dos horas.',' orders/h in the last two hours.')}
  function paint(nodes,p,zone){
   const r=frame(p,zone),{s}=r,d=line(r.ys);
   const attr=(id,k,v)=>nodes[id].setAttribute(k,v);
   const put=(id,v)=>{if(nodes[id].textContent!==String(v))nodes[id].textContent=v};
   attr('mean','transform','translate(0 '+r.mean+')');
   attr('clip','width',r.x-left+4);attr('shadow','d',d);attr('line','d',d);
   attr('under','d',d+'V'+bottom+'H'+left+'Z');attr('area','d',d+'V'+bottom+'H'+left+'Z');
   for(const id of ['marker','halo']){attr(id,'cx',r.x);attr(id,'cy',r.y)}
   attr('bubble','transform',bubble(r));put('active',r.active);put('average',average(s));
   for(let n=0;n<=4;n++)put('axis'+n,r.scale*n/4);
   r.ys.forEach((y,j)=>{
    attr('dot'+j,'cy',y);attr('dot'+j,'stroke',j<=r.j?gold:gray);
    attr('hour'+j,'fill',j===r.j?gold:gray);put('hour'+j,hour(s.start+j).slice(0,mobile?2:5));
   });
   r.capacity.forEach((value,j)=>{
    const color=s.zones[j]>=90?gold:mint;
    attr('rack'+j,'width',zoneW*value/100);attr('rack'+j,'fill',color);attr('zone'+j,'fill',color);
    attr('letter'+j,'fill',j===r.z?color:white);put('zone'+j,s.zones[j]+'%');put('val'+j,r.values[j]);
    if(!mobile&&j>0){
     const ratio=j===3?s.used/100:s.total?(j===1?s.ready:s.pending)/s.total:0;
     attr('ring'+j,'stroke-dasharray',100*ratio+' 100');put('pct'+j,j===3?'A–D':s.total?Math.round(ratio*100)+'%':'—');
    }
   });
   put('zoneInfo',r.zoneInfo);put('estimate',s.estimate);
   if(mobile){put('when',r.detail);put('free',free(s))}
   else{put('shift',s.name);put('period',s.period);put('pace',pace(s));put('advice',s.advice)}
   return r;
  }
  return {W,H,shifts,frame,scene,paint,labels};
 }
 const api={create,sample,hour,icon,warehouse};
 if(typeof module==='object')module.exports=api;
 else window.WarehouseCharts=api;
})();
