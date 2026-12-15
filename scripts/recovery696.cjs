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
function recovery(offers,research){
 const rows=schedule(offers,research);
 const lines=['## Revisión de las '+rows.length+' fichas originales de Banco de Chile','',
 'Las 25 fichas con días teóricos se ordenan por la primera fecha de revisión posible. Para cada día D, confirmar entre D − 7 y D la ficha y el listado del emisor, fechas, tarjetas, canal, topes, exclusiones y disponibilidad. Actualizar solo fechas comprobadas. La revisión del 15 de diciembre no sustituye este control. El Volcán añade domingos a la pauta teórica y mantiene su calendario habilitado de diciembre. Las dos sucursales de Don Teo vencen sin coincidencias.','',
 '| Ficha oficial | Última fecha habilitada | Fin | Días teóricos de enero | Primera revisión desde |',
 '|---|---|---|---|---|'];
 for(const {row,days,from} of rows)
  lines.push('| ['+row.name+']('+row.url+') | '+[...row.dates].sort().at(-1)+' | '+row.end+
   ' | '+(days.join(', ')||'Sin coincidencia')+' | '+(from||'—')+' |');
 return lines;
}
module.exports=recovery;
module.exports.schedule=schedule;
