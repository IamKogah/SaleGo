const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../src/salego/core');
const ds=require('../src/salego/generated/catalog.json');
const brand=require('../src/salego/generated/brand.json');
const t='2026-12-22';
const promo={id:'example',name:'Comercio',bank:'Bci',category:'Gastronomía',discount:'20%',card:'Crédito',terms:'Condiciones',url:'https://example.com/',checked:t,start:'2026-12-01',end:'2026-12-31',days:[2]};
test('catálogo real y logos originales',()=>{
 assert.ok(ds.base.length>0);assert.ok(brand.dark.includes('<svg'));assert.ok(brand.light.includes('<svg'));
 for(const b of ['MACHBANK','Tenpo','Banco de Chile','Bci','BancoEstado'])assert.ok(brand.banks[b]);
 const rows=core.merged(ds);assert.equal(rows.length,new Set(rows.map(o=>o.id)).size);
});
test('no mostrar vencidas, desactualizadas o contradictorias',()=>{
 assert.equal(core.eligible(promo,t),true);
 for(const extra of [{end:'2026-12-21'},{checked:'2026-12-14'},{checked:'2026-12-23'},{status:'pending'},{id:'chile69-dunkin-dto'},{coupon_group:'x',usage_scope:'customer'}])assert.equal(core.eligible({...promo,...extra},t),false);
});
test('calendario chileno y exclusiones',()=>{
 assert.equal(core.availability(promo,t).today,true);
 assert.equal(core.availability({...promo,days:[3]},t).label,'Mañana');
 assert.equal(core.availability({...promo,excluded_dates:[t]},t).today,false);
 assert.equal(core.availability({...promo,days:undefined},t).label,'Confirma día');
 assert.equal(core.availability({...promo,days:undefined,dates:[t]},t).today,true);
 assert.equal(core.availability({...promo,hours:[{start:'18:00',end:'20:00'}]},t).label,'Horario limitado');
});
test('ranking no convierte devolución, hasta ni variable en porcentaje exacto',()=>{
 assert.equal(core.percent(promo),20);
 assert.equal(core.percent({...promo,discount:'Hasta 20%'}),null);
 assert.equal(core.percent({...promo,reward_kind:'cashback'}),null);
 assert.equal(core.percent({...promo,discount_kind:'variable_percent'}),null);
 assert.deepEqual(core.coupon({...promo,discount:'Hasta 20%'}),{prefix:'Hasta ',amount:'20%',label:'Descuento'});
});
test('búsqueda normalizada y filtros combinables',()=>{
 const filters={q:'gastronomia',bank:'Bci',categories:['Gastronomía'],mine:true,banks:['Bci'],ranking:true,onlyToday:true,card:'credito'};
 assert.equal(core.select([promo],filters,t).length,1);
 assert.equal(core.select([promo],{...filters,banks:[]},t).length,0);
});
test('locales por vínculo oficial exacto, sin inferir sucursales por nombre',()=>{
 assert.equal(core.locations(promo,[{benefitSource:'https://example.com',address:'A'},{name:promo.name,address:'B'}]).length,1);
});

