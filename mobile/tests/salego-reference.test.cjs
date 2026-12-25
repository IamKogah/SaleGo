const {test}=require('node:test');
const assert=require('node:assert/strict');
const c=require('../src/salego/screens-core');
const date='2026-12-22';
const promo={id:'p',name:'P',bank:'Bci',category:'Otros',discount:'20%',card:'Crédito',terms:'Condiciones',url:'https://example.com',checked:date,start:date,end:'2026-12-31',days:[2]};
const config={kind:'direct',amount:'20000',prior:'0',rate:'20',minimum:'0',capMode:'confirmed',scope:'transaction',period:'purchase',cap:'3000',confirm:true};
test('simulador con tope confirmado',()=>assert.deepEqual(c.smartDiscount69(config),{base:20000,prior:0,saving:3000,totalSaving:3000,final:17000}));
test('sin tope confirmado o sin condiciones no calcula',()=>{
 assert.ok(c.smartDiscount69({...config,capMode:'unknown'}).reason);assert.ok(c.smartDiscount69({...config,confirm:false}).reason);
 assert.ok(c.smartDiscount69({...config,minimum:'25000'}).reason);
});
test('descuento adicional sobre subtotal, no sobre precio original',()=>{
 const r=c.smartDiscount69({...config,kind:'additional',prior:'5000',capMode:'unlimited'});
 assert.equal(r.saving,3000);assert.equal(r.totalSaving,8000);assert.equal(r.final,12000);
});
test('presupuesto y resumen descuentan ahorros una sola vez; conserva registros anteriores',()=>{
 const r=c.summarize([{id:'a',name:'a',date,amount:3000,paid:17000,estimate:4000,category:'Súper'},{id:'legacy',name:'b',date,amount:1000}], [{month:'2026-12',category:'Súper',limit:50000}], [{date,amount:50000}], '2026-12');
 assert.equal(r.paid,17000);assert.equal(r.saved,4000);assert.equal(r.balance,33000);assert.equal(r.missing,1);assert.equal(r.groups[0].limit,50000);assert.equal(r.estimate,4000);
});
test('planes excluyen vencidas, días incorrectos y registros no elegidos',()=>{
 assert.equal(c.planChoices([promo],['p'],date,date).length,1);
 assert.equal(c.planChoices([promo],['p'],'2026-12-23',date).length,0);
 assert.equal(c.planChoices([promo],[],date,date).length,0);
});
test('favoritos no eliminan vencidos y hoy prioriza disponibilidad real',()=>{
 const expired={...promo,id:'old',end:'2026-12-20'},tomorrow={...promo,id:'tomorrow',name:'A',days:[3]};
 const result=c.favoriteOrder([expired,tomorrow,promo],'today',date);
 assert.equal(result[0].id,'p');assert.equal(result.length,3);assert.equal(result[2].id,'old');
});
test('datos anteriores sin extra y migración de mes',()=>{
 assert.deepEqual(c.cleanExtra(null,date),{plans:[],budgets:[],incomes:[],name:'',feedback:'',interests:[]});
 assert.equal(c.monthShift('2026-12',1),'2027-01');
 assert.equal(c.validDate('2026-02-29'),false);
});
