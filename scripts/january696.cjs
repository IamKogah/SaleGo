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
 if(o.status==='expired')return 'Vencida. Conservar historial.';
 if(o.conflicts.length)return 'En revisión. '+o.conflicts.join(' ');
 if(!o.end)return 'Sin fin de compra acreditado. No usar fechas de evento o canje.';
 if(o.merchant==='La Sociedad')return 'Alta de diciembre. Visa Infinite, $65.000 por mesa. Sin renovación.';
 const match=offers.find(x=>x.bank===o.bank&&o.sources.some(s=>s.url===x.url));
 if(match)return 'Ficha existente. '+(match.end>=first?'Sin fechas explícitas en enero. Revalidar antes de ampliarlas.':'No renovar sin evidencia.');
 const reason=[o.start?'Revisar representación técnica':'Falta inicio documentado'];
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
 lines.push('', 'De las '+offers.length+' fichas, '+count(offers,o=>o.end<first)+' vencen antes del 1 de enero, '+count(offers,o=>o.end>=first&&!jan(o))+' no tienen fechas aplicables en enero y '+count(offers,jan)+' sí las tienen. Las 27 fichas existentes de Banco de Chile sin fechas aplicables no son el mismo grupo que las 27 propuestas de Dot con fin en 2027. Solo coinciden La Calesa y Tomali’s.', '', '### Fechas habilitadas por el catálogo actual','',
 'Proyección sujeta a revisión de fuentes y a las condiciones de cada ficha. No garantiza disponibilidad en enero.','');
 for(const o of offers.filter(jan)){
  const days=Array.from({length:31},(_,i)=>i+1).filter(i=>ctx.applies(o,'2027-01-'+String(i).padStart(2,'0')));
  lines.push('- '+o.bank+' · ['+o.name+']('+o.url+') · '+(days.length===31?'todos los días':days.join(', '))+' · fin '+o.end);
 }
 lines.push('',...require('./recovery696.cjs')(offers));
 lines.push('','## Investigación de Dot','',
 'Fuente [RESEARCH.json](RESEARCH.json), PR #44 e99370d. Cada variante cuenta una vez. Estas cifras son evidencia documental y pueden coincidir con el catálogo. No se suman a las altas. Activas y futuras requieren rango de compra verificado que cruza enero. La columna de revisión agrupa estados pendientes y contradictorios. La ausencia de inicio se mide por separado.','',
 '| Banco | Evidencias | Activas hacia enero | Futuras de enero | Sin inicio con fin en 2027 | En revisión por estado | Vencidas al corte |',
 '|---|---:|---:|---:|---:|---:|---:|');
 for(const bank of banks){
  const rows=research.filter(o=>o.bank===bank);
  lines.push(table([bank,rows.length,count(rows,o=>covers(o)&&o.start<=cutoff),count(rows,o=>covers(o)&&o.start>cutoff),
   count(rows,o=>!o.start&&o.end>=first),count(rows,o=>['pending','contradictory'].includes(o.status)),count(rows,expired)]));
 }
 lines.push('','### Ventanas de compra documentadas que cruzan enero','');
 for(const o of research.filter(covers))
  lines.push('- '+o.bank+' · '+o.merchant+' · '+o.start+' a '+o.end+' · '+(o.start>cutoff?'futura':'activa')+(o.merchant==='Happy Point'?' · ya incluida, se conserva solo crédito':' · investigación'));
 lines.push('','## Banco de Chile · decisiones por variante','',
 'Las 51 evidencias de Dot incluyen dos variantes de Fabrics. El cruce conserva separadas las variantes de Temu en Tenpo. Solo La Sociedad se incorpora al catálogo.', '',
 '86 revisadas, 2 en cuarentena, 84 en catálogo. Faltan 16 para 100. No se cuentan como altas las renovaciones ni los registros de investigación. La Calesa y Tomali’s conservan su calendario de diciembre y requieren revisión dentro de siete días de la compra. iO mantiene el límite de diciembre sin ampliar la vigencia disputada.','',
 '| Comercio | Descuento | Canal | Fin registrado | Decisión |','|---|---|---|---|---|');
 for(const o of research.filter(o=>o.bank==='Banco de Chile'))
  lines.push(table(['['+o.merchant+']('+o.sources[0].url+')',o.discount||'—',(o.channels||[]).join(', '),o.end||'—',decision(o)]));
 return lines.join('\n')+'\n';
}
if(require.main===module)process.stdout.write(report());
module.exports={ctx,html,offers,holds,research,report};