const health = require('../scripts/check-catalog.cjs');
const healthData = base => ({build:'prueba',base,itau:[],tenpo:[]});
test('diagnóstico separa fichas visibles, futuras y disponibles hoy',()=>{
 const future={...promo,id:'future',start:'2026-12-24',days:[4]};
 const invalid={...promo,id:'future-review',checked:'2026-12-23'};
 const expired={...promo,id:'expired',end:'2026-12-21'};
 const report=health.catalogReport(healthData([promo,future,invalid,expired]),t);
 assert.equal(report.raw,4);
 assert.equal(report.visible,2);
 assert.equal(report.availableToday,1);
 assert.equal(report.hidden,2);
 assert.equal(report.invalidOrFutureReview,1);
 assert.equal(report.latestReview,t);
 assert.equal(report.banks[0].visible,2);
 assert.equal(report.state,'available');
});
test('diagnóstico anticipa el agotamiento sin adelantar futuras revisiones',()=>{
 const old={...promo,checked:'2026-12-19'};
 const futureReview={...promo,id:'future-review',checked:'2026-12-26'};
 const report=health.catalogReport(healthData([old,futureReview]),'2026-12-25');
 assert.equal(report.visible,1);
 assert.equal(report.invalidOrFutureReview,1);
 assert.equal(report.latestReview,'2026-12-19');
 assert.equal(report.state,'at-risk');
 assert.deepEqual(report.projection.map(d=>[d.date,d.visible]),[['2026-12-26',1],['2026-12-27',0],['2027-01-01',0]]);
});
test('diagnóstico bloquea un catálogo sin beneficios visibles y no modifica registros',()=>{
 const data=healthData([{...promo,checked:'2026-12-19'}]);
 const original=JSON.stringify(data);
 const report=health.catalogReport(data,'2026-12-27');
 assert.equal(report.visible,0);
 assert.equal(report.state,'blocked');
 assert.equal(JSON.stringify(data),original);
 assert.equal(health.catalogReport(healthData([]),t).state,'blocked');
});
test('diagnóstico valida la estructura, el día y opciones de simulación',()=>{
 assert.throws(()=>health.catalogReport({},t),/Snapshot inválido/);
 assert.throws(()=>health.catalogReport(healthData([]),'2026-02-30'),/Fecha inválida/);
 assert.throws(()=>health.parseArgs(['--date=2026-12-01','--date=2026-12-02']),/Solo se admite/);
 assert.throws(()=>health.parseArgs(['--bad']),/Opción no reconocida/);
 assert.deepEqual(health.parseArgs(['--date=2026-12-25','--strict','--json']),{date:'2026-12-25',simulated:true,json:true,strict:true,help:false});
});

const reviewBatch = require('../src/salego/reviews-2026-12-25.json');
test('revalidación oficial solo en el corte documentado y sobre fichas exactas',()=>{
 const before=core.merged(ds,'2026-12-24'), after=core.merged(ds,'2026-12-25');
 assert.equal(reviewBatch.entries.length,31);
 assert.equal(new Set(reviewBatch.entries.map(r=>r.id)).size,31);
 for(const r of reviewBatch.entries){
   const old=ds.base.find(o=>o.id===r.id);
   assert.deepEqual(old,r.expected);
   assert.equal(before.find(o=>o.id===r.id).checked,old.checked);
   const updated=after.find(o=>o.id===r.id);
   assert.equal(updated.checked,reviewBatch.reviewedOn);
   assert.equal(core.eligible(updated,'2026-12-25'),true);
   assert.equal(updated.discount,old.discount);
   assert.equal(updated.card,old.card);
   assert.deepEqual(updated.days,old.days);
   assert.deepEqual(updated.channels,old.channels);
   assert.equal(updated.terms,old.terms);
   assert.equal(updated.url,old.url);
   assert.ok(updated.end<=old.end);
 }
});
test('revalidación no sobreescribe fichas modificadas ni revisiones más recientes',()=>{
 const old=reviewBatch.entries[0].expected;
 for(const changed of [{...old,terms:'Condiciones modificadas'},{...old,checked:'2026-12-26'},{...old,private:true},{...old,days:[5]}]){
   assert.deepEqual(core.merged(healthData([changed]),'2026-12-26')[0],changed);
 }
 assert.equal(core.merged(healthData([{...old}]),'2026-12-25')[0].checked,'2026-12-25');
 assert.equal(old.checked,'2026-12-15');
});
test('revisión Banco de Chile conserva calendario restrictivo y no publica canales ambiguos',()=>{
 const byId=Object.fromEntries(core.merged(ds,'2026-12-25').map(o=>[o.id,o]));
 const fete=byId['chile69-la-fete'];
 assert.equal(fete.end,'2026-12-30');
 assert.deepEqual(fete.dates,['2026-12-28']);
 assert.equal(core.availability(fete,'2026-12-28').today,true);
 assert.equal(core.availability(fete,'2026-12-29').today,false);
 assert.equal(core.eligible(fete,'2026-12-31'),false);
 assert.deepEqual(byId['chile69-juan-maestro'].channels,['presencial']);
 assert.deepEqual(byId['chile69-tommy-beans'].channels,['presencial']);
 assert.equal(core.availability(byId['chile69-dominos-pizza'],'2026-12-29').today,true);
 assert.equal(core.availability(byId['chile69-doggis'],'2026-12-30').today,true);
});
test('revalidación no prorroga promociones en enero',()=>{
 const rows=core.merged(ds,'2027-01-01');
 for(const r of reviewBatch.entries)assert.equal(core.eligible(rows.find(o=>o.id===r.id),'2027-01-01'),false);
});

