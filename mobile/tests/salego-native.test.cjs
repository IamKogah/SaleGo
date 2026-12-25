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
