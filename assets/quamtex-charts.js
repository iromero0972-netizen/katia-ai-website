// One vector drawing for the interactive dashboard and the UHD film.
(function(){
 'use strict';
 // Only the illustrative series follows the viewer's calendar. Imported rows keep their own periods.
 const today=new Date();
 const sample=[
  [124,8,23200,2800,119,2],[166,9,21100,3310,138,3],
  [151,12,32800,3180,163,2],[201,15,27600,4890,142,5],
  [193,17,39300,4890,185,7],[248,16,48600,6420,211,3]
 ].map((values,i)=>{
  const d=new Date(today.getFullYear(),today.getMonth()-5+i,1);
  return [d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),...values];
 });
 const gold='#ffca4d',mint='#6be3cb',blue='#91baff',white='#f5f7fa',gray='#b0bfce';
 const clamp=x=>Math.min(1,Math.max(0,x)),round=x=>Math.round(x*100)/100;
 const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
 const fmt=(v,cash=false)=>(cash?'$':'')+number.format(v);
 const rect=(x,y,w,h,r,fill,stroke='none',extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
 const circle=(x,y,r,fill,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
 const path=(d,stroke,w=1,extra='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" '+extra+'/>';
 const txt=(x,y,v,size=15,color=white,weight=400,anchor='start',more='')=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" '+more+'>'+v+'</text>';
 function brand(){
  const colors=['#f9c844','#ec7b3c','#e65d8c','#866cde','#4899ee','#40cede','#72d296','#c8dd51'];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 166 34" font-family="Arial, sans-serif">'+
   colors.map((color,i)=>circle(16+11.3*Math.sin(i*Math.PI/4),16-11.3*Math.cos(i*Math.PI/4),4.1,color)).join('')+
   path('M19 19L30 30',blue,4.6,'stroke-linecap="round"')+txt(34,25,'UAMTEX',26,white,700,'start','letter-spacing="1.2"')+'</svg>';
 }
 function create(rows=sample,en=false,mobile=false,focus=1,local=false){
  const t=(a,b)=>en?b:a;
  const W=mobile?368:1280,H=mobile?464:572;
  const months=rows.map(row=>t('Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic','Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec').split(' ')[Number(row[0].slice(5))-1]);
  const dates=rows.map((r,i)=>months[i]+' '+r[0].slice(0,4));
  const titles=[t('Pedidos','Orders'),t('Cobranza','Collections'),t('Contabilidad','Accounting')];
  const primary=[t('Pedidos recibidos','Orders received'),t('Cobros en USD','Collections in USD'),t('Pagos conciliados','Matched payments')];
  const other=[t('Por facturar','To invoice'),t('Saldo vencido','Past due'),t('Por revisar','To review')];
  const compact=[t('Pedidos','Orders'),t('Cobros','Collections'),t('Conciliados','Matched')];
  const accents=[blue,gold,mint],color=accents[focus],cash=focus===1;
  const m=mobile?0:18,gap=mobile?6:14,cw=(W-2*m-2*gap)/3,ch=mobile?86:124;
  const cardY=mobile?2:5;
  const icons=['M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M7.5 4.5L16.5 9.5',
    'M3 5H21V19H3ZM3 10H21M7 15H11',
    'M4 4H20V20H4ZM8 12L11 15L17 9'];
  const chart=mobile?{x:0,y:96,w:368,h:196}:{x:18,y:144,w:802,h:316};
  const ring=mobile?{x:0,y:300,w:368,h:100}:{x:834,y:144,w:428,h:316};
  const cx=mobile?53:1048,cy=mobile?350:295,radius=mobile?34:81;
  const left=mobile?44:96,right=mobile?344:780,top=mobile?165:241,bottom=mobile?256:407;
  const values=rows.map(r=>r[1+2*focus]),secondary=rows.map(r=>r[2+2*focus]);
  const raw=Math.max(4,...values,...secondary)/4,base=10**Math.floor(Math.log10(raw));
  const unit=Math.ceil(raw/base*2)/2*base;
  const Y=n=>bottom-(bottom-top)*n/(4*unit);
  const X=n=>left+(right-left)*n/5;
  const points=values.map((v,i)=>[X(i),Y(v)]);
  const R=row=>row[5]+row[6]?row[5]/(row[5]+row[6]):0;
  const curve=pts=>pts.map(([x,y],i)=>{
   if(!i)return 'M'+x+' '+y;
   const [a,b]=pts[i-1];
   return 'C'+[a+(x-a)/3,b,x-(x-a)/3,y,x,y].map(round).join(' ');
  }).join('');
  const d=curve(points);
  const smallAxis=n=>n>=1e9?round(n/1e9)+'B':n>=1e6?round(n/1e6)+'M':n>=1000?round(n/1e3)+'k':round(n);
  const interpolated=(data,f)=>{const i=Math.min(4,Math.floor(f)),u=f-i;return data[i]+(data[i+1]-data[i])*u*u*(3-2*u)};
  function frame(p){
   const f=clamp(p)*5,i=Math.round(f),row=rows[i],last=rows[i-1],x=X(f),y=Y(interpolated(values,f));
   const changes=accents.map((_,n)=>{
    const col=1+n*2,a=row[col],b=last?.[col];
    if(!last)return t('Inicio','Start');
    if(!b)return a?t('Nuevo','New'):'0%';
    const pct=(a-b)*100/b;
    if(Math.abs(pct)>999)return pct>0?'>999%':'−999%';
    return (pct>0?'+':'')+pct.toFixed(1)+'%';
   });
   const formatted=accents.map((_,n)=>fmt(row[1+2*n],n===1));
   const ratio=R(row);
   const price=formatted[focus];
   const pillWidth=mobile?Math.min(118,Math.max(44,price.length*6.3+12)):Math.min(176,Math.max(57,price.length*9.1+21));
   const pillX=Math.min(right-pillWidth/2+12,Math.max(left+pillWidth/2-4,x));
   const pillY=Math.max(mobile?152:209,y-(mobile?19:31));
   const rate=row[5]+row[6]?(100*ratio).toFixed(1)+'%':'—';
   const closed=fmt(row[5]),review=fmt(row[6]),open=fmt(row[2+2*focus],cash);
   const detail=[
    t(fmt(row[2])+' pedidos pendientes de facturar.','Orders awaiting invoicing — '+fmt(row[2])+'.'),
    t(fmt(row[4],true)+' en saldos vencidos.','Past due balance of '+fmt(row[4],true)+'.'),
    t(review+' pagos pendientes de revisión.',review+' payments awaiting review.')
   ][focus];
   const advice=row[2+2*focus]===0?t('Sin pendientes en esta categoría.','Nothing pending in this category.'):[
    t('Comprueba las entregas antes de emitir las facturas.','Check delivery records before issuing invoices.'),
    t('Revisa los abonos recientes antes de enviar recordatorios.','Check recent payments before sending reminders.'),
    t('Compara las referencias bancarias con las facturas.','Compare bank references with invoices.')
   ][focus];
   return {i,x:round(x),y:round(y),f,pillX,pillY,pillWidth,price,changes,formatted,rate,closed,review,open,detail,advice,
    ratio:interpolated(rows.map(R),f),date:dates[i],month:months[i]};
  }
  const card=(x,y,w,h,active=false)=>rect(x,y,w,h,mobile?11:16,active?'url(#qt-hot)':'url(#qt-card)',active?color:'#34414d');
  const dataKey=k=>'data-q="'+k+'"';
  function sizing(value,n){return Math.min(n,(mobile?159:425)/Math.max(1,value.length)*.92)}
  function scene(p){
   const s=frame(p);
   let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" font-family="Arial, Helvetica, sans-serif" aria-hidden="true">'+
   '<defs><linearGradient id="qt-card" x2="0.3" y2="1"><stop stop-color="#1b242e"/><stop offset="1" stop-color="#141b22"/></linearGradient>'+
   '<linearGradient id="qt-hot" x2="1" y2="1"><stop stop-color="'+color+'" stop-opacity=".135"/><stop offset="1" stop-color="'+color+'" stop-opacity=".02"/></linearGradient>'+
   '<linearGradient id="qt-shade" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".42"/><stop offset="1" stop-color="'+color+'" stop-opacity=".008"/></linearGradient>'+
   '<clipPath id="qt-reveal">'+rect(left,top-8,s.x-left,bottom-top+10,0,'white','none',dataKey('clip'))+'</clipPath></defs>';
   accents.forEach((accent,n)=>{
    const x=round(m+n*(cw+gap)),tx=x+(mobile?10:20);
    const v=rows.map(r=>r[2*n+1]),lo=Math.min(...v),range=Math.max(...v)-lo;
    const sx=mobile?tx:x+cw-142,sw=mobile?cw-20:120;
    const mini=curve(v.map((v,j)=>[sx+sw*j/5,(mobile?76:99)-(range?(v-lo)/range:.5)*(mobile?16:35)]));
    svg+=card(x,cardY,cw,ch,n===focus);
    if(!mobile)svg+=rect(tx,21,30,30,8,accent,'none','fill-opacity=".11"')+
      '<g transform="translate('+(tx+5)+' 26) scale(.82)">'+path(icons[n],accent,1.85,'stroke-linecap="round" stroke-linejoin="round"')+'</g>';
    svg+=txt(tx+(mobile?0:40),mobile?23:42,mobile?compact[n]:primary[n],mobile?12:16,n===focus?accent:'#c9d4df',600);
    svg+=txt(tx,mobile?49:99,s.formatted[n],sizing(s.formatted[n],mobile?20:40),white,700,'start',dataKey('value'+n)+' letter-spacing="-.8"');
    if(!mobile)svg+=rect(x+cw-103,22,83,27,13,s.changes[n].startsWith('-')?'#ffa58b':mint,'none','fill-opacity=".10" '+dataKey('badge'+n))+txt(x+cw-61,41,s.changes[n],15,s.changes[n].startsWith('-')?'#ffa58b':mint,600,'middle',dataKey('delta'+n));
    svg+='<defs><clipPath id="qt-mini-'+n+'">'+rect(sx-2,0,2+sw*s.f/5,140,0,'white','none',dataKey('mini'+n))+'</clipPath></defs>';
    svg+=path(mini,accent,mobile?1.55:2.3,'stroke-opacity=".35"')+path(mini,accent,mobile?1.7:2.6,'stroke-linecap="round" clip-path="url(#qt-mini-'+n+')"');
   });
   svg+=card(chart.x,chart.y,chart.w,chart.h);
   const chartTitle=mobile?primary[focus]:t('Evolución mensual','Monthly activity');
   svg+=txt(mobile?14:42,mobile?120:180,chartTitle,mobile?14:21,white,600);
   if(!mobile)svg+=circle(312,175,5,color)+txt(325,180,primary[focus],15,gray);
   const legend=mobile?211:490;
   svg+=rect(legend,mobile?112:170,mobile?7:10,mobile?9:11,2,'#7097b4')+
     txt(legend+(mobile?11:17),mobile?120:180,other[focus],mobile?11:15,gray)+
     txt(mobile?356:794,mobile?137:180,s.open,mobile?12:Math.min(16,236/s.open.length),white,600,'end',dataKey('open'));
   for(let j=0;j<5;j++){
    const y=Y(unit*j);
    svg+=path('M'+left+' '+y+'H'+right,'#33414c',1,'stroke-dasharray="3 5"')+
      txt(left-(mobile?12:26),y+4,smallAxis(j*unit),mobile?10:13,gray,400,'end');
   }
   rows.forEach((r,j)=>{
    const x=X(j),h=bottom-Y(secondary[j]),w=mobile?14:32,k=clamp(s.f-j+1);
    svg+=rect(x-w/2,bottom-h,w,h,3,'#334558')+rect(x-w/2,bottom-h*k,w,h*k,3,'#7097b4','none',dataKey('bar'+j));
    svg+=txt(x,bottom+(mobile?22:32),months[j],mobile?11:15,j===s.i?color:gray,600,'middle',dataKey('month'+j));
   });
   svg+=path(d,'#647585',mobile?1.7:2.5,'stroke-opacity=".95" stroke-dasharray="5 6"')+
    '<g clip-path="url(#qt-reveal)"><path d="'+d+'V'+bottom+'H'+left+'Z" fill="url(#qt-shade)"/>'+
     path(d,color,mobile?7:11,'stroke-opacity=".08"')+path(d,color,mobile?2.3:3.7)+'</g>';
   points.forEach(([x,y],j)=>{svg+=circle(x,y,mobile?3:5,'#141b22','stroke="'+(j<=s.f?color:'#768797')+'" stroke-width="2" '+dataKey('node'+j))});
   svg+='<g transform="translate('+s.x+' '+s.y+')" '+dataKey('cursor')+'>'+
     path('M0 0V'+(bottom-s.y),color,1.2,'stroke-dasharray="4 4" stroke-opacity=".82" '+dataKey('guide'))+
     circle(0,0,mobile?10:17,color,'fill-opacity=".17"')+circle(0,0,mobile?4.6:7,white,'stroke="'+color+'" stroke-width="3"')+'</g>';
   svg+='<g transform="translate('+s.pillX+' '+s.pillY+')" '+dataKey('tag')+'>'+
     rect(-s.pillWidth/2,mobile?-9:-14,s.pillWidth,mobile?18:28,mobile?6:9,color,'none',dataKey('pill'))+
     txt(0,mobile?3.5:5,s.price,mobile?10:15,'#0a1620',700,'middle',dataKey('price'))+'</g>';
   svg+=card(ring.x,ring.y,ring.w,ring.h);
   svg+=txt(mobile?110:858,mobile?325:180,t('Conciliación bancaria','Bank reconciliation'),mobile?14:20,white,600);
   if(!mobile)svg+=txt(1236,180,s.date,15,gray,400,'end',dataKey('date'));
   const thick=mobile?7:15,C=2*Math.PI*radius;
   svg+=circle(cx,cy,radius,'none','stroke="#425565" stroke-width="'+thick+'"')+
    circle(cx,cy,radius,'none','stroke="'+mint+'" stroke-width="'+thick+'" transform="rotate(-90 '+cx+' '+cy+')" stroke-dasharray="'+C+'" stroke-dashoffset="'+C*(1-s.ratio)+'" '+dataKey('ring'));
   for(let j=0;j<60;j++){
    const a=j*Math.PI/30,rr=radius+(mobile?7:13);
    const at=r=>[round(cx+r*Math.sin(a)),round(cy-r*Math.cos(a))];
    svg+=path('M'+at(rr)+'L'+at(rr+(j%5===0?5:2)),'#526876',1);
   }
   svg+=txt(cx,cy+(mobile?5:4),s.rate,mobile?15:33,white,700,'middle',dataKey('percent'));
   if(!mobile)svg+=txt(cx,cy+27,t('conciliado','matched'),14,gray,400,'middle');
   const labels=[t('Conciliados','Matched'),t('Por revisar','Needs review')];
   labels.forEach((label,j)=>{
    const x=mobile?112:862+j*197,y=mobile?351+j*26:429;
    svg+=circle(x,y-5,4,j?'#91a4b6':mint)+txt(x+12,y,label,mobile?13:15,gray)+
     txt(x+(mobile?237:157),y,[s.closed,s.review][j],mobile?14:18,white,700,'end',dataKey('count'+j));
   });
   const iy=mobile?408:475;
   svg+=rect(mobile?0:18,iy,mobile?368:1244,mobile?55:89,mobile?10:16,'#18252c','#32434d');
   const ix=mobile?12:42;
   svg+='<g transform="translate('+ix+' '+(iy+(mobile?10:19))+') scale('+(mobile?.65:.92)+')">'+
    '<path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0" fill="'+mint+'"/></g>'+
    txt(ix+(mobile?21:31),iy+(mobile?22:36),local?t('Resumen del mes','Monthly summary'):t('KATIA.AI  ·  Resumen del mes','KATIA.AI  ·  Monthly overview'),mobile?12:16,mint,600);
   svg+=txt(ix+(mobile?0:31),iy+(mobile?42:63),s.detail,mobile?12:16,white,500,'start',dataKey('detail'));
   if(!mobile)svg+=path('M541 495V545','#394a53')+txt(569,511,t('Siguiente acción','Next action'),16,gray,600)+txt(569,538,s.advice,16,white,400,'start',dataKey('advice'));
   return svg+'</svg>';
  }
  function paint(ref,p){
   const s=frame(p);
   const put=(k,val)=>{if(ref[k]&&ref[k].textContent!==val)ref[k].textContent=val};
   const attr=(k,n,v)=>ref[k].setAttribute(n,v);
   attr('tag','transform','translate('+s.pillX+' '+s.pillY+')');
   put('price',s.price);attr('pill','width',s.pillWidth);attr('pill','x',-s.pillWidth/2);
   attr('clip','width',s.x-left);attr('cursor','transform','translate('+s.x+' '+s.y+')');
   attr('guide','d','M0 0V'+(bottom-s.y));attr('ring','stroke-dashoffset',2*Math.PI*radius*(1-s.ratio));
   put('percent',s.rate);put('count0',s.closed);put('count1',s.review);put('date',s.date);put('detail',s.detail);put('advice',s.advice);put('open',s.open);if(!mobile)attr('open','font-size',Math.min(16,236/s.open.length));
   accents.forEach((_,n)=>{
    put('value'+n,s.formatted[n]);attr('value'+n,'font-size',sizing(s.formatted[n],mobile?20:40));
    attr('mini'+n,'width',2+(mobile?cw-20:120)*p);
    if(!mobile){attr('badge'+n,'fill',s.changes[n].startsWith('-')?'#ffa58b':mint);put('delta'+n,s.changes[n]);attr('delta'+n,'fill',s.changes[n].startsWith('-')?'#ffa58b':mint)}
   });
   rows.forEach((_,j)=>{
    const h=(bottom-Y(secondary[j]))*clamp(s.f-j+1);
    attr('bar'+j,'height',h);attr('bar'+j,'y',bottom-h);
    attr('month'+j,'fill',j===s.i?color:gray);attr('node'+j,'stroke',j<=s.f?color:'#768797');
   });
   return s;
  }
  return {frame,scene,paint,titles,dates,months,primary,other,focus,W,H};
 }
 const api={create,brand,sample,rect,txt,path,circle};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else window.QuamtexCharts=api;
})();