const secondBatch = require('../src/salego/reviews-2026-12-25-b.json');
test('segunda revisión oficial reactiva 21 fichas base y suplementos sin cambiar sus condiciones',()=>{
 const all=[...ds.base,...ds.itau,...ds.tenpo];
 const before=core.merged(ds,'2026-12-24'), after=core.merged(ds,'2026-12-25');
 assert.equal(secondBatch.entries.length,21);
 assert.equal(new Set([...reviewBatch.entries,...secondBatch.entries].map(r=>r.id)).size,52);
 for(const r of secondBatch.entries){
   const old=all.find(o=>o.id===r.id);
   assert.deepEqual(old,r.expected);
   assert.equal(before.find(o=>o.id===r.id).checked,old.checked);
   const updated=after.find(o=>o.id===r.id);
   assert.deepEqual(updated,{...old,checked:'2026-12-25'});
   assert.equal(core.eligible(updated,'2026-12-25'),true);
 }
});
test('BancoEstado conserva exclusividad Rutpay, días especiales y tope de campaña',()=>{
 const byId=Object.fromEntries(core.merged(ds,'2026-12-25').map(o=>[o.id,o]));
 const ahumada=byId['multi696-202'],rutpay=byId['multi696-203'];
 assert.equal(core.availability(ahumada,'2026-12-30').today,false);
 assert.equal(core.availability(rutpay,'2026-12-30').today,true);
 assert.equal(core.availability(ahumada,'2026-12-31').today,true);
 assert.equal(core.eligible(byId['multi696-248'],'2026-12-28'),false);
 assert.match(byId['multi696-200'].card,/exclusivamente por Rutpay/);
 assert.match(byId['multi696-247'].card,/excepto CuentaRUT/);
 assert.equal(core.availability(byId['multi696-245'],'2026-12-29').today,true);
});
test('Itaú respeta exclusión 31/12, vigencias de 2027 y próxima revisión obligatoria',()=>{
 const rows=core.merged(ds,'2027-01-01');
 const byId=Object.fromEntries(rows.map(o=>[o.id,o]));
 assert.equal(secondBatch.entries.filter(r=>r.expected.bank==='Itaú').length,11);
 for(const r of secondBatch.entries.filter(r=>r.expected.bank==='Itaú')){
   const o=byId[r.id];
   assert.equal(core.eligible(o,'2027-01-01'),true);
   assert.equal(core.eligible(o,'2027-01-02'),false);
 }
 assert.equal(core.availability(byId['itau-ficha-4104bc6bbbd0c0d28bee'],'2026-12-31').today,false);
 assert.equal(core.availability(byId['itau-ficha-58ce83dc822dbb005556'],'2026-12-31').today,false);
 assert.equal(core.availability(byId['itau673-unno-underwea'],'2027-01-01').today,true);
});
test('segunda revisión no altera deduplicación ni reemplaza suplemento modificado',()=>{
 const old=secondBatch.entries.find(r=>r.id==='itau-ficha-4104bc6bbbd0c0d28bee').expected;
 const changed={...old,terms:old.terms+' Cambio de fuente.'};
 const data={base:[],itau:[changed],tenpo:[]};
 assert.deepEqual(core.merged(data,'2026-12-25'),[changed]);
 assert.equal(core.merged({base:[old],itau:[old],tenpo:[]},'2026-12-25').length,1);
});

