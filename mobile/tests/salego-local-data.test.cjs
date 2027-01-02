const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const s=require('../src/salego/statement-core'),n=require('../src/salego/nearby-core'),core=require('../src/salego/core'),screens=require('../src/salego/screens-core');
const sync=require('../scripts/sync-cartola.cjs');
const {dataset}=require('../src/salego/catalog-data');
const today='2026-12-26',bytes=v=>new Uint8Array(Buffer.from(v));
let seq=0;const id=()=>'x'+(++seq);
const source=path.join(__dirname,'../../site/cartola.js');
test('MX-37 el lector de la app es el mismo de la web',{skip:!fs.existsSync(source)},()=>{for(const [name,text] of Object.entries(sync.outputs()))assert.equal(fs.readFileSync(path.join(sync.target,name),'utf8').replace(/\r\n/g,'\n'),text,name)});
test('MX-37 texto UTF-8, con marca inicial y windows-1252',()=>{
 assert.equal(s.decode(bytes('Descripción ñ € 😀')),'Descripción ñ € 😀');
 assert.equal(s.decode(new Uint8Array([0xef,0xbb,0xbf,65])),'A');
 assert.equal(s.decode(new Uint8Array([0x44,0x65,0x73,0x63,0x72,0x69,0x70,0x63,0x69,0xf3,0x6e,0x20,0x80])),'Descripción €');
 assert.equal(s.kind('Cartola Diciembre.PDF'),'pdf');assert.equal(s.kind('foto.jpg'),null);assert.equal(s.kind('viejo.xls'),null);
});
test('MX-37 anota ingresos y gastos, evita duplicados y se puede deshacer',async()=>{
 const csv='Fecha;Descripción;Cargo;Abono\n01/12/2026;Jumbo;30.000;\n02/12/2026;Sueldo;;650.000\n03/12/2026;Transferencia a Ana;10.000;\n04/12/2026;Pago 123456789;5.000;\n31/12/2026;Futuro;1;';
 const read=await s.readTable('csv',bytes(csv),today);assert.equal(read.items.length,4);assert.equal(read.skipped,1);
 const rows=s.review(read,[{id:'a',name:'Súper',amount:0,paid:5000,date:'2026-12-04'}],[],false);
 assert.deepEqual(rows.map(x=>x.include),[true,true,false,false]);assert.equal(rows[3].duplicate,true);assert.ok(!rows[3].name.includes('123456789'));
 assert.deepEqual(s.totals(rows),{count:2,income:650000,expense:30000});
 const made=s.records(rows,'lote',id);
 const entries=screens.cleanEntries(JSON.parse(JSON.stringify(made.entries))),incomes=screens.cleanExtra({incomes:made.incomes},today).incomes;
 assert.equal(entries[0].category,'Súper');assert.equal(entries[0].amount,0);
 const month=screens.summarize(entries,[],incomes,'2026-12');assert.equal(month.balance,620000);assert.equal(month.saved,0);
 assert.deepEqual(s.batches(entries,incomes),[{id:'lote',count:2,income:650000,expense:30000,from:'2026-12-01',to:'2026-12-02'}]);
 const edited=screens.revisePurchase(entries[0],{name:'Jumbo',date:'2026-12-01',paid:'29000',saved:'1000',category:'Súper'},today);assert.equal(edited.batchId,'lote');
 assert.equal(s.without([edited],'lote').length,0);
 assert.deepEqual(s.review(read,entries,incomes,false).map(x=>x.duplicate),[true,true,false,false]);
});
test('MX-37 PDF: tabla reconocida y todo queda por revisar',()=>{
 const line=(y,...cells)=>cells.map(([x,v])=>({x,y,s:v,width:v.length*5}));
 const page=[...line(700,[40,'Fecha'],[120,'Descripción'],[330,'Cargos'],[430,'Abonos']),...line(680,[40,'05/12/2026'],[120,'Farmacia Ahumada'],[330,'8.990']),...line(660,[40,'06/12/2026'],[120,'Sueldo'],[430,'500.000'])];
 const read=s.readPages([page],today);assert.deepEqual(read.items.map(x=>[x.kind,x.amount,x.category]),[['expense',8990,'Farmacias'],['income',500000,'Otros']]);
 assert.ok(s.review(read,[],[],true).every(x=>!x.include));assert.throws(()=>s.readPages([[]],today));
});
test('MX-37 mapa: solo fichas vigentes con local comprobado',()=>{
 const live=core.merged(dataset,today).filter(o=>core.eligible(o,today)),rows=n.available(live,dataset.locales,today);assert.ok(rows.length>100);
 assert.equal(n.available(live.map(o=>({...o,url:'https://otra.cl/'})),dataset.locales,today).length,0);
 const f={query:'',region:'',commune:'',offerId:'',mine:false,onlyToday:false,radius:0,banks:[],cards:[]};
 const all=n.places(rows,f,today,null);assert.equal(new Set(all.map(x=>x.key)).size,all.length);
 const here={lat:-33.4372,lon:-70.6506},near=n.places(rows,{...f,radius:3},today,here);
 assert.ok(near.length&&near.every((x,i)=>x.km<=3&&(!i||near[i-1].km<=x.km)));
 const found=n.places(rows,{...f,query:'ñuñoa'},today,null);
 assert.ok(found.length&&found.every(x=>core.norm(x.commune+x.address+x.name).includes('nunoa')));
 assert.equal(n.places(rows,{...f,mine:true},today,null).length,0);
 const mapped=all.filter(x=>x.lat!==null),wide=n.clusters(mapped,n.fit(mapped)),town=n.clusters(mapped,n.SANTIAGO);
 assert.ok(wide.length<=60&&town.length>1);
 assert.equal(wide.reduce((t,c)=>t+c.places.length,0),mapped.length);
 assert.deepEqual(n.start(all,null,false),n.SANTIAGO);assert.equal(n.distanceLabel(.25),'a 250 m');assert.equal(n.distanceLabel(2.34),'a 2,3 km');
});
test('MX-37 la compilación web detecta piezas sin instalar',()=>{
 const {missing}=require('../scripts/build-web.cjs'),dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'salego-'));
 try{
  fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify({dependencies:{lista:'1',falta:'1'}}));
  fs.mkdirSync(path.join(dir,'node_modules','lista'),{recursive:true});fs.writeFileSync(path.join(dir,'node_modules','lista','package.json'),'{}');
  assert.deepEqual(missing(dir),['falta']);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('MX-46 anotar rápido separa cantidad, nombre y rubro',()=>{
 const {parse}=require('../src/salego/shopping-core'),{CATEGORIES}=require('../src/salego/screens-core');
 assert.deepEqual(parse('2 kg de arroz'),{name:'Arroz',quantity:'2 kg',category:'Súper'});
 assert.deepEqual(parse('  3 x  yogur '),{name:'Yogur',quantity:'3',category:'Súper'});
 assert.deepEqual(parse('1,5 l leche'),{name:'Leche',quantity:'1,5 l',category:'Súper'});
 assert.deepEqual(parse('pan'),{name:'Pan',quantity:'',category:'Súper'});
 assert.deepEqual(parse('2 lechugas'),{name:'Lechugas',quantity:'2',category:'Súper'});
 assert.equal(parse('Paracetamol 500').category,'Farmacias');
 assert.equal(parse('mesada').category,'Súper');
 assert.equal(parse('7up').name,'7up');
 assert.equal(parse('   '),null);
 for(const x of ['bencina','zapatillas','sartén','jarabe','té'])assert.ok(CATEGORIES.includes(parse(x).category),x);
});
test('MX-47 tope leído de las condiciones solo cuando es inequívoco',()=>{
 const c=require('../src/salego/core'),t=terms=>c.capText({terms});
 assert.equal(t('Crédito Tope $ 40.000 — Sábado. Consulta las condiciones oficiales.'),'$40.000');
 assert.equal(t('Tope $50.000 por mesa. Excluye propinas.'),'$50.000 por mesa');
 assert.equal(t('Débito Online Sin tope — Todos los días.'),'Sin tope');
 assert.equal(t('Tope $20.000 los lunes y tope $40.000 los martes.'),'');
 assert.equal(t('Sin tope en local; tope $20.000 en web.'),'');
 assert.equal(t('Tope $20.000 por compra, máximo $60.000 al mes.'),'');
 assert.equal(t('Tope no informado. Compra desde $30.000.'),'');
 assert.equal(t('No se indica tope monetario.'),'');
 assert.equal(t('Sin tope anunciado. No acumulable.'),'');
 assert.equal(c.capText({terms:'Tope $9.000.',cap_clp:3000,cap_period:'purchase'}),c.capLabel({cap_clp:3000,cap_period:'purchase'}));
 assert.equal(c.capText({}),'');
});
