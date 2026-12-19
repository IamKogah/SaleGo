const test=require('node:test');
const assert=require('node:assert/strict');
const c=require('../site/cartola.js'),a=require('../site/ahorro.js');
const parse=s=>c.parse(c.csv(s),'2026-12-19');
test('Pesos, fechas chilenas y montos inválidos',()=>{
 for(const [s,n] of [['$ 1.200.000',1200000],['$ 1.200,00',1200],['CLP -2,500.00',-2500],['(10.000)',-10000],['800-',-800],['10,50',null],['USD 20',null],['1.2.3',null]])assert.equal(c.pesos(s),n);
 assert.equal(c.day('29/02/24'),'2024-02-29');
 assert.equal(c.day('31/02/2026'),null);
 assert.equal(c.day('2026-01-02 15:22:11'),'2026-01-02');
});
test('Separadores, glosas con comillas y saldos que no cuentan como ingresos',()=>{
 const r=parse('Cartola;cuenta\nFecha;Descripción;Cargos;Abonos;Saldo\n01/12/2026;"Jumbo; Ñuñoa";$ 30.000;;120.000\n02/12/2026;Sueldo;;50.000;170.000\n03/12/2026;Saldo final;;170000;\n04/12/2026;Revisar;100;100;\n25/12/2026;Futuro;100;0;');
 assert.deepEqual(r.items.map(x=>[x.kind,x.amount,x.category]),[['expense',30000,'Súper'],['income',50000,'Otros']]);
 assert.equal(r.skipped,3);
 assert.throws(()=>parse('Fecha;Descripción;Monto USD;Monto\n01/12/2026;Compra;3;2000'));
});
test('Cartola firmada, traspasos y positivos sin dirección quedan en revisión',()=>{
 const {items}=parse('Fecha,Glosa,Monto\n2026-12-01,Transf propia,-500\n2026-12-01,Transferencia,500\n2026-12-02,Copec,-9000\n2026-12-03,Cargo,300\n2026-12-03,Sueldo,450000');
 const review=c.review(items,a.empty());
 assert.deepEqual(review.map(x=>x.include),[false,false,true,false,true]);
 assert.match(review[0].reason,/propia/);
 assert.equal(review[2].category,'Combustible');
 assert.equal(c.review(items,a.empty(),true).some(x=>x.include),false);
});
test('Encabezados alternativos y moneda por fila',()=>{
 const {items}=parse('RELEASE_DATE;TRANSACTION_TYPE;NET_CREDIT_AMOUNT;NET_DEBIT_AMOUNT;CURRENCY_ID\n01-12-2026;Pago;0;-3000;CLP\n01-12-2026;Pago;0;-100;USD');
 assert.equal(items.length,1);
 assert.equal(items[0].amount,3000);
});
test('Una sola escritura, duplicados entre orígenes, deshacer y registros previos',()=>{
 const original=a.empty(),now='2026-12-19T15:00:00Z';
 original.entries.push({id:'old',date:'2026-12-01',paid:2000,amount:500,name:'Otro',category:'Súper'});
 const {items}=parse('Fecha;Detalle;Cargo;Abono\n01-12-26;Jumbo;2000;\n02-12-26;Sueldo;;50000\n03-12-26;Farmacia;1000;\n03-12-26;Farmacia;1000;');
 const rows=c.review(items,original);
 assert.deepEqual(rows.map(x=>x.include),[false,true,true,false]);
 let seq=0;
 const next=c.append(original,rows.filter(x=>x.include),'batch',now,()=>String(++seq));
 assert.equal(original.entries.length,1);
 assert.equal(c.review(items,next).filter(x=>x.include).length,0);
 const t=a.financialMonth(next,[],'2026-12');
 assert.deepEqual([t.balance,t.saved,t.paid],[47000,500,3000]);
 const back=c.undo(next,'batch',now);
 assert.equal(a.financialMonth(back,[],'2026-12').balance,-2000);
 assert.equal(back.incomes[0].name,undefined);
 assert.equal(c.review(items,back)[1].include,true);
});