const thirdBatch = require('../src/salego/reviews-2026-12-25-c.json');
test('tercera revisión conserva seis fichas exactas y no duplica lotes anteriores',()=>{
 const all=[...ds.base,...ds.itau,...ds.tenpo];
 const before=core.merged(ds,'2026-12-24'), after=core.merged(ds,'2026-12-25');
 assert.equal(thirdBatch.entries.length,6);
 assert.equal(new Set([...reviewBatch.entries,...secondBatch.entries,...thirdBatch.entries].map(r=>r.id)).size,58);
 assert.equal(thirdBatch.entries.filter(r=>r.expected.bank==='Itaú').length,5);
 for(const r of thirdBatch.entries){
   const old=all.find(o=>o.id===r.id);
   assert.deepEqual(old,r.expected);
   assert.equal(before.find(o=>o.id===r.id).checked,old.checked);
   const updated=after.find(o=>o.id===r.id);
   assert.deepEqual(updated,{...old,checked:'2026-12-25'});
   assert.equal(core.eligible(updated,'2026-12-25'),true);
   assert.equal(core.eligible(updated,'2027-01-01'),true);
   assert.equal(core.eligible(updated,'2027-01-02'),false);
 }
});
test('tercera revisión preserva calendario, topes, crédito y la naturaleza de cuotas',()=>{
 const byId=Object.fromEntries(core.merged(ds,'2026-12-25').map(o=>[o.id,o]));
 const puppies=byId['itau696-puppies-and-kittens'], wanting=byId['itau696-wanting-chile'], tineco=byId['reg70-8bdd63d282341a'];
 assert.equal(core.availability(puppies,'2026-12-26').today,true);
 assert.equal(core.availability(puppies,'2026-12-25').today,false);
 assert.equal(puppies.cap_clp,13000);
 assert.equal(puppies.cap_period,'purchase');
 assert.deepEqual(wanting.card_types,['Crédito']);
 assert.equal(core.availability(wanting,'2026-12-30').today,true);
 assert.equal(core.availability(wanting,'2026-12-29').today,false);
 assert.equal(core.availability(byId['itau696-rhenania'],'2027-01-01').today,true);
 assert.equal(core.percent(tineco),null);
 assert.equal(core.coupon(tineco).label,'Cuotas sin interés');
 assert.equal(core.availability(tineco,'2026-12-25').today,false);
});
test('tercera revisión no sobreescribe fichas modificadas',()=>{
 for(const r of thirdBatch.entries){
   const changed={...r.expected,terms:r.expected.terms+' Cambio de fuente.'};
   assert.deepEqual(core.merged(healthData([changed]),'2026-12-25'),[changed]);
 }
});

