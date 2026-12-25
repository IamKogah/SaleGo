const {test}=require('node:test');
const assert=require('node:assert/strict');
const w=require('../src/salego/wallet-core');
const programs=require('../src/salego/programs.json');
const B='Banco de Chile',t='2026-12-22';
const c={bank:B,type:'Crédito',network:'Visa',tier:'Infinite',plan:'Travel Infinite'};
const o={id:'test',bank:B,name:'Prueba',category:'Otros',discount:'15%',card:'Crédito o débito Visa Infinite Banco de Chile',terms:'Consulta condiciones',url:'https://example.com',checked:t,start:t,end:t,days:[2],reviewed69:true};
test('tipos, redes y categorías válidas; sin números de tarjeta',()=>{
 assert.deepEqual(w.cleanCards([{...c,number:'123'},c,{...c,network:'Mastercard'},{...c,bank:'Bci'}],[B,'Bci']),[c]);
});
test('compatibilidad explícita revisada como en la web',()=>{
 assert.equal(w.match(o,c),'match');
 assert.equal(w.match(o,{...c,network:'Mastercard',tier:'Gold'}),'mismatch');
 assert.equal(w.match(o,{...c,network:'',tier:''}),'unknown');
 assert.equal(w.match({...o,reviewed69:false},c),'unknown');
 assert.equal(w.match({...o,card:'Crédito o débito Visa Banco de Chile',reviewed69:true},c),'match');
});
test('Para ti conserva requisitos desconocidos; excluye incompatibilidades explícitas',()=>{
 assert.equal(w.matchesWallet(o,[B],[{...c,tier:'Gold'}]),false);
 assert.equal(w.matchesWallet(o,[B],[]),true);
 assert.equal(w.matchesWallet({...o,card:'Beneficio exclusivo por plan'},[B],[c]),true);
 assert.equal(w.matchesWallet(o,['Bci'],[c]),false);
});
test('otras entidades: coincidencia no garantiza elegibilidad',()=>{
 const b={...c,bank:'Bci',type:'Débito',network:'',tier:'',plan:''};
 assert.equal(w.match({...o,bank:'Bci',card:'Crédito'},b),'mismatch');
 assert.equal(w.match({...o,bank:'Bci',card:'Crédito y débito'},b),'unknown');
 assert.equal(w.match({...o,bank:'Bci',card:'Crédito Visa Platinum'},b),'unknown');
});
test('billetera conserva bancos sin tarjeta y prioriza favorita',()=>{
 const cards=w.deck([c],[B,'Bci'],'');
 assert.equal(cards.length,2);
 assert.equal(cards[1].type,'');
 assert.equal(w.deck([c],[B,'Bci'],w.key(cards[1]))[0].bank,'Bci');
});
test('beneficios de hoy respetan vigencia y compatibilidad',()=>{
 assert.equal(w.walletDeals([o,{...o,end:'2026-12-21'},{...o,days:[4]}],c,t).length,1);
 assert.equal(w.walletDeals([o],{...c,tier:'Gold'},t).length,0);
});
test('directorios oficiales separados de promociones; sin Movistar activo ni precios inventados',()=>{
 assert.equal(new Set(programs.map(x=>x.id)).size,programs.length);
 assert.ok(programs.some(x=>x.kind==='municipal'));assert.ok(programs.some(x=>x.kind==='telefonia'));
 assert.ok(programs.every(x=>x.url.startsWith('https://')&&!('discount' in x)&&!('end' in x)));
 assert.ok(!programs.some(x=>x.id==='movistar'));assert.equal(programs.find(x=>x.id==='claro').status,'unconfirmed');
});
