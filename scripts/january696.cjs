// Run with node scripts/january696.cjs. Read only, using the app's calendar.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const json=file=>JSON.parse(read(file));
const lifecycle=require('../site/lifecycle696.js');
const html=read('site/index.html');
const cutoff='2026-12-15',first='2027-01-01',last='2027-01-31';
const offers=['ofertas','itau_expansion','tenpo_59'].flatMap(f=>json('site/'+f+'.json'));
const research=json('docs/control-center/RESEARCH.json').records;
const holds=json('data/quarantine695.json');
const ctx=vm.createContext({lifecycle696:lifecycle});
for(const start of ['const date=','const applies=','function next('])
 vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),ctx);
ctx.applies=vm.runInContext('applies',ctx);
const banks=[...new Set([...offers,...research].map(o=>o.bank))].sort((a,b)=>a.localeCompare(b,'es'));
const count=(rows,fn)=>rows.filter(fn).length;
const jan=o=>!holds[o.id]&&!o.day_unknown59&&ctx.next(o,first,last);
const active=o=>lifecycle.inWindow(o,cutoff);
const future=o=>lifecycle.classify(o,cutoff)==='future';
const expired=o=>o.end<cutoff;
const covers=o=>o.status==='verified'&&o.start&&o.start<=last&&o.end>=first;
const table=items=>'| '+items.join(' | ')+' |';
function decision(o){
 if(o.merchant==='Piwén')return 'Misma ficha. Contraste bancario y comercial. Revalidar desde el 30/12.';
 if(o.merchant==='Dunkin’')return 'Cuarentena. Se identificó la edición 2026, pero el legal del comercio es de 2025. Falta confirmar canje.';
 if(o.merchant==='Bioparque Buinzoo')return 'Cuarentena. El canal de venta físico no coincide. No habilitar solo por disponibilidad web.';
 if(o.merchant==='Survip')return 'Pendiente. Descuento fijo de $3.000 con mecanismo de cupón web y rutas restringidas. No convertir en porcentaje.';
 if(o.merchant==='Transprint Patagonia')return 'Reserva pendiente. Solo aplica al pagar presencialmente la segunda parte de la reserva.';
 if(o.merchant.startsWith('Don Teo'))return 'Sin días compatibles antes del vencimiento.';
 if(o.merchant==='iO')return 'Misma ficha. Los dos emisores confirman fin en 2027. Sin fechas habilitadas en enero.';
 if(o.status==='expired')return 'Vencida. Conservar historial.';
 if(o.conflicts.length)return 'En revisión. '+o.conflicts.join(' ');
 if(!o.end)return 'Sin fin de compra acreditado. No usar fechas de evento o canje.';
 if(o.merchant==='La Sociedad')return 'Alta de diciembre. Visa Infinite, $65.000 por mesa. Sin renovación.';
 const match=offers.find(x=>x.bank===o.bank&&o.sources.some(s=>s.url===x.url));
 if(match?.manual696)return 'Alta. Confirmar condiciones y días dentro de D−7 antes de habilitar enero.';
 if(match?.commercial_start===null)return 'Continuidad acreditada. Inicio desconocido. Fechas revisadas hasta '+match.dates.at(-1)+'. Revalidar enero.';
 if(match)return 'Ficha existente. '+(match.end>=first?'Sin fechas explícitas en enero. Revalidar antes de ampliarlas.':'No renovar sin evidencia.');
 const reason=[o.start||o.restrictions.includes('Vigencia observada')?'Revisar representación técnica':'Falta inicio o confirmación expresa de campaña ya activa'];
 if(o.cap_clp==null)reason.push('tope no informado');
 if(o.cap_period)reason.push('tope '+o.cap_period);
 else if(o.cap_clp)reason.push('periodicidad del tope sin confirmar');
 if(o.merchant.includes('Justo'))reason.push('validar cupón y límite compartido');
 if(o.merchant.includes('Gama Mobility'))reason.push('solo crédito y tarifa base');
 return reason.join(', ')+'.';
}
function report(){
 const lines=['# SaleGo 6.9.6 · Enero de 2027','',
 'Corte del 15 de diciembre de 2026 en Santiago. Proyección del catálogo de staging sin renovaciones. Una fecha final por sí sola no habilita compras.','',
 '## Catálogo por banco','',
 'Activas y futuras se refieren a la ventana de compra al corte. Renovación cuenta las activas que terminan antes de enero. Sin fechas cuenta las que llegan a enero sin un día habilitado. Vencidas se mide al 1 de enero. Las columnas se superponen.','',
 '| Banco | Fichas | Activas | Futuras | Renovación | Sin fechas | Vencidas al 1/1 | Aplicables en enero |',
 '|---|---:|---:|---:|---:|---:|---:|---:|'];
 for(const bank of banks){
  const rows=offers.filter(o=>o.bank===bank);
  lines.push(table([bank,rows.length,count(rows,active),count(rows,future),count(rows,o=>active(o)&&o.end<first),
   count(rows,o=>o.end>=first&&o.start<=last&&!jan(o)),count(rows,o=>o.end<first),count(rows,jan)]));
 }
 lines.push('', 'De las '+offers.length+' fichas, '+count(offers,o=>o.end<first)+' vencen antes del 1 de enero, '+count(offers,o=>o.end>=first&&!jan(o))+' no tienen fechas aplicables en enero y '+count(offers,jan)+' sí las tienen. Las 70 sin fechas incluyen Farmex web, Mandala, Transfer Win, quince variantes Justo, ocho continuidades del Sprint 08 y las 27 originales, Green Lab, ProwashGo, iO y las 14 altas de Banco de Chile del Sprint 05.', '', '### Fechas habilitadas por el catálogo actual','',
 'Proyección sujeta a revisión de fuentes y a las condiciones de cada ficha. No garantiza disponibilidad en enero.','');
 for(const o of offers.filter(jan)){
  const days=Array.from({length:31},(_,i)=>i+1).filter(i=>ctx.applies(o,'2027-01-'+String(i).padStart(2,'0')));
  lines.push('- '+o.bank+' · ['+o.name+']('+o.url+') · '+(days.length===31?'todos los días':days.join(', '))+' · fin '+o.end);
 }
 lines.push('','### Simulación de enero día por día','',
  'Todas las promociones aplicables son de Itaú. Se cuentan fichas por fecha antes de personalizar por tarjeta y saldo mensual.','',
  '| Día | Disponibles | Comercios |','|---|---:|---|');
 for(let i=1;i<=31;i++){
  const day='2027-01-'+String(i).padStart(2,'0');
  const names=offers.filter(o=>!holds[o.id]&&!o.day_unknown59&&ctx.applies(o,day)).map(o=>o.name.trim());
  lines.push(table([day,names.length,names.join(', ')]));
 }
 lines.push('',...require('./recovery696.cjs').calendar(offers),'',...require('./recovery696.cjs')(offers,research));
 lines.push('','## Investigación de Dot','',
 'Fuente [RESEARCH.json](RESEARCH.json), PR #44 70e6f0e. Cada variante cuenta una vez. Estas cifras son evidencia documental y pueden coincidir con el catálogo. No se suman a las altas. Las columnas de investigación agrupan rangos documentados que cruzan enero. Pueden corresponder a servicios o estadías y no habilitan por sí solos la compra. La columna de revisión agrupa estados pendientes y contradictorios. La ausencia de inicio se mide por separado.','',
 '| Banco | Evidencias | Activas hacia enero | Futuras de enero | Sin inicio con fin en 2027 | En revisión por estado | Vencidas al corte |',
 '|---|---:|---:|---:|---:|---:|---:|');
 for(const bank of banks){
  const rows=research.filter(o=>o.bank===bank);
  lines.push(table([bank,rows.length,count(rows,o=>covers(o)&&o.start<=cutoff),count(rows,o=>covers(o)&&o.start>cutoff),
   count(rows,o=>!o.start&&o.end>=first),count(rows,o=>['pending','contradictory'].includes(o.status)),count(rows,expired)]));
 }
 lines.push('','### Vigencias documentadas que cruzan enero','');
 for(const o of research.filter(covers))
  lines.push('- '+o.bank+' · '+o.merchant+' · '+o.start+' a '+o.end+' · '+(o.start>cutoff?'futura':'activa')+(o.merchant==='Happy Point'?' · ya incluida, se conserva solo crédito':offers.some(x=>x.url===o.sources[0].url&&x.bank===o.bank)?' · en catálogo':' · solo investigación'));
 lines.push('','### Itaú · Sprint 06','',
  'Se revisaron 15 propuestas normales y cinco especiales. Se incorporaron 13 normales y una especial. Se conservó una sola ficha para cada campaña con varias tarjetas y un tope común. Los 11 restaurantes exigen consumo en el local, aviso al pedir la cuenta y saldo mensual confirmado por titular. Se excluyen la propina y la acumulación.','',
  '| Comercio y fuente | Tarjeta | Decisión y condiciones |','|---|---|---|');
 const pending=new Map([
  ['Fogón Austral','Faltan los días especiales excluidos. Tampoco cubre menú de almuerzo ni happy hour.'],
  ['Refugio El Molle — Hotel Boutique','Domingo a jueves corresponde a estadía. Requiere anticipo del 50%, tarjeta física y distinción entre tarifa base y saldo.'],
  ['E-Mobility','Separar 25% para accesorios y seguridad de 20% para las categorías de vehículos indicadas. Sin día de compra específico.'],
  ['Casa Check — inspección de vivienda','El 30% se aplica sobre el neto. La tarifa mínima de 1,6 UF más IVA requiere separar impuestos y cargos.'],
  ['SkinFit — Experiencia Signature','El miércoles corresponde a atención. Falta la periodicidad de los $40.000 y hay discrepancia sobre Gift Cards.']
 ]);
 for(const r of research.filter(x=>x.bank==='Itaú'&&x.restrictions.startsWith('Sprint 04'))){
  const row=offers.find(o=>o.bank===r.bank&&o.url===r.sources[0].url);
  const decision=row?'Alta. '+row.discount+' · '+row.terms:'En revisión. '+pending.get(r.merchant);
  lines.push(table(['['+r.merchant+']('+r.sources[0].url+')',r.cards,decision]));
 }
 lines.push('','### Condiciones multibanco','',
  'Sprint 05 añade Viña Santa Cruz solo para tours y experiencias seleccionados, de martes a jueves, con reserva cuando corresponda. El tope desconocido bloquea el cálculo. Ágape Restobar exige Legend. Viceverza, Nikkei 419 y Cantina Montt exigen Mastercard Black o Visa Signature. Los cuatro restaurantes tienen tope mensual de $100.000 por titular, sin propinas ni acumulación. Cantina Montt excluye el 31/12/2026.','',
  'Refugia Chiloé permanece en investigación. Wellness Relax exige tres noches como mínimo, reserva por el portal del banco y crédito Legend o Black (Mastercard Black o Visa Signature) emitido en Chile. Full Experience ofrece 20% y Half Board 15%. No acumulable. Exclusiones del 18/12/2026 al 11/01/2027 y del 04 al 08/02/2027, inclusive. No hay días de compra confirmados. No se habilitan alertas ni cálculos.','',
  'En los cinco restaurantes del Sprint 04, Itaú requiere consumo presencial, confirmación de condiciones y saldo mensual por titular. Se excluyen propinas y acumulación. Fuente Peruana admite crédito Blue, Gold o Platinum y débito, con exclusión de Condell, Business y Rappi Card. Otto de los lunes admite crédito Legend o Black y un tope de $20.000. La promoción de los martes termina en diciembre. Los otros cuatro restaurantes incorporados tienen un tope de $100.000 por titular y mes. No se suman saldos entre comercios.','',
  ...require('./rewards696.cjs').report(research),
  '## Sprint 08 · Diciembre sin renovación','',
  '50 variantes de compra directa, incluidas 30 del preflight y ocho continuidades de Banco de Chile. Diecinueve tienen inicio comercial desconocido. La verificación del 15/12 solo respalda la ventana operativa hasta el 22/12. Revalidar antes de ofrecer días posteriores. La fecha final contractual no amplía la frescura. No hay cálculo automático ni envío push para estas fichas.','',
  '| Banco | Ficha y fuente | Canal | Fin anunciado |','|---|---|---|---|',
  ...offers.filter(o=>o.manual696&&o.id!=="multi696-230"&&Number(o.id.split("-")[1])>=185&&Number(o.id.split("-")[1])<280).map(o=>table([o.bank,'['+o.name+']('+o.url+')',o.channels.join(', '),o.end])),'',
  'Ahumada Falabella incorpora la web de medicamentos tras el contraste del Sprint 10. Excluye billeteras y teléfono. Sakura solo admite crédito CMR, sin teléfono. Se separan los calendarios de Ahumada BancoEstado. El cupón mensual de Scotiabank no se multiplica por tienda.','',
  '## Sprints 10 y 12 · Justo y variantes de diciembre','',
  '[BCHJUSTO26](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/justo) permite hasta dos usos por cliente, restaurante y mes en doce marcas expresas. Las cinco nuevas son Relativo, Sushi Home, Pizzería Roma, Hocha y Happy Gelato. Sin contador para Inagi, Don Sushito y Tataki. Los $8.000 carecen de ámbito confirmado en las quince variantes. Sin cálculo, saldo ni alertas. Revalidar código, canal, tasa, tope y elegibilidad desde el 25/12 para la primera fecha teórica de enero.','',
  '| Banco | Ficha y fuente | Descuento | Fin anunciado |','|---|---|---|---|',
  ...offers.filter(o=>o.coupon_group||o.manual696&&Number(o.id.split('-')[1])>=290&&Number(o.id.split('-')[1])<=305).map(o=>table([o.bank,'['+o.name+']('+o.url+')',o.discount,o.end])),'',
  'La Sureña permanece pendiente. La tasa y los días de noviembre no acreditan continuidad. Las cuatro variantes CMR Days cuentan con fuente comercial y carecen de contraste bancario. No trasladar condiciones entre campañas.','',
  '## Sprint 12 · Revalidación comercial','',
  'Revisar desde el 25/12 las cinco altas Justo, Mandala presencial de lunes a sábado de 17 a 22 h y Farmex Banco de Chile exclusivamente web. No sumar los cupones CHILE10 y CHILE15. Tendencias Gourmet vence en diciembre. Farmex Itaú queda pendiente por días y productos. Las cuotas de Fresa Solar no son descuento. Tololo Beach sigue en cuarentena.','',
  '## Sprint 11 · Validación final','',
  'Tololo Beach queda en cuarentena para Legend y Business por las diferencias de horario y de sucursal. Se retiran los lunes 4, 11, 18 y 25 de enero. Tololo Beef mantiene sus lunes. Beef y Trattoria Di Torlaschi incorporan Business sin duplicar la ficha ni el saldo. No se habilita el 31/12 para Trattoria. Coya conserva solo sus productos previos.','',
  'Transfer Win se limita a la compra presencial en Gran Concepción. El listado no basta para habilitar el canal web. No se presume fecha de traslado. Piwén conserva una ficha con la evidencia consolidada y requiere revalidación desde el 30/12 para el 06/01. El cupón Travel es para la web.','',
  'Tottus 6% los lunes, Búho Chile con botón MACHBANK y Kento Gourmet terminan en diciembre. No habilitar enero por el convenio general Tottus.','',
  ...require('./conditions696.cjs').report(research,offers),
  '## Banco de Chile · decisiones por variante','',
 'Las evidencias de Dot incluyen dos variantes de Fabrics. El cruce conserva separadas las variantes de Temu en Tenpo. La Sociedad se mantiene en diciembre. Green Lab y ProwashGo acreditan continuidad en las transcripciones bancarias de Dot. Se conserva el inicio comercial desconocido, se usa la verificación como límite operativo inferior y se exigen días explícitos dentro de siete días. Los topes no informados permanecen desconocidos.', '',
 'Sprint 10 mantiene ambas cuarentenas y suma diez variantes Justo a las 108 fichas del Sprint 08. En el Sprint 07 había 100 en catálogo. Las 100 tienen un día aplicable entre el 15 y el 22 de diciembre. El día 15 aplican 45. Se incorporan nueve restaurantes de reglas simples, La Barquera y Marliz con tope por mesa, S-Sur, Hertz y la reserva Experiencia Domo. No se cuentan como altas las renovaciones ni los registros de investigación. La Calesa y Tomali’s conservan su calendario de diciembre y requieren revisión dentro de siete días de la compra. iO conserva su ID y su fin se actualiza al 31/12/2027 tras comprobar las dos fuentes bancarias.','',
 '| Comercio | Descuento | Canal | Fin registrado | Decisión |','|---|---|---|---|---|');
 for(const o of research.filter(o=>o.bank==='Banco de Chile'))
  lines.push(table(['['+o.merchant+']('+o.sources[0].url+')',o.discount||'—',(o.channels||[]).join(', '),o.end||'—',decision(o)]));
 return lines.join('\n')+'\n';
}
if(require.main===module)process.stdout.write(report());
module.exports={ctx,html,offers,holds,research,report};