const fourthBatch = require('../src/salego/reviews-2026-12-25-d.json');
const mobileAdditions = require('../src/salego/offers-2026-12-25.json');
const combined = require('../src/salego/catalog-data');
test('cuarta revisión conserva condiciones de 19 fichas existentes, sin prorrogarlas',()=>{
 const all=[...ds.base,...ds.itau,...ds.tenpo];
 assert.equal(fourthBatch.entries.length,19);
 assert.equal(new Set([...reviewBatch.entries,...secondBatch.entries,...thirdBatch.entries,...fourthBatch.entries].map(r=>r.id)).size,77);
 const before=core.merged(ds,'2026-12-24'), after=core.merged(ds,'2026-12-25');
 for(const r of fourthBatch.entries){
   const old=all.find(o=>o.id===r.id);
   assert.deepEqual(old,r.expected);
   assert.equal(before.find(o=>o.id===r.id).checked,old.checked);
   const updated=after.find(o=>o.id===r.id);
   assert.deepEqual(updated,{...old,...r.changes,...(old.commercial_start===null&&r.changes?.dates?{start:'2026-12-25'}:{}),checked:'2026-12-25'});
   assert.ok(core.eligible(updated,'2026-12-25'));
   assert.equal(core.eligible(updated,'2027-01-01'),false);
 }
 assert.equal(fourthBatch.entries.filter(r=>r.expected.bank==='Scotiabank').length,14);
 assert.equal(fourthBatch.entries.filter(r=>r.expected.bank==='Banco Falabella').length,5);
});
test('calendarios de Falabella y límites de Scotiabank se mantienen restrictivos',()=>{
 const byId=Object.fromEntries(core.merged(ds,'2026-12-25').map(o=>[o.id,o]));
 const ahumada=byId['multi696-212'], sushi=byId['multi696-213'], kento=byId['multi696-311'];
 assert.deepEqual(ahumada.dates,['2026-12-26','2026-12-27','2026-12-28']);
 assert.equal(core.availability(ahumada,'2026-12-26').today,true);
 assert.equal(core.availability(ahumada,'2026-12-29').today,false);
 assert.equal(core.availability(sushi,'2026-12-26').today,true);
 assert.equal(core.availability(byId['multi696-290'],'2026-12-29').today,true);
 assert.equal(core.availability(byId['multi696-291'],'2026-12-28').today,true);
 assert.equal(core.availability(kento,'2026-12-31').today,true);
 assert.equal(core.percent(kento),null);
 assert.match(byId['multi696-185'].terms,/un uso de cupón mensual por cliente titular/i);
 assert.deepEqual(byId['multi696-185'].channels,['online']);
 assert.equal(byId['multi696-185'].cap_clp,20000);
});
test('12 nuevas fichas de 2027 aparecen tanto en el catálogo móvil como en diagnóstico',()=>{
 const ds2=combined.withMobileOffers(ds), rows=core.merged(ds2,'2026-12-25');
 assert.equal(mobileAdditions.entries.length,12);
 assert.equal(ds2.base.length,ds.base.length+12);
 assert.deepEqual(ds2.base.slice(0,ds.base.length),ds.base);
 assert.equal(ds2.hash,ds.hash);
 assert.equal(rows.length,new Set(rows.map(o=>o.id)).size);
 for(const o of mobileAdditions.entries){
   assert.equal(rows.filter(r=>r.id===o.id).length,1);
   assert.equal(core.eligible(o,'2026-12-24'),false);
   assert.equal(core.eligible(o,'2026-12-25'),true);
   assert.equal(core.eligible(o,'2027-01-01'),true);
   assert.equal(core.eligible(o,'2027-01-02'),false);
 }
 const report=health.catalogReport(ds2,'2026-12-25');
 const old=health.catalogReport(ds,'2026-12-25');
 assert.equal(report.raw,old.raw+12);
 assert.equal(report.visible,old.visible+12);
 assert.equal(report.projection[2].visible,old.projection[2].visible+12);
});
test('campaña AMEX mantiene locales separados, fechas regionales y ambigüedad del tope',()=>{
 const rows=mobileAdditions.entries.filter(o=>o.bank==='Santander');
 assert.equal(rows.length,11);
 assert.equal(rows.filter(o=>o.end==='2027-02-28').length,7);
 assert.equal(rows.filter(o=>o.end==='2027-05-31').length,4);
 for(const o of rows){
   assert.equal(o.discount,'50%');assert.deepEqual(o.channels,['presencial']);
   assert.equal(o.cap_clp,undefined);
   assert.match(o.card,/American Express/);
   assert.match(o.terms,/sin sumar topes/);
   assert.equal(o.geography.branches.length,1);
 }
 assert.equal(core.availability(rows.find(o=>o.name==='KATŌ'),'2027-01-01').today,true);
 assert.equal(core.availability(rows.find(o=>o.name==='Vinolia'),'2027-01-01').today,false);
 const ek=mobileAdditions.entries.find(o=>o.bank==='Banco Falabella');
 assert.equal(ek.commercial_start_verified,false);
 assert.match(ek.terms,/5\.000 tickets/);
 assert.equal(ek.cap_clp,undefined);
 assert.deepEqual(ek.channels,['online']);
});
test('al sincronizar, fuentes existentes ganan y no se aceptan adiciones sin evidencia',()=>{
 const first=mobileAdditions.entries[0], renamed={...first,id:'sync-example',name:' VINOLIA '};
 const snapshot=healthData([renamed]);
 const batch={...mobileAdditions,entries:[first,{...mobileAdditions.entries[1],evidence:[]},{...mobileAdditions.entries[2],checked:'2026-12-24'},{...mobileAdditions.entries[3],url:'http://example.com',evidence:['http://example.com']}]};
 const effective=combined.withMobileOffers(snapshot,batch);
 assert.deepEqual(effective.base,[renamed]);
 assert.deepEqual(snapshot.base,[renamed]);
});

test('la fecha observada avanza solo cuando el inicio comercial sigue desconocido',()=>{
 const rows=core.merged(ds,'2026-12-25'), byId=Object.fromEntries(rows.map(o=>[o.id,o]));
 for(const id of ['multi696-212','multi696-290','multi696-291','multi696-311']){
   assert.equal(byId[id].commercial_start,null);
   assert.equal(byId[id].start,byId[id].checked);
   assert.equal(byId[id].end,'2026-12-31');
   assert.ok(byId[id].dates.every(d=>d>=byId[id].checked&&d<=byId[id].end));
 }
 assert.equal(byId['multi696-213'].start,'2026-12-01');
 const unknown=fourthBatch.entries.find(r=>r.id==='multi696-212').expected;
 for(const altered of [{...unknown,commercial_start:'2026-12-01'},{...unknown,dates:['2026-12-27']},{...unknown,start:'2026-12-01'}]){
   assert.deepEqual(core.merged(healthData([altered]),'2026-12-25'),[altered]);
 }
});


