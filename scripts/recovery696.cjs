// Build review windows from the issuer's weekday rule, never from enabled days.
const stamp=i=>new Date(Date.UTC(2027,0,i)).toISOString().slice(0,10);
function schedule(offers,research){
 return research.filter(r=>r.bank==='Banco de Chile'&&r.restrictions.includes('GRUPO A,')).map(r=>{
  const row=offers.find(o=>o.bank===r.bank&&o.url===r.sources[0].url&&o.name===r.merchant);
  if(!row||r.start!==null||row.commercial_start!==null||row.end!==r.end||
     r.status!=='verified'||r.conflicts.length)throw Error('Revisar evidencia de '+r.merchant);
  const days=Array.from({length:31},(_,i)=>i+1).filter(i=>stamp(i)<=r.end&&
   r.days.includes(new Date(stamp(i)).getUTCDay())&&!row.excluded_dates?.includes(stamp(i)));
  const stated=r.restrictions.match(/día del mes\): ([\d, ]+)\./);
  if((stated?.[1]||'')!==days.join(', '))throw Error('Revisar calendario de '+row.name);
  return {row,days,from:days.length?stamp(days[0]-7):null};
 }).sort((a,b)=>(a.from||'9999').localeCompare(b.from||'9999'));
}
function januaryQueue(offers,research){
 const original=new Map(schedule(offers,research).map(x=>[x.row.id,x.days]));
 const essential=new Set(['Salud','Farmacias','Supermercado','Alimentos','Transporte']);
 const result=[];
 for(const row of offers){
  if(row.bank!=='Banco de Chile'||row.end<stamp(1)||row.start>stamp(31))continue;
  const evidence=research.filter(r=>r.bank===row.bank&&r.sources.some(s=>s.url===row.url));
  // Piwén has two confirmations of the same calendar. Do not count it twice.
  if(row.id==='chile69-piwen'&&evidence.length===2&&evidence.every(x=>
    x.status==='verified'&&!x.conflicts.length&&x.merchant===row.name&&x.end===row.end&&
    x.discount===row.discount&&String(x.days)===String(row.days)&&
    [...x.channels].sort().join() === [...row.channels].sort().join()))evidence.pop();
  const [r]=evidence;
  const verified=evidence.length===1&&r.status==='verified'&&!r.conflicts.length&&r.end===row.end&&Array.isArray(r.days);
  const days=verified?Array.from({length:31},(_,i)=>i+1).filter(i=>{
   const day=stamp(i);
   return (!r.start||r.start<=day)&&day<=r.end&&!row.excluded_dates?.includes(day)&&
    r.days.includes(new Date(day).getUTCDay());
  }):[];
  if(original.has(row.id)&&String(days)!==String(original.get(row.id)))throw Error('Calendario inconsistente '+row.id);
  const region=row.name.match(/Valdivia|Machalí|Puerto Varas|Valparaíso|Antofagasta|Concepción/)?.[0];
  const priority=essential.has(row.category)?1:region?2:3;
  const note=!verified?'Contrastar evidencia':!days.length?'Sin coincidencia antes del fin':
   String(row.days)!==String(r.days)?'Contrastar pauta con el emisor':
   row.manual696?'Revisar condiciones y frescura':'Confirmar reglas y disponibilidad';
  result.push({row,priority,region,days,note,from:days.length?stamp(days[0]-7):null});
 }
 return result.sort((a,b)=>(a.from||'9999').localeCompare(b.from||'9999')||a.priority-b.priority||
  a.row.end.localeCompare(b.row.end)||a.row.name.localeCompare(b.row.name,'es'));
}
function recovery(offers,research){
 const rows=januaryQueue(offers,research);
 const lines=['## Revalidación de enero · '+rows.length+' fichas de Banco de Chile','',
  'Solo planificación. Las fechas teóricas no habilitan compras. Para cada día D, comprobar entre D − 7 y D la ficha y el listado del emisor, vigencia, tarjetas, canal, topes, exclusiones y disponibilidad. La primera ventana corresponde solo al primer día teórico. No renovar ni enviar alertas por proyección.','',
  'Se ordena por apertura de la ventana. Dentro de cada fecha se priorizan salud, farmacias, alimentación, supermercado y transporte (P1), luego localidades regionales explícitas en el nombre (P2) y otras fichas (P3). Comprobar cobertura local antes de ofrecer el beneficio. Sin coincidencia se conserva el historial.','',
  '| Primera ventana | Prioridad | Ficha y fuente | Categoría | Fin anunciado | Días teóricos de enero | Control pendiente |','|---|---|---|---|---|---|---|'];
 for(const {row,priority,days,from,note} of rows)
  lines.push('| '+(from?from+' a '+stamp(days[0]):'—')+' | P'+priority+' | ['+row.name+']('+row.url+') | '+
   row.category+' | '+row.end+' | '+(days.join(', ')||'—')+' | '+note+' |');
 return lines;
}

module.exports=recovery;
module.exports.januaryQueue=januaryQueue;
module.exports.schedule=schedule;

// A check expires after seven days, even when the issuer lists a later end.
function calendar(offers){
 const rows=offers.filter(o=>o.bank==='Banco de Chile');
 const groups=new Map();
 for(const row of rows){
  const due=new Date(Date.parse(row.checked)+7*86400000).toISOString().slice(0,10);
  const action=row.end<'2027-01-01'?'Confirmar edición de diciembre. Exigir bases nuevas para enero.':'Confirmar continuidad y días de compra. Revisar otra vez dentro de D − 7.';
  const key=due+' | '+action;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
 }
 const lines=['## Banco de Chile · calendario de revalidación de '+rows.length+' fichas','',
  'El 21 de diciembre vence la revisión de 82 fichas y el 22 la de otras 37. El corte de frescura es el último día de la revisión vigente. Antes de esa fecha, verificar cada ficha con el emisor. Mantener las fechas explícitas y suspender la incorporación si falta respaldo. Estas fechas no programan consultas automáticas.','',
  '| Corte | Acción | Total | Fichas |','|---|---|---:|---|'];
 for(const [key,items] of [...groups].sort(([a],[b])=>a.localeCompare(b))){
  const names=items.map(o=>'['+o.name+']('+o.url+')').sort((a,b)=>a.localeCompare(b,'es'));
  for(let i=0;i<names.length;i+=5){
   const batch=names.slice(i,i+5);
   lines.push('| '+key+' | '+batch.length+' | '+batch.join(' · ')+' |');
  }
 }
 return lines;
}
module.exports.calendar=calendar;
