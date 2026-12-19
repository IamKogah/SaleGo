const test=require('node:test'),assert=require('node:assert/strict');
const life=require('../site/lifecycle696.js');
const rows=require('../site/ofertas.json').filter(o=>o.id.startsWith('fin70-'));
test('Lote digital con respaldo, límites de revisión y sin ahorro automático',async()=>{
 const {current}=await import('../beta-access/integration.mjs');
 assert.deepEqual(rows.reduce((n,o)=>({...n,[o.bank]:(n[o.bank]||0)+1}),{}),{MACHBANK:6,Tenpo:6,'Mercado Pago':4});
 assert.deepEqual(new Set(rows.map(o=>o.id)),new Set(Object.keys(require('../data/fintech70.json').records)));
 assert.equal(current(rows,new Date('2026-12-19T15:00:00Z')).length,16);
 assert.equal(current(rows,new Date('2026-12-27T15:00:00Z')).length,0);
 for(const o of rows){
  assert.ok(o.manual696&&life.block(o));
  assert.equal(life.inWindow(o,'2026-12-27'),false);
  if(o.reward_kind==='cashback')assert.equal(current([{...o,reviewed_cashback:false}],new Date('2026-12-19T15:00:00Z')).length,0);
 }
 const gas=rows.filter(o=>o.name.startsWith('Gasconnect'));
 assert.equal(gas.length,2);
 assert.equal(gas.filter(o=>o.first_purchase).length,1);
 assert.ok(gas.every(o=>o.cap_clp===10000&&o.terms.includes('Magallanes')));
 assert.match(rows.find(o=>o.name==='Rappi Pro').terms,/automática/);
});