const fifthBatch = require('../src/salego/reviews-2026-12-25-e.json');
const januaryAdditions = require('../src/salego/offers-2026-12-25-b.json');
test('quinta revisión conserva Piwén, añade exclusiones y no extiende campaña',()=>{
 const r=fifthBatch.entries[0], old=ds.base.find(o=>o.id===r.id);
 assert.deepEqual(old,r.expected);
 assert.equal(new Set([...reviewBatch.entries,...secondBatch.entries,...thirdBatch.entries,...fourthBatch.entries,...fifthBatch.entries].map(r=>r.id)).size,78);
 const updated=core.merged(ds,'2026-12-25').find(o=>o.id===r.id);
 assert.equal(core.merged(ds,'2026-12-24').find(o=>o.id===r.id).checked,old.checked);
 assert.equal(updated.start,'2026-12-25');
 assert.equal(updated.end,old.end);
 assert.equal(updated.discount,'25%');
 assert.ok(updated.terms.startsWith(old.terms+' '));
 assert.match(updated.terms,/peluche Many/);
 assert.equal(core.availability(updated,'2026-12-30').today,true);
 assert.equal(core.availability(updated,'2026-12-31').today,false);
 assert.equal(core.eligible(updated,'2027-01-01'),true);
 assert.equal(core.eligible(updated,'2027-01-02'),false);
 assert.deepEqual(core.merged(healthData([{...old,terms:old.terms+' Cambio'}]),'2026-12-25'),[{...old,terms:old.terms+' Cambio'}]);
});
test('el catálogo efectivo incorpora los dos lotes sin alterar el snapshot ni duplicar ID',()=>{
 const initial=combined.withMobileOffers(ds), effective=combined.withMobileOffers(initial,januaryAdditions);
 const rows=core.merged(effective,'2026-12-25');
 assert.equal(januaryAdditions.entries.length,5);
 assert.equal(effective.base.length,ds.base.length+17);
 assert.deepEqual(effective.base.slice(0,ds.base.length),ds.base);
 assert.equal(effective.hash,ds.hash);
 assert.equal(rows.length,new Set(rows.map(o=>o.id)).size);
 for(const o of januaryAdditions.entries){
   assert.equal(rows.filter(r=>r.id===o.id).length,1);
   assert.equal(core.eligible(o,'2026-12-24'),false);
   assert.equal(core.eligible(o,'2026-12-25'),true);
   assert.equal(core.eligible(o,'2027-01-01'),o.id!=='mob70-chile-natura');
   assert.equal(core.eligible(o,'2027-01-02'),false);
 }
 const report=health.catalogReport(effective,'2026-12-25'), prev=health.catalogReport(initial,'2026-12-25');
 assert.equal(report.raw,prev.raw+5);
 assert.equal(report.visible,prev.visible+5);
 assert.equal(report.projection[2].visible,prev.projection[2].visible+4);
 assert.equal(combined.withMobileOffers(effective,januaryAdditions).base.length,effective.base.length);
});
test('nuevas fichas no presentan precio especial o suscripción como ahorro calculable',()=>{
 const byId=Object.fromEntries(januaryAdditions.entries.map(o=>[o.id,o]));
 const samsung=byId['mob70-security-samsung'], tinta=byId['mob70-security-tinta'], liquo=byId['mob70-itau-liquo'], herreria=byId['mob70-security-la-herreria'], natura=byId['mob70-chile-natura'];
 assert.equal(core.percent(samsung),null);
 assert.match(samsung.terms,/no indica porcentaje/);
 assert.equal(core.percent(tinta),null);
 assert.match(tinta.terms,/primer mes/);
 assert.equal(liquo.cap_clp,100000);
 assert.equal(liquo.cap_period,'purchase');
 assert.equal(core.availability(liquo,'2026-12-26').today,true);
 assert.equal(core.availability(liquo,'2026-12-27').today,false);
 assert.equal(core.availability(herreria,'2026-12-30').today,true);
 assert.equal(core.availability(herreria,'2026-12-28').today,false);
 assert.equal(core.availability(natura,'2026-12-29').today,true);
 assert.equal(core.eligible(natura,'2027-01-01'),false);
});

