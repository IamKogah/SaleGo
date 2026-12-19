const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
const body=html.split('// BEGIN SMART DISCOUNTS 69')[1].split('// END SMART DISCOUNTS 69')[0].replace(/^ \(pure calculation, no storage or network\)/,'');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(body,sandbox);
const calc=sandbox.smartDiscount69;
const base={kind:'additional',amount:'30000',prior:'6000',rate:'30',minimum:'7000',capMode:'confirmed',scope:'transaction',period:'purchase',cap:'9000',requiredPlan:'',userPlan:'',confirm:true};
const run=changes=>calc({...base,...changes});
test('descuento adicional sobre subtotal, no suma de porcentajes',()=>{const r=run({});assert.equal(r.base,24000);assert.equal(r.saving,7200);assert.equal(r.totalSaving,13200);assert.equal(r.final,16800)});
test('tope por compra',()=>{const r=run({amount:'50000',prior:'0'});assert.equal(r.saving,9000);assert.equal(r.final,41000)});
test('mínimo de compra no alcanzado',()=>assert.ok(run({amount:'10000',prior:'4000'}).reason));
test('plan distinto no elegible',()=>assert.ok(run({requiredPlan:'Travel Infinite',userPlan:'Travel Black'}).reason));
test('plan coincidente permite simular',()=>assert.equal(run({requiredPlan:'Travel Infinite',userPlan:'Travel Infinite'}).saving,7200));
test('sin confirmación no hay resultado',()=>assert.ok(run({confirm:false}).reason));
test('tope desconocido no significa ilimitado',()=>assert.ok(run({capMode:'unknown'}).reason));
test('saldo confirmado cero',()=>assert.equal(run({cap:'0'}).saving,0));
test('sin tope explícito, descuento directo',()=>assert.equal(run({kind:'direct',capMode:'unlimited',rate:'20'}).final,24000));
test('porcentaje decimal redondeado hacia abajo',()=>assert.equal(run({kind:'direct',amount:'10001',rate:'12.34',minimum:'0'}).saving,1234));
test('rechaza números no válidos y descuentos mayores a 100',()=>{for(const changes of [{amount:'1e6'},{prior:'30001'},{rate:'101'},{minimum:''},{cap:''},{amount:'-1'},{amount:'1000000001'},{rate:'NaN'}])assert.ok(run(changes).reason)});
test('no ahorra más que el subtotal',()=>assert.equal(run({rate:'100',capMode:'unlimited'}).final,0));
test('panel y protecciones de cálculo automático presentes',()=>{for(const s of ['smartDiscount69Form','return smartDiscountPanel69()+','if(selected?.reviewed69)','function compareEstimate(o,amount){\n if(o.reviewed69)','function assistantEstimate(o,budget){if(o.reviewed69)','function estimate63(o,budget){if(o.reviewed69||globalThis.lifecycle696?.block(o))return null'])assert.ok(html.includes(s),s)});
test('shared limits require an explicit scope and period, with zero allowed',()=>{
 for(const scope of ['account','holder','card']){
  assert.equal(run({scope,period:'monthly',cap:'1000'}).saving,1000);
  assert.equal(run({scope,period:'daily',cap:'0'}).saving,0);
  assert.ok(run({scope,period:''}).reason);
 }
 assert.ok(run({scope:''}).reason);
 assert.ok(run({scope:'mesa',period:'monthly'}).reason);
 assert.equal(run({scope:'mesa',period:'purchase'}).saving,7200);
});
