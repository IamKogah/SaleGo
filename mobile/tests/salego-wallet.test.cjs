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
 assert.equal(municipal.available.length,17);
 assert.equal(telecom.available.length,7);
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
 assert.equal(w.campaignNotices(campaigns.slice(0,4),day,'wom').length,1);
 assert.equal(w.campaignNotices(campaigns.slice(0,4),january,'wom').length,0);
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

const convenios=require('../src/salego/program-convenios.json');
test('MX-11 conserva IDs por comuna y separa campañas y convenios publicados',()=>{
 const ids=new Set(programs.map(p=>p.id)), all=[...campaigns,...convenios];
 assert.equal(programs.filter(x=>x.kind==='municipal').length,18);
 assert.equal(programs.filter(x=>x.kind==='telefonia').length,8);
 assert.equal(new Set(all.map(x=>x.id)).size,all.length);
 assert.ok(all.every(x=>!x.programId||ids.has(x.programId)));
 const day='2026-12-25',core=require('../src/salego/core');
 const {dataset}=require('../src/salego/catalog-data');
 const raw=[...dataset.base,...dataset.itau,...dataset.tenpo];
 assert.ok(convenios.every(x=>!raw.some(o=>o.id===x.id)&&!core.eligible(x,day)&&!('bank' in x)&&!('card' in x)&&!('discount' in x)&&!('start' in x)&&!('end' in x)));
 assert.deepEqual(w.programConvenios(convenios,day,''),[]);
 assert.equal(w.campaignNotices(convenios,day,'providencia').length,0);
 assert.equal(w.programConvenios(campaigns,day,'entel').length,0);
});
test('MX-11 WOM enero y diciembre; Entel variantes, sin prórroga ni fecha de lanzamiento inventada',()=>{
 const day='2026-12-25', jan='2027-01-01';
 const wom=w.campaignNotices(campaigns,day,'wom');
 assert.equal(wom.length,11);
 assert.equal(w.campaignNotices(campaigns,day,'entel').length,3);
 assert.deepEqual(w.campaignNotices(campaigns,jan,'wom').map(x=>x.id),['wom-cinepolis-entradas','wom-cinepolis-combo']);
 assert.ok(w.campaignNotices(campaigns,jan,'wom').every(x=>x.end==='2027-03-31'&&x.requirement.includes('$10.990')));
 assert.equal(w.campaignNotices(campaigns,jan,'entel').length,0);
 assert.equal(w.campaignNotices(campaigns,'2027-01-02','wom').length,0);
 assert.equal(w.campaignNotices(campaigns,'2026-12-24','entel').length,0);
 const entel=w.campaignNotices(campaigns,day,'entel');
 assert.ok(entel.every(x=>x.start===day&&x.terms.includes('Inicio comercial no informado')));
 assert.match(entel.find(x=>x.id==='entel-ahumada-mayores-diciembre').requirement,/70 años/);
});
test('MX-11 convenios sin fecha: vigencia desconocida, revisión fresca, aislamiento y rechazo de datos inválidos',()=>{
 const day='2026-12-25',jan='2027-01-01';
 const [first]=convenios;
 assert.equal(convenios.length,34);
 assert.equal(w.programConvenios(convenios,day,'las-condes').length,3);
 assert.equal(w.programConvenios(convenios,day,'providencia').length,2);
 assert.equal(w.programConvenios(convenios,day,'entel').length,2);
 for(const id of ['huechuraba','lo-barnechea','la-florida']){
  const list=w.programConvenios(convenios,day,id);
  assert.equal(list.length,1);
  assert.equal(list[0].offerLabel,'Descuentos por convenio');
 }
 assert.equal(w.programConvenios(convenios,jan,first.programId).length,1);
 assert.equal(w.programConvenios(convenios,'2027-01-02',first.programId).length,0);
 assert.equal(w.programConvenios(convenios,'2026-12-24',first.programId).length,0);
 assert.deepEqual(w.programConvenios([first,first],day,first.programId),[first]);
 const invalid=[{...first,url:'http://bad'},{...first,end:'2027-12-30'},{...first,discount:'50%'},{...first,status:'verified'},{...first,bank:'Bci'},{...first,terms:''},{...first,programId:'other'},{...first,checked:'2026-12-26'}];
 assert.deepEqual(w.programConvenios(invalid,day,first.programId),[]);
});