const sixthBatch = require('../src/salego/reviews-2026-12-25-f.json');
const essentialsAdditions = require('../src/salego/offers-2026-12-25-c.json');
test('MX-09 revisa diez fichas sin duplicar ni extender vigencias comerciales',()=>{
 const all=[...reviewBatch.entries,...secondBatch.entries,...thirdBatch.entries,...fourthBatch.entries,...fifthBatch.entries,...sixthBatch.entries];
 assert.equal(all.length,88);
 assert.equal(new Set(all.map(r=>r.id)).size,88);
 const prev=core.merged(ds,'2026-12-24'), now=core.merged(ds,'2026-12-25');
 for (const r of sixthBatch.entries){
   const old=prev.find(o=>o.id===r.id), fresh=now.find(o=>o.id===r.id);
   assert.deepEqual(old,r.expected);
   assert.equal(fresh.checked,'2026-12-25');
   for (const k of ['end','discount','bank','card','channels','days']) assert.deepEqual(fresh[k],old[k],r.id+' '+k);
   assert.ok(fresh.terms.startsWith(old.terms));
   assert.equal(core.eligible(fresh,'2027-01-01'),old.end>='2027-01-01');
   assert.equal(core.eligible(fresh,'2027-01-02'),false);
   const changed={...old,terms:old.terms+' Cambio de fuente.'};
   assert.deepEqual(core.merged(healthData([changed]),'2026-12-25'),[changed]);
 }
});
test('MX-09 distingue calendario observado, condiciones de farmacia y combustible de diciembre',()=>{
 const byId=Object.fromEntries(core.merged(ds,'2026-12-25').map(o=>[o.id,o]));
 assert.equal(core.availability(byId['multi696-227'],'2026-12-30').today,true);
 assert.equal(core.availability(byId['multi696-230'],'2027-01-01').today,true);
 assert.equal(core.availability(byId['multi696-224'],'2026-12-28').today,true);
 assert.match(byId['multi696-224'].discount,/25%/);
 assert.match(byId['multi696-224'].terms,/No aplicar el hasta 40%/);
 for (const id of ['multi696-259','multi696-260']){
   assert.equal(byId[id].commercial_start,null);
   assert.equal(core.availability(byId[id],'2026-12-31').today,true);
   assert.equal(core.availability(byId[id],'2027-01-01').today,false);
 }
 assert.equal(core.availability(byId['mach696-copec-credito'],'2026-12-26').today,true);
 assert.match(byId['mach696-copec-credito'].terms,/93, 95, 97 o diésel/);
 assert.equal(core.eligible(byId['mach696-copec-credito'],'2027-01-01'),false);
});
test('MX-09 integra dos fichas nuevas, una de enero y otra de día único en diciembre',()=>{
 const prev=combined.withMobileOffers(combined.withMobileOffers(ds),januaryAdditions), effective=combined.withMobileOffers(prev,essentialsAdditions);
 assert.equal(effective.base.length,ds.base.length+19);
 assert.deepEqual(effective.base.slice(0,ds.base.length),ds.base);
 assert.equal(effective.hash,ds.hash);
 const all=core.merged(effective,'2026-12-25');
 assert.equal(all.length,new Set(all.map(o=>o.id)).size);
 assert.equal(combined.withMobileOffers(effective,essentialsAdditions).base.length,effective.base.length);
 const [tika,copec]=essentialsAdditions.entries;
 for (const o of [tika,copec]){
   assert.equal(all.filter(r=>r.id===o.id).length,1);
   assert.equal(core.eligible(o,'2026-12-24'),false);
   assert.equal(core.eligible(o,'2026-12-25'),true);
   assert.equal(core.eligible(o,'2027-01-02'),false);
 }
 assert.equal(tika.commercial_start,null);
 assert.equal(core.availability(tika,'2027-01-01').today,true);
 assert.match(tika.terms,/BCHILETIKA/);
 assert.equal(core.availability(copec,'2026-12-28').today,false);
 assert.equal(core.availability(copec,'2026-12-29').today,true);
 assert.equal(core.eligible(copec,'2026-12-30'),false);
 assert.equal(core.percent(copec),null);
 assert.equal(copec.clp_per_litre,100);
 const report=health.catalogReport(effective,'2026-12-25'), before=health.catalogReport(prev,'2026-12-25');
 assert.equal(report.raw,before.raw+2);
 assert.equal(report.visible,before.visible+2);
 assert.equal(report.projection[2].visible,before.projection[2].visible+1);
});
