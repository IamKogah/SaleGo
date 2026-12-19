const test=require('node:test');
const assert=require('node:assert/strict');
const {empty,summarize}=require('../site/ahorro.js');
const row={id:'x',category:'Súper',date:'2026-12-31',amount:3000,paid:9000,estimate:4000};
test('El presupuesto usa el pago neto y no vuelve a descontar el ahorro',()=>{
 const db=empty();
 db.entries=[row,{...row,id:'b',estimate:null,amount:1000,paid:5000}];
 db.budgets=[{id:'a',category:'Súper',month:'2026-12',limit:12000}];
 const t=summarize(db,[],'2026-12');
 assert.deepEqual([t.paid,t.saved,t.estimate,t.paired,t.count],[14000,4000,4000,3000,1]);
 assert.equal(t.groups[0].paid-t.groups[0].limit,2000);
});
test('Año nuevo, presupuestos sin movimientos y registros eliminados',()=>{
 const db=empty();
 db.entries=[row,{...row,id:'b',date:'2027-01-01',deletedAt:'2027-01-02'}];
 db.budgets=[{id:'a',category:'Farmacias',month:'2027-01',limit:20000}];
 const t=summarize(db,[],'2027-01');
 assert.equal(t.groups.length,1);
 assert.equal(t.groups[0].limit,20000);
 assert.equal(t.saved,0);
 assert.equal(summarize(db,[],'2026-12').groups[0].limit,null);
});
test('El historial anterior no inventa gastos ni entra en la comparación',()=>{
 const db=empty();
 db.entries=[row,{...row,id:'z',paid:-1},{...row,id:'f',amount:0.7}];
 const legacy=[{date:'2026-12-05',name:'Café',amount:500,id:'old'}];
 const t=summarize(db,legacy,'2026-12');
 assert.deepEqual([t.paid,t.saved,t.paired,t.missing],[9000,3500,3000,1]);
 assert.equal(t.groups[1].category,'Sin categoría');
 assert.equal(t.groups[1].rows[0].paid,null);
 assert.equal(legacy[0].paid,undefined);
});
test('El módulo de ahorro se instala y se puede recuperar sin conexión',()=>{
 const sw=require('node:fs').readFileSync(require.resolve('../site/sw.js'),'utf8');
 assert.match(sw,/const ASSETS=\[.*'\.\/ahorro\.js'/);
 assert.match(sw,/const allowed=\[.*'ahorro\.js'/);
});
test('El saldo resta pagos netos y no suma los descuentos otra vez',()=>{
 const {financialMonth}=require('../site/ahorro.js');
 const db=empty();
 db.entries=[row];
 db.incomes=[{id:'a',date:'2026-12-01',amount:20000},{id:'b',date:'2027-01-01',amount:4000},
  {id:'c',date:'2026-12-05',amount:1000,deletedAt:'2026-12-06'},{id:'d',date:'2026-12-06',amount:-5}];
 const t=financialMonth(db,[{id:'old',date:'2026-12-02',amount:500}],'2026-12');
 assert.deepEqual([t.income,t.paid,t.saved,t.balance],[20000,9000,3500,11000]);
 assert.equal(financialMonth(db,[],'2027-01').balance,4000);
 delete db.incomes;
 assert.equal(financialMonth(db,[],'2026-12').balance,-9000);
});
