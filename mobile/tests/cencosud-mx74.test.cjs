'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const batch=require('../src/salego/offers-2026-12-27.json'),core=require('../src/salego/core'),logos=require('../src/salego/bank-logos.json');
const rows=batch.entries;
test('Cencosud: fuente oficial, fecha de término escrita y tope o aviso',()=>{
 assert.equal(rows.length,75);
 for(const o of rows){assert.equal(o.bank,'Cencosud');assert.match(o.url,/^https:\/\/www\.tarjetacencosud\.cl\//);assert.ok(o.end==='2026-12-31'||o.id.endsWith('smart-fit'));if(o.discount.includes('%'))assert.match(o.terms,/[Tt]ope/);}
 assert.ok(logos.Cencosud);
});
test('Cencosud: nada sigue vigente en enero salvo lo que tiene fecha',()=>{
 assert.deepEqual(rows.filter(o=>core.eligible(o,'2027-01-01')).map(o=>o.name),['Smart Fit']);
});
test('Cencosud: los porcentajes sobre arancel o copago no compiten en el ranking y Black se avisa',()=>{
 for(const o of rows.filter(o=>o.category==='Salud'))assert.equal(core.percent(o),null);
 for(const o of rows.filter(o=>/Black/.test(o.card)))assert.match(o.name,/— Black$/);
});