test('MX-12 agrupa 18 comunas sin duplicarlas; búsqueda regional y acentos',()=>{
 const groups=w.programRegions(programs);
 assert.deepEqual(groups.map(g=>[g.region,g.items.length]),[['Región Metropolitana',14],['Coquimbo',1],['Biobío',1],['Los Lagos',2]]);
 assert.deepEqual(w.programRegions(programs,'penalolen').flatMap(g=>g.items.map(p=>p.id)),['penalolen']);
 assert.deepEqual(w.programRegions(programs,'BIOBIO').flatMap(g=>g.items.map(p=>p.id)),['san-pedro-de-la-paz']);
 assert.deepEqual(w.programRegions(programs,'los lagos').flatMap(g=>g.items.map(p=>p.id)),['puerto-montt','osorno']);
 assert.equal(w.programRegions(programs,'Santiago').flatMap(g=>g.items).length,14);
 assert.deepEqual(w.programRegions(programs,'puerto los lagos').flatMap(g=>g.items.map(p=>p.id)),['puerto-montt']);
 assert.deepEqual(w.programRegions(programs,'entel'),[]);
 assert.deepEqual(w.programRegions(programs,'sin resultados'),[]);
 const first=programs[0];
 assert.equal(w.programRegions([first,first,{...first,id:'no-region',region:''},{...first,id:'bad',url:'http://bad'}]).flatMap(g=>g.items).length,1);
 const deck=w.programDeck(programs,['osorno','nunoa'],'municipal');
 assert.deepEqual(deck.saved.map(p=>p.id),['nunoa','osorno']);
});
test('MX-12 promociones regionales fechadas: enero sin prórroga de diciembre',()=>{
 const day='2026-12-25', jan='2027-01-01';
 const newRows=campaigns.slice(17,41);
 const ids=programs.filter(p=>p.kind==='municipal').map(p=>p.id);
 const at=d=>ids.flatMap(id=>w.campaignNotices(newRows,d,id));
 assert.equal(newRows.length,24);
 assert.equal(at(day).length,24);
 assert.equal(at(jan).length,11);
 assert.equal(at('2027-01-02').length,0);
 assert.equal(at('2026-12-24').length,0);
 assert.equal(w.campaignNotices(newRows,jan,'san-pedro-de-la-paz').length,0);
 const copec=newRows.filter(x=>x.name==='Copec');
 assert.equal(copec.length,3);
 assert.ok(copec.every(x=>x.category==='Automóviles'&&x.terms.includes('No es descuento en combustible')));
 assert.ok(newRows.filter(x=>x.start===day).every(x=>x.terms.includes('Inicio comercial no informado')));
 assert.equal(w.campaignNotices(newRows,day).length,0);
});
test('MX-12 convenios regionales sin fecha independientes de campañas y sin elegibilidad inferida',()=>{
 const day='2026-12-25', jan='2027-01-01';
 const newRows=convenios.slice(11,24);
 assert.equal(newRows.length,13);
 assert.equal(w.programConvenios(newRows,day,'puerto-montt').length,5);
 assert.equal(w.programConvenios(newRows,jan,'osorno').length,3);
 assert.equal(w.programConvenios(newRows,'2027-01-02','osorno').length,0);
 assert.deepEqual(w.programConvenios(newRows,day,'entel'),[]);
 assert.deepEqual(w.campaignNotices(newRows,jan,'osorno'),[]);
 const carmen=newRows.filter(x=>x.name==='Farmacias El Carmen');
 assert.equal(carmen.length,2);
 assert.notEqual(carmen[0].requirement,carmen[1].requirement);
 assert.ok(newRows.every(x=>!('start' in x)&&!('end' in x)&&!('discount' in x)));
});

