// Evidence for review only. This module is never loaded by the public catalog.
const lifecycle=require('../site/lifecycle696.js');
const windowOf=o=>({start:o.start,end:o.end});
function conditions(research){
 const get=(bank,merchant)=>{
  const rows=research.filter(r=>r.bank===bank&&r.merchant===merchant&&r.status==='verified'&&!r.conflicts.length);
  if(rows.length!==1)throw Error('Revisar fuentes de '+merchant);
  return rows[0];
 };
 const jumbo=get('Scotiabank','Jumbo');
 const fuel=get('Scotiabank','Combustible — tarjeta asociada a plan nuevo');
 const supermarket=get('Scotiabank','Primera compra en supermercados — tarjeta nueva');
 const travel=get('Itaú','Refugio El Molle — Hotel Boutique');
 const mobility=get('Itaú','E-Mobility');
 const december={start:'2026-12-01',end:'2026-12-31'};
 return [
  {...jumbo,windows:{purchase:windowOf(jumbo),enrollment:{start:'2026-12-14',end:'2026-12-20'},cashback:{note:'hasta 30 días hábiles'}},
   note:'Fondo de $15.000.000 y tres topes mensuales distintos según tarjeta. Confirmar inscripción y producto.'},
  {...fuel,windows:{purchase:windowOf(fuel),contract:december,cashback:{note:'posterior, sin día confirmado'}},note:'Requiere plan nuevo y combustible elegible.'},
  {...supermarket,windows:{purchase:windowOf(supermarket),issue:december,cashback:{note:'sin día confirmado'}},note:'Solo primera compra elegible en supermercado.'},
  {...travel,windows:{stay:{days:travel.days}},note:'No trasladar los días de estadía a la reserva. Falta separar anticipo y saldo.'},
  {...mobility,rates:mobility.channels.flatMap(channel=>[
   {channel,product:'Accesorios y seguridad',percent:25},
   {channel,product:'Bicicletas ADO, scooters NIU y carritos Navee',percent:20}
  ]),note:'Sin pauta de compra confirmada. Excluir Polisport y despacho. No acumular.'}
 ];
}

const decisions={
 'Tottus — despacho gratis Elite edición Tottus':'Exige nivel Elite, mínimo final, cobertura y exclusiones por producto y evento. No habilitar como descuento general.',
 'Cabify — aeropuerto RM':'Confirmar distribución del tope entre viajes y el período del resumen.',
 'Krossbar — Factoría Italia':'Falta modelar los días festivos y el horario de 13 a 17 h.',
 'Equipaje de bodega LATAM Pass — WorldMember Santander':'Beneficio de viaje condicionado a tarjeta y elegibilidad del vuelo, sin días de compra.',
 ...Object.fromEntries(['Seguro Catastrófico de Salud','Seguro Oncológico','Seguro Accidentes con Urgencias Médicas','Seguro de Viaje Scotia Travel — contratación web'].map(name=>[name,'Verificar elegibilidad y contratación del seguro antes de ofrecerlo.'])),
 'Streat Burger':'Sin inicio confirmado. Controlar dos cupones semanales por persona.',
 'Piegari':'Sin inicio ni periodicidad del tope confirmados.',
 'Yadō by Asia':'Sin inicio ni periodicidad del tope confirmados.',
 'Café Wake Up':'Sin inicio ni periodicidad del tope confirmados.',
 'Cantina Varas':'Sin inicio confirmado. Separar CMR 40% y débito 30% de la oferta Itaú.',
 'De Barrio':'Sin inicio confirmado. Distinguir CMR 40% y débito 30%.',
 'Sodimac — Oportunidades Únicas':'Confirmar artículos, canal y tasa por producto.',
 'Cruz Verde — jueves Scotiabank':'Verificar afiliación, productos y cantidades elegibles.',
 'Seguro Vacaciones Seguras — Santander':'Solo prima única y contratación por clientes elegibles. No corresponde a fechas de viaje.',
 'Tottus — Oportunidades Únicas':'Faltan productos, tasa por artículo y disponibilidad.',
 'Copec — App Copec':'Tarifa por litro según tarjeta. Requiere boleta y control de uso semanal.',
 'Shell — App Shell':'Tarifa por litro, límite de litros y usos, fondo sujeto a disponibilidad.',
 'PedidosYa — diciembre Scotia':'Requiere cupón, verificación de tarjeta, fondo y usos por titular y mes.',
 'Cosecha del Mar':'Falta confirmar alcance del tope mensual. Solo tarjeta física y locales indicados.',
 'Cotelé Parrilladas':'Periodicidad del tope desconocida.',
 'Shell — miércoles CMR':'Exige CMR en la app, litros por carga y cupones mensuales por tarjeta.',
 'Turbus — miércoles':'Restricciones por servicio, tipo de pasaje y canal.',
 'Whoosh — Región Metropolitana':'Falta comprobar región y viajes consumidos.',
 'Papa Johns — martes Falabella':'Solo web. Sin inicio documentado ni renovación.'
};
function report(research,offers=[]){
 const reviews=conditions(research);
 const lines=['## Smart Conditions · revisión multibanco','',
  'Estas fichas siguen fuera del catálogo, el comparador y las alertas. La fecha de abono, estadía, inscripción o canje no amplía la compra. Las campañas que terminan en diciembre se mantienen sin renovación.','',
  '| Banco y fuente | Fin documentado | Condiciones por comprobar |','|---|---|---|'];
 const candidates=research.filter(r=>['Santander','Scotiabank','Banco Falabella'].includes(r.bank)&&r.status==='verified'&&!offers.some(o=>o.manual696&&o.bank===r.bank&&o.name===r.merchant));
 for(const o of candidates.sort((a,b)=>b.end.localeCompare(a.end))){
  const rule=reviews.find(r=>r.bank===o.bank&&r.merchant===o.merchant);
  const reason=rule?[...lifecycle.eventLabels(rule),rule.note].join(' · '):decisions[o.merchant];
  if(!reason)throw Error('Evaluación pendiente de '+o.merchant);
  const issuer=o.sources.find(s=>s.url.includes('scotiabank.cl'))||o.sources[0];
  lines.push('| '+o.bank+' · ['+o.merchant+']('+issuer.url+') | '+o.end+' | '+reason+' |');
 }
 lines.push('','### Condiciones especiales que siguen en revisión','');
 for(const r of reviews.filter(r=>r.bank==='Itaú')){
  const parts=lifecycle.eventLabels(r);
  for(const v of r.rates||[])parts.push(v.product+' · '+v.channel+' · '+lifecycle.rateFor(r,v.product,v.channel)+'%');
  lines.push('- '+r.merchant+' · '+parts.join(' / ')+'. '+r.note);
 }
 lines.push('- AMEX sigue en revisión para los seis restaurantes por discrepancias entre cuenta, tarjeta y período. No multiplicar el tope por local.',
  '- Melt Pizzas sigue en revisión por discrepancias de vigencia y de tope por cliente o compra en Cencosud. No confundir con Santander.',
  '- Survip requiere validar rutas y cupón web para $3.000 fijos. Transprint Patagonia requiere aislar el segundo pago presencial. Ninguna se incorpora.','');
 return lines;
}
module.exports={conditions,report};
