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
const campaigns=require('../src/salego/program-campaigns.json');
test('MX-10 ordena membresías guardadas por tipo, no inventa tarjetas de pago',()=>{
 const saved=['wom','nunoa','desconocido','nunoa'];
 const municipal=w.programDeck(programs,saved,'municipal');
 const telecom=w.programDeck(programs,saved,'telefonia');
 assert.deepEqual(municipal.saved.map(x=>x.id),['nunoa']);
 assert.deepEqual(telecom.saved.map(x=>x.id),['wom']);
 assert.equal(municipal.available.length,3);
 assert.equal(telecom.available.length,2);
 assert.equal(telecom.available.find(x=>x.id==='claro').status,'unconfirmed');
 assert.deepEqual(w.programDeck([...programs,programs[0],{...programs[0],id:'unsafe',url:'http://foo'}],[],'municipal').available,programs.filter(x=>x.kind==='municipal'));
 assert.equal(w.deck([],[],'').length,0);
 for(const item of programs)assert.ok((item.links||[]).every(link=>link.url.startsWith('https://')&&link.label&&link.note));
});
test('MX-10 campañas con requisitos de enero separadas de WOM diciembre y del catálogo bancario',()=>{
 const day='2026-12-25', january='2027-01-01';
 const list=w.campaignNotices(campaigns,day);
 assert.equal(list.length,3);
 assert.deepEqual(list.map(x=>x.category),['Supermercados','Farmacias','Combustible']);
 assert.equal(w.campaignNotices(campaigns,january).length,3);
 assert.equal(w.campaignNotices(campaigns,'2027-01-02').length,0);
 assert.equal(w.campaignNotices(campaigns,'2026-12-24').length,0);
 assert.equal(w.campaignNotices(campaigns,day,'wom').length,1);
 assert.equal(w.campaignNotices(campaigns,january,'wom').length,0);
 assert.equal(w.campaignNotices(campaigns,day,'claro').length,0);
 const {dataset}=require('../src/salego/catalog-data'),core=require('../src/salego/core');
 const raw=[...dataset.base,...dataset.itau,...dataset.tenpo];
 assert.ok(campaigns.every(x=>!raw.some(o=>o.id===x.id)&&!core.eligible(x,day)&&!('bank' in x)&&!('card' in x)));
});
test('MX-10 condiciones conservadoras, sin falsos cupos, renovación o habilitación',()=>{
 const [jumbo,ahumada,copec,wom]=campaigns;
 assert.equal(jumbo.status,'announcement');
 assert.match(jumbo.requirement,/Inscripción cerrada/);
 assert.match(jumbo.terms,/No es una rebaja inmediata/);
 assert.match(ahumada.windowLabel,/agotar cupones/);
 assert.match(ahumada.terms,/\$20\.000/);
 assert.match(ahumada.terms,/un solo uso/);
 assert.match(copec.windowLabel,/Ingreso del cupón/);
 assert.match(copec.terms,/15 días/);
 assert.match(wom.terms,/No se confirma renovación/);
 const invalid=[{...jumbo,url:'http://bad'},{...ahumada,scope:'general'},{...copec,checked:'2026-12-26'},{...wom,id:'bad',programId:'',end:'2026-12-24'}];
 assert.deepEqual(w.campaignNotices(invalid,'2026-12-25'),[]);
 assert.equal(w.campaignNotices([jumbo,jumbo], '2026-12-25').length,1);
});