test('MX-13 directorio de 26 programas, 8 compañías y búsqueda cruzada por tipo',()=>{
 const saved=['mundo','osorno','telsur','mundo','inexistente'];
 const directory=w.programDirectory(programs,saved,{});
 assert.equal(directory.count,26);
 assert.equal(directory.companies.length,8);
 assert.deepEqual(directory.companies.slice(0,2).map(p=>p.id),['mundo','telsur']);
 assert.deepEqual(w.programDirectory(programs,saved,{query:'VIRGIN mobile'}).companies.map(p=>p.id),['virgin-mobile']);
 assert.equal(w.programDirectory(programs,saved,{query:'Biobio'}).count,1);
 assert.equal(w.programDirectory(programs,saved,{query:'mundo',kind:'municipal'}).count,0);
 assert.equal(w.programDirectory(programs,saved,{kind:'telefonia'}).count,8);
 assert.equal(w.programDirectory(programs,saved,{kind:'municipal'}).count,18);
 assert.equal(w.programDirectory(programs,saved,{onlySaved:true}).count,3);
 assert.deepEqual(w.programDirectory(programs,saved,{kind:'telefonia',onlySaved:true}).companies.map(p=>p.id),['mundo','telsur']);
 assert.equal(w.programDirectory(programs,saved,{query:'gtd',onlySaved:true}).count,0);
});
test('MX-13 guardado y restauración conservan IDs, descartan duplicados y programas inválidos',()=>{
 const initial=['claro','osorno','mundo','claro',123,'fantasma'];
 assert.deepEqual(w.cleanProgramIds(programs,initial),['claro','osorno','mundo']);
 assert.deepEqual(w.cleanProgramIds(programs,null),[]);
 assert.deepEqual(w.toggleProgram(programs,initial,'mundo'),['claro','osorno']);
 assert.deepEqual(w.toggleProgram(programs,initial,'gtd'),['claro','osorno','mundo','gtd']);
 assert.deepEqual(w.toggleProgram(programs,initial,'desconocido'),['claro','osorno','mundo']);
 assert.deepEqual(w.cleanProgramIds([{...programs[0],url:'http://bad'},{...programs[1],name:''}], [programs[0].id,programs[1].id]),[]);
});
test('MX-13 convenios telco y servicios no se mezclan con descuentos bancarios o campañas activas',()=>{
 const day='2026-12-25', core=require('../src/salego/core');
 const newUndated=convenios.slice(24), newDated=campaigns.slice(41);
 assert.equal(newUndated.length,10);
 assert.equal(newDated.length,1);
 const {dataset}=require('../src/salego/catalog-data'),raw=[...dataset.base,...dataset.itau,...dataset.tenpo];
 assert.ok([...newUndated,...newDated].every(x=>!raw.some(o=>o.id===x.id)&&!core.eligible(x,day)&&!('bank' in x)&&!('card' in x)));
 assert.equal(w.programBenefitView(campaigns,convenios,day,'mundo').undated.length,2);
 assert.equal(w.programBenefitView(campaigns,convenios,day,'virgin-mobile').services.length,2);
 for(const id of ['gtd','telsur']){
  const v=w.programBenefitView(campaigns,convenios,day,id);
  assert.equal(v.undated.length,0);
  assert.equal(v.services.length,3);
  assert.equal(v.services.filter(x=>x.offerKind==='paid-addon').length,2);
  assert.ok(v.services.find(x=>x.id.endsWith('megago')).offerLabel.includes('luego $3.490/mes'));
  assert.ok(v.services.find(x=>x.id.endsWith('max-adicional')).offerLabel.includes('luego $9.590/mes'));
  assert.ok(v.services.find(x=>x.id.endsWith('max-incluido')).terms.includes('no contrates'));
 }
 const v=w.programBenefitView(campaigns,convenios,day,'vtr');
 assert.equal(v.dated.length,0);
 assert.equal(v.datedServices.length,1);
 assert.equal(w.programBenefitView(campaigns,convenios,'2026-12-31','vtr').total,0);
 assert.equal(w.programBenefitView(campaigns,convenios,'2027-01-01','vtr').total,0);
 assert.equal(w.programBenefitView(campaigns,convenios,day,'claro').total,0);
 assert.equal(w.programBenefitView(campaigns,convenios,day,'').total,0);
});
test('MX-13 filtros de ficha por categoría y nombre conservan vigencia, conteos y separación',()=>{
 const day='2026-12-25';
 const view=(id,cat='',q='',d=day)=>w.programBenefitView(campaigns,convenios,d,id,cat,q);
 assert.equal(view('mundo','Tecnología','samsung').count,1);
 assert.equal(view('mundo','Tecnología','open english').count,0);
 assert.equal(view('mundo','Educación').total,2);
 assert.deepEqual(view('mundo').categories,['Educación','Tecnología']);
 assert.equal(view('virgin-mobile','','50 GB').count,1);
 assert.equal(view('gtd','Streaming','hbo max').count,2);
 assert.equal(view('puerto-montt','Farmacias').count,3);
 assert.equal(view('san-pedro-de-la-paz','Automóviles').count,3);
 assert.equal(view('gtd','','','2027-01-02').total,0);
 assert.equal(view('gtd','','','2026-12-24').total,0);
 assert.equal(w.programConvenios([{...convenios.at(-1),offerKind:'free-forever'}],day,'telsur').length,0);
 assert.equal(w.campaignNotices([{...campaigns.at(-1),offerKind:'invalid'}],day,'vtr').length,0);
});
