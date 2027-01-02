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
test('directorios oficiales separados de promociones; sin reactivar Club Movistar ni precios inventados',()=>{
 assert.equal(new Set(programs.map(x=>x.id)).size,programs.length);
 assert.ok(programs.some(x=>x.kind==='municipal'));assert.ok(programs.some(x=>x.kind==='telefonia'));
 assert.ok(programs.every(x=>x.url.startsWith('https://')&&!('discount' in x)&&!('end' in x)));
 assert.equal(programs.find(x=>x.id==='movistar').program,'Beneficios de servicio');assert.match(programs.find(x=>x.id==='movistar').note,/dejó de estar disponible/);assert.equal(programs.find(x=>x.id==='claro').status,'portal');
});
const campaigns=require('../src/salego/program-campaigns.json');
test('MX-10 ordena membresías guardadas por tipo, no inventa tarjetas de pago',()=>{
 const saved=['wom','nunoa','desconocido','nunoa'];
 const municipal=w.programDeck(programs,saved,'municipal');
 const telecom=w.programDeck(programs,saved,'telefonia');
 assert.deepEqual(municipal.saved.map(x=>x.id),['nunoa']);
 assert.deepEqual(telecom.saved.map(x=>x.id),['wom']);
 assert.equal(municipal.available.length,17);
 assert.equal(telecom.available.length,8);
 assert.equal(telecom.available.find(x=>x.id==='claro').status,'portal');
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
 assert.equal(programs.filter(x=>x.kind==='telefonia').length,9);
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
 assert.equal(convenios.length,40);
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

test('MX-13 directorio ampliado y compañías y búsqueda cruzada por tipo',()=>{
 const saved=['mundo','osorno','telsur','mundo','inexistente'];
 const directory=w.programDirectory(programs,saved,{});
 assert.equal(directory.count,27);
 assert.equal(directory.companies.length,9);
 assert.deepEqual(directory.companies.slice(0,2).map(p=>p.id),['mundo','telsur']);
 assert.deepEqual(w.programDirectory(programs,saved,{query:'VIRGIN mobile'}).companies.map(p=>p.id),['virgin-mobile']);
 assert.equal(w.programDirectory(programs,saved,{query:'Biobio'}).count,1);
 assert.equal(w.programDirectory(programs,saved,{query:'mundo',kind:'municipal'}).count,0);
 assert.equal(w.programDirectory(programs,saved,{kind:'telefonia'}).count,9);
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
 const newUndated=convenios.slice(24,34), newDated=campaigns.slice(41,42);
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
 assert.equal(w.programConvenios([{...convenios[33],offerKind:'free-forever'}],day,'telsur').length,0);
 assert.equal(w.campaignNotices([{...campaigns[41],offerKind:'invalid'}],day,'vtr').length,0);
});

test('MX-14 Movistar: siete fichas condicionales, sin resucitar el club anterior',()=>{
 const day='2026-12-25',jan='2027-01-01';
 const info=programs.find(p=>p.id==='movistar');
 assert.equal(info.status,'portal');
 const view=w.programBenefitView(campaigns,convenios,jan,'movistar');
 assert.equal(view.total,7);
 assert.equal(view.services.length,6);
 assert.equal(view.datedServices.length,1);
 assert.equal(view.datedServices[0].end,'2027-01-31');
 assert.match(view.datedServices[0].requirement,/Nueva contratación/);
 assert.ok(view.services.every(x=>x.offerKind==='included'));
 assert.ok(view.services.filter(x=>x.name.includes('HBO Max')).length===2);
 assert.equal(w.programBenefitView(campaigns,convenios,day,'movistar').dated.length,0);
 assert.equal(w.programBenefitView(campaigns,convenios,'2027-01-02','movistar').total,0);
});
const {myBenefits}=require('../src/salego/my-benefits-core');
test('MX-14 Mis beneficios: solo bancos y programas guardados, separa tipos y conserva variantes',()=>{
 const day='2026-12-25',offer={...o,checked:day,start:day,end:'2027-01-31'};
 const bankRows=[offer,offer,{...offer,id:'otro',bank:'Bci'},{...offer,id:'variant',name:'Prueba adicional'},{...offer,id:'incompatible',card:'Crédito o débito Visa Infinite Banco de Chile'}];
 const get=(banks,cards,ids,filters={},date=day)=>myBenefits(bankRows,programs,campaigns,convenios,banks,cards,ids,date,filters);
 const selected=['movistar','osorno','wom','movistar','inexistente'];
 const view=get([B],[c],selected);
 assert.deepEqual(view.bankRows.map(x=>x.id),['test','variant','incompatible']);
 assert.equal(view.programCount,3);
 assert.ok(view.dated.every(x=>x.program.id==='wom'));
 assert.ok(view.undated.every(x=>x.program.id==='osorno'));
 assert.equal(view.services.length,6);
 assert.equal(view.datedServices.length,1);
 assert.equal(view.total,Object.values(view.counts).reduce((a,b)=>a+b,0));
 assert.equal(get([B],[{...c,tier:'Gold'}],[]).count,0);
 assert.equal(get([],[],[]).count,0);
 assert.equal(get([],[],['movistar']).total,7);
 assert.equal(get([B],[c],selected,{kind:'telefonia',query:'movistar streaming'}).count,6);
 assert.equal(get([B],[c],selected,{kind:'municipal',query:'movistar'}).count,0);
 assert.equal(get([B],[c],selected,{kind:'municipal',query:'farmacía'}).count,1);
 assert.equal(get([],[],['movistar'],{},'2027-01-02').total,0);
 assert.equal(get([],[],['movistar'],{},'2027-01-02').emptyPrograms[0].id,'movistar');
 assert.equal(get([B],[c],selected,{},'bad').count,0);
});

test('MX-15 favoritos de membresías guardados, deduplicados y archivados sin confundir con campañas bancarias',()=>{
 const ux=require('../src/salego/experience-core');
 const keys=['movistar:movistar-tv-free','wom:wom-cinepolis-entradas','movistar:movistar-tv-free','other:no','scotia-jumbo-enero','entel:movistar-tv-free'];
 const saved=ux.cleanMemberFavorites(keys,programs,campaigns,convenios);
 assert.deepEqual(saved,keys.slice(0,2));
 const live=ux.memberFavorites(saved,programs,campaigns,convenios,'2026-12-25');
 assert.equal(live.live.length,2);
 assert.equal(live.archived.length,0);
 assert.ok(live.live.every(x=>!('bank' in x.item)));
 const jan=ux.memberFavorites(saved,programs,campaigns,convenios,'2027-01-02');
 assert.equal(jan.live.length,0);
 assert.equal(jan.archived.length,2);
 assert.ok(jan.archived.every(x=>x.kind==='telefonia'));
 assert.ok(jan.archived.every(x=>!('discount' in x)&&!('offerLabel' in x)));
 assert.deepEqual(ux.cleanMemberFavorites(null,programs,campaigns,convenios),[]);
});


test('MX-16 vecinales y telecomunicaciones conservan selecciones en directorios independientes',()=>{
 const selected=['las-condes','movistar','wom'];
 const m=w.programDirectory(programs,selected,{kind:'municipal',onlySaved:true});
 const t=w.programDirectory(programs,selected,{kind:'telefonia',onlySaved:true});
 assert.deepEqual(m.groups.flatMap(x=>x.items.map(p=>p.id)),['las-condes']);
 assert.equal(m.companies.length,0);
 assert.deepEqual(t.companies.map(p=>p.id).sort(),['movistar','wom']);
 assert.equal(t.groups.length,0);
 assert.deepEqual(w.cleanProgramIds(programs,selected),selected);
});

test('MX-66 convenios de comunas y telefonía revisados el 27/12: completos, vigentes y sin datos personales',()=>{
 const data=require('../src/salego/program-data'),all=[...data.campaigns,...data.convenios],day='2026-12-27',ids=new Set(data.programs.map(p=>p.id));
 assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert.ok(all.every(x=>!x.programId||ids.has(x.programId)));
 const view=(id,d=day)=>w.programBenefitView(data.campaigns,data.convenios,d,id).total;
 assert.deepEqual(['renca','san-bernardo','penalolen','san-pedro-de-la-paz','puerto-montt','claro','entel','wom'].map(id=>view(id)),[31,51,51,30,67,52,35,14]);
 // Nada pasa de su fecha publicada, y solo los de término lejano duran más de una semana sin otra revisión.
 assert.equal(view('san-pedro-de-la-paz','2027-01-01'),0);assert.equal(view('renca','2027-01-20'),29);assert.equal(view('renca','2027-01-27'),0);assert.equal(view('puerto-montt','2027-01-04'),0);
 const long=data.campaigns.find(x=>x.programId==='renca'&&x.reviewDays===30);
 assert.equal(w.campaignNotices([{...long,end:'2027-01-31'}],'2027-01-10','renca').length,0);assert.equal(w.campaignNotices([{...long,programId:undefined}],'2027-01-10').length,0);
 const fresh=all.filter(x=>/^[a-z-]+-27-/.test(x.id));assert.equal(fresh.length,298);
 assert.ok(fresh.every(x=>!/@|\+56|\b9\d{8}\b/.test(JSON.stringify(x))&&x.url.startsWith('https://')&&(x.discount||x.offerLabel).length<=62));
});
test('MX-67 segunda lectura: doce comunas y telefonía, con vigencia propia y sin datos personales',()=>{
 const data=require('../src/salego/program-data'),all=[...data.campaigns,...data.convenios];
 const view=(id,d='2026-12-27')=>w.programBenefitView(data.campaigns,data.convenios,d,id).total;
 const fresh=all.filter(x=>/-27b-/.test(x.id)),count=id=>fresh.filter(x=>x.programId===id).length;
 assert.equal(fresh.length,1648);assert.equal(new Set(all.map(x=>x.id)).size,all.length);
 for(const id of ['la-florida','las-condes','nunoa','puente-alto','lo-barnechea','providencia','la-reina','coquimbo','la-cisterna','osorno','huechuraba','talagante','gtd','telsur','mundo']){
  assert.ok(count(id)>0,id);assert.equal(view(id),all.filter(x=>x.programId===id).length,id);
 }
 assert.ok(fresh.every(x=>x.url.startsWith('https://')&&!/%[sc]|undefined/.test(JSON.stringify(x))&&!/@|\+56|\b9\d{8}\b/.test(JSON.stringify(x))&&(x.discount||x.offerLabel).length<=62));
 // Con fecha: nunca pasan de su término. Sin fecha: 30 días en comunas, 7 en telefonía.
 assert.ok(w.campaignNotices(data.campaigns,'2027-01-20','huechuraba').every(x=>x.end>='2027-01-20'));
 assert.ok(view('la-reina','2027-01-26')>100);assert.equal(view('la-reina','2027-01-27'),0);assert.equal(view('mundo','2027-01-04'),0);assert.equal(view('gtd','2027-01-04'),0);
});
test('MX-68 Inicio resume la comuna guardada en una línea',()=>{
 const data=require('../src/salego/program-data'),home=ids=>w.homeMembership(data.programs,ids,data.campaigns,data.convenios,'2026-12-27');
 assert.deepEqual(home([]),{id:'',title:'Suma tu comuna',count:0});
 const one=home(['la-florida']);assert.equal(one.id,'la-florida');assert.equal(one.title,'La Florida');assert.equal(one.count,289);
 const two=home(['la-florida','gtd']);assert.equal(two.id,'');assert.equal(two.title,'La Florida y Gtd');assert.ok(two.count>one.count);
 assert.equal(home(['la-florida','gtd','renca']).title,'Tus tarjetas guardadas');
});
test('MX-70 la ficha dice en palabras qué días sirve',()=>{
 const core=require('../src/salego/core'),d=(days,more={},today='2026-12-27')=>core.daysText({days,...more},today);
 assert.equal(d([0,1,2,3,4,5,6]),'Todos los días');assert.equal(d([1,2,3,4,5]),'Lunes a viernes');assert.equal(d([1,2]),'Lunes y martes');
 assert.equal(d([0]),'Domingo');assert.equal(d([5,6,0]),'Viernes a domingo');assert.equal(d([1,3,5]),'Lunes, miércoles y viernes');
 assert.equal(d([]),'Confírmalos en la fuente');assert.equal(d([1],{day_unknown59:true}),'Confírmalos en la fuente');
 assert.equal(d([],{dates:['2027-01-05','2027-01-12']}),'Solo el 05/01 y 12/01');assert.equal(d([],{dates:['2027-01-05','2027-01-12']},'2027-01-06'),'Solo el 12/01');
 const jan=[...Array(10)].map((_,i)=>'2027-01-'+String(i+1).padStart(2,'0'));
 assert.equal(d([],{dates:jan,start:'2027-01-01',end:'2027-01-10'}),'Todos los días');assert.equal(d([],{dates:jan,start:'2027-01-01',end:'2027-01-20'}),'Confírmalos en la fuente');assert.equal(d([1,2],{excluded_dates:['2027-01-04']}),'Lunes y martes, con fechas excluidas');
});
test('MX-71 todos los bancos del catálogo tienen ícono y nombre original, en vector y sin fondos sueltos',()=>{
 const logos=require('../src/salego/bank-logos.json'),dataset=require('../src/salego/catalog-data'),core=require('../src/salego/core');
 const rows=core.merged(dataset.default||dataset.dataset||dataset),banks=[...new Set(rows.map(o=>o.bank))];
 assert.ok(banks.length>=15);
 for(const bank of banks){const l=logos[bank];assert.ok(l,'falta logo: '+bank);assert.match(l.tone,/^#[0-9A-F]{6}$/i);assert.match(l.icon.bg,/^#[0-9A-F]{6}$/i);for(const v of [l.icon,l.word]){assert.ok(v.p.length);for(const [c,d] of v.p){assert.match(c,/^#[0-9A-F]{6}$/i);assert.match(d,/^M[-MLCZe\d .]+Z$/)}}assert.ok(l.word.ratio>.9)}
});
