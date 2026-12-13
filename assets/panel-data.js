// Local preview only. Neither the file nor its values are persisted.
(() => {
 const en=document.documentElement.lang==='en';
 const t=(es,eng)=>en?eng:es;
 function parse(text,ops){
  const [header,...lines]=text.trim().split(/\r?\n/);
  const sep=header.includes(';')?';':',';
  const fields=ops?'inicio,recibidos,h1,h2,h3,h4,h5,h6,h7,h8,A,B,C,D':'periodo,pedidos,por_facturar,cobros_usd,vencido_usd,conciliados,por_revisar';
  if(header.split(sep).join(',')!==fields||lines.length!==(ops?3:6))throw Error();
  let lastMonth;
  return lines.map((line,i)=>{
   const cells=line.split(sep).map(s=>s.trim());
   if(cells.length!==(ops?14:7))throw Error();
   if(!ops){
    const date=cells.shift();
    if(!/^[1-9]\d{3}-(0[1-9]|1[012])$/.test(date))throw Error();
    const month=Number(date.slice(0,4))*12+Number(date.slice(5));
    if(i&&month!==lastMonth+1)throw Error();
    lastMonth=month;
    const values=cells.map((cell,j)=>{
     if(!([2,3].includes(j)?/^\d{1,9}(\.\d{1,2})?$/:/^\d{1,7}$/).test(cell))throw Error();
     return Number(cell);
    });
    return [date,...values];
   }
   if(cells.some(x=>!/^\d{1,4}$/.test(x)))throw Error();
   const row=cells.map(Number);
   if(row[0]!==6+i*8||row.slice(10).some(v=>v>100)||row.slice(2,10).reduce((a,b)=>a+b)>row[1])throw Error();
   return row;
  });
 }
 window.panelData=function(kind,onData){
  const ops=kind==='bodega';
  const section=document.querySelector(ops?'.ops':'.q-demo');
  const panel=section.querySelector(ops?'.wrap':'.suite-screen');
  const strip=panel.querySelector(ops?'.ops-strip':'header');
  const status=strip.lastElementChild.firstChild,initial=status.nodeValue;
  const tools=document.createElement('div');
  tools.className='panel-tools';
  const expand=t('Ampliar','Expand'),close=t('Cerrar','Close');
  tools.innerHTML='<button type="button" aria-haspopup="dialog">'+t('Mis datos','My data')+'</button><button type="button" aria-haspopup="dialog">'+expand+' ⛶</button>';
  strip.lastElementChild.append(tools);
  const [importer,full]=tools.children;
  const screen=document.createElement('dialog'),modal=document.createElement('dialog');
  screen.className='panel-screen';
  screen.setAttribute('aria-label',section.querySelector('h2').textContent);
  modal.className='panel-csv';
  modal.setAttribute('aria-labelledby',kind+'-csv');
  section.append(screen,modal);
  const place=document.createElement('div');
  function size(){
   const base=Math.max(1,innerWidth/1520);
   const large=Math.max(1,Math.min(innerWidth/(ops?1260:970),innerHeight/(ops?740:770)));
   section.style.setProperty('--base-scale',base);
   section.style.setProperty('--panel-scale',large);
  }
  size();window.addEventListener('resize',size);
  full.onclick=()=>{
   if(screen.open){screen.close();return}
   place.style.height=panel.getBoundingClientRect().height+'px';
   place.style.width=panel.getBoundingClientRect().width+'px';
   panel.replaceWith(place);
   screen.append(panel);
   full.textContent=close+' ×';
   screen.showModal();
   full.focus({preventScroll:true});
   section.dispatchEvent(new Event('panelresize'));
  };
  screen.onclose=()=>{
   place.replaceWith(panel);
   full.textContent=expand+' ⛶';
   full.focus({preventScroll:true});
   section.dispatchEvent(new Event('panelresize'));
  };
  const note=ops?
   t('Tres turnos (6, 14 y 22 h). Indica los pedidos recibidos, los preparados cada hora y la ocupación de las zonas A a D en porcentaje.','Three shifts (6, 14 and 22). Enter orders received, orders prepared each hour and occupancy percentages for zones A to D.'):
   t('Seis meses consecutivos (AAAA-MM). Indica los pedidos, las facturas pendientes, los cobros y saldos vencidos en USD y los pagos conciliados y por revisar.','Six consecutive months (YYYY-MM). Enter orders, pending invoices, collections and past due balances in USD, matched payments and payments to review.');
  modal.innerHTML='<button type="button" aria-label="'+close+'">×</button><h2 id="'+kind+'-csv">'+t('Usar mis datos','Use my data')+'</h2><p>'+note+'</p>'+
   '<a href="/assets/'+kind+'.csv" download>'+t('Descargar plantilla CSV ↓','Download CSV template ↓')+'</a>'+
   '<label>'+t('Seleccionar archivo CSV','Choose CSV file')+'<input type="file" accept=".csv,text/csv"></label>'+
   '<p role="alert"></p><small>'+t('Solo se procesa en esta pestaña. Los datos se borran al recargar.','Processed only in this tab. Refreshing clears the data.')+'</small>'+
   '<button type="button" hidden>'+t('Volver a la demo','Restore demo')+'</button>';
  const input=modal.querySelector('input'),error=modal.querySelector('[role=alert]'),restore=modal.lastElementChild;
  importer.onclick=()=>{error.textContent='';modal.showModal()};
  modal.firstElementChild.onclick=()=>modal.close();
  function apply(rows){
   onData(rows);
   status.nodeValue=rows?t('CSV local','Local CSV'):initial;
   restore.hidden=!rows;modal.close();
  }
  restore.onclick=()=>apply(null);
  input.onchange=async()=>{
   const file=input.files[0];input.value='';
   if(!file)return;
   let rows;
   try{
    if(file.size>65536)throw Error();
    rows=parse(await file.text(),ops);
   }catch{
    error.textContent=t('Revisa las filas y los valores con la plantilla. Usa números sin separadores de miles y punto decimal. Máximo 64 KB.','Check rows and values against the template. Use a decimal point and no thousands separators. Maximum 64 KB.');
    return;
   }
   if(modal.open)apply(rows);
  };
 };
})();
