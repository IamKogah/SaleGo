'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const d=require('../src/salego/discovery-core');
const o=(name,category)=>({offer:{id:name,name,category}});
test('Lo mejor de hoy no destaca salud ni dental, pero sí farmacias y el resto',()=>{
 const dental=o('Centro Odontológico Padre Mariano','Salud'),raro=o('Clínica Dental Sur','Otros'),pizza=o('Papa Johns','Gastronomía');
 assert.equal(d.highlight([dental,raro,pizza]),pizza);
 assert.equal(d.highlight([dental]),null);
 for(const n of ['Cineplanet','Cooperativa','Topitop'])assert.equal(d.isHealth(o(n,'Compras').offer),false);
 assert.equal(d.isHealth(o('Cruz Verde','Farmacias').offer),false);
});
test('Salud sigue en las listas del día',()=>{
 const items=[o('Clínica X','Salud'),o('Copec','Combustible')].map(x=>({...x,wallet:true}));
 assert.equal(d.scopeItems(items,'wallet').length,2);
});
test('El orden de las listas largas varía rubros, deja salud al final y no pierde ni repite fichas',()=>{
 const core=require('../src/salego/core'),rows=core.merged(require('../src/salego/catalog-data').dataset).filter(x=>core.eligible(x,'2026-12-27'));
 const out=d.showcase(rows,'2026-12-27'),today=out.filter(x=>core.availability(x,'2026-12-27').today);
 assert.equal(out.length,rows.length);assert.equal(new Set(out.map(x=>x.id)).size,rows.length);
 assert.deepEqual(out.slice(0,today.length),today);
 assert.ok(out.slice(0,9).every(x=>!d.isHealth(x)));
 assert.ok(new Set(out.slice(0,9).map(x=>x.category)).size>=6);
});
