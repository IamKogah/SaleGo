// Review schedule only. Never remove a dates allowlist from a real offer.
function recovery(offers){
 const rows=offers.filter(o=>o.bank==='Banco de Chile'&&o.end>='2027-01-01'&&o.dates&&o.checked==='2026-12-14');
 const lines=['## Revisión de las '+rows.length+' fichas originales de Banco de Chile','',
 'Todas tienen fechas explícitas de diciembre. El primer día compatible con la pauta semanal solo sirve para planificar la revisión bancaria. Para habilitarlo se necesita confirmar la vigencia, el canal, las restricciones y la fecha dentro de los siete días anteriores. Ambas sucursales de Don Teo terminan el 1 de enero sin un día compatible.','',
 '| Ficha oficial | Última fecha habilitada | Fin | Primer día a contrastar | Revisar desde |',
 '|---|---|---|---|---|'];
 for(const row of rows){
  const stamp=i=>new Date(Date.UTC(2027,0,i)).toISOString().slice(0,10);
  const day=Array.from({length:31},(_,i)=>i+1).find(i=>stamp(i)<=row.end&&stamp(i)>=row.start&&
   row.days.includes(new Date(stamp(i)).getUTCDay())&&!row.excluded_dates?.includes(stamp(i)));
  lines.push('| ['+row.name+']('+row.url+') | '+[...row.dates].sort().at(-1)+' | '+row.end+
   ' | '+(day?stamp(day):'Sin coincidencia')+' | '+(day?stamp(day-7):'—')+' |');
 }
 return lines;
}
module.exports=recovery;
