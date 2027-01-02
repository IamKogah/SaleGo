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

const subs=require('../src/salego/subscription-core');
test('MX-14 precios aprobados y simulación sin facturación ni permisos',()=>{
 const day='2027-01-31';
 assert.deepEqual(subs.PLANS.map(x=>x.monthly),[0,1990,9990,19990]);
 assert.equal(subs.plan('personas-plus').annual,19104);
 assert.match(subs.plan('negocios-plus').features[0],/Hasta 3 /);
 assert.match(subs.plan('negocios-premium').features[0],/Hasta 10 /);
 const monthly=subs.quote('personas-plus','monthly','purchase',day);
 assert.equal(monthly.expires,'2027-02-28');
 assert.equal(monthly.charge,0);
 assert.equal(monthly.renews,false);
 assert.equal(subs.quote('personas-plus','annual','purchase',day).referencePrice,19104);
 assert.equal(subs.quote('personas-plus','monthly','trial',day).expires,'2027-02-07');
 assert.equal(subs.quote('negocios-premium','monthly','trial',day),null);
 assert.equal(subs.quote('negocios-plus','annual','purchase',day),null);
 assert.equal(subs.quote('personas-free','monthly','purchase',day),null);
 assert.equal(subs.quote('personas-plus','monthly','purchase','2027-02-30'),null);
 const both=subs.saveDemo(subs.saveDemo({},monthly,day),subs.quote('negocios-premium','monthly','purchase',day),day);
 const restored=subs.cleanSubscriptions(JSON.parse(JSON.stringify(both)),day);
 assert.deepEqual(restored,both);
 assert.equal(subs.subscriptionView(restored,'personas',day).actualPlan,'personas-free');
 assert.equal(subs.subscriptionView(restored,'negocios',day).actualPlan,null);
 assert.equal(subs.subscriptionView(restored,'personas',day).linked,false);
 assert.equal(subs.subscriptionView(restored,'negocios',day).billingEnabled,false);
 assert.equal(subs.subscriptionView(restored,'personas','2027-02-28').demoStatus,'expired');
 assert.equal(subs.clearDemo(restored,'personas',day).personas,null);
 assert.deepEqual(subs.clearDemo(restored,'personas',day).negocios,restored.negocios);
 const forged={...monthly,referencePrice:1,charge:100,renews:true,expires:'2099-01-01'};
 assert.deepEqual(subs.cleanSubscriptions({personas:forged},day).personas,monthly);
 assert.equal(subs.cleanSubscriptions({personas:{...monthly,environment:'production'}},day).personas,null);
 assert.equal(subs.cleanSubscriptions({personas:{...monthly,started:'2027-02-01'}},day).personas,null);
 assert.equal(subs.cleanSubscriptions({negocios:monthly},day).negocios,null);
});

const ux=require('../src/salego/experience-core');
test('MX-15 períodos de favoritos filtran calendarios, los archivos quedan en Todos y Por verificar',()=>{
 const day='2026-12-25';
 const base={id:'ux-a',name:'A',bank:'Bci',category:'Farmacias',discount:'20%',card:'Crédito',terms:'Condiciones',url:'https://example.com/a',start:day,end:'2027-01-01',checked:day,days:[5],benefit_type:'porcentaje'};
 const next={...base,id:'ux-b',name:'B',days:[6]}, expired={...base,id:'ux-c',name:'C',start:'2026-12-20',end:'2026-12-24'}, unknown={...base,id:'ux-d',name:'D',days:[],day_unknown59:true};
 const rows=[expired,next,unknown,base];
 assert.deepEqual(ux.favoriteView(rows,'today',day).map(o=>o.id),['ux-a']);
 assert.deepEqual(ux.favoriteView(rows,'week',day).map(o=>o.id),['ux-a','ux-b']);
 assert.deepEqual(ux.favoriteView(rows,'archived',day).map(o=>o.id),['ux-c']);
 assert.equal(ux.favoriteView(rows,'all',day).length,4);
 assert.deepEqual(ux.favoriteView(rows,'month','2027-01-01').map(o=>o.id),['ux-a']);
 assert.equal(ux.favoriteView(rows,'today','2027-01-02').length,0);
});
test('MX-15 intereses personalizan orden después de calendario y sin ocultar fichas',()=>{
 const day='2026-12-25';
 const a={id:'a',bank:'Bci',name:'A',category:'Farmacias',discount:'20%',card:'Crédito',terms:'Condiciones',url:'https://example.com/a',start:day,end:'2027-01-01',checked:day,days:[5]};
 const b={...a,id:'b',name:'B',category:'Supermercados'}, c={...a,id:'c',category:'Alimentos',days:[6]};
 assert.deepEqual(ux.orderDiscovery([a,c,b],['Súper'],day).map(o=>o.id),['b','a','c']);
 assert.deepEqual(ux.orderDiscovery([a,c,b],[],day).map(o=>o.id),['a','b','c']);
});
test('MX-15 origen de compra y simulación no rellena datos reales, tasa solo si es porcentaje directo revisado',()=>{
 const day='2026-12-25';
 const o={id:'ux-buy',bank:'Bci',name:'Comercio',category:'Supermercados',discount:'20%',card:'Crédito',terms:'Condiciones',url:'https://example.com/buy',start:day,end:'2027-01-01',checked:day,days:[5],benefit_type:'porcentaje'};
 const purchase=ux.offerContext(o,day,'purchase');
 assert.equal(purchase.category,'Súper');
 assert.equal(purchase.offerId,o.id);
 assert.equal(purchase.name,'Comercio');
 assert.ok(!('paid' in purchase)&&!('amount' in purchase)&&!('confirm' in purchase)&&!('capMode' in purchase));
 const simulation=ux.offerContext(o,day,'simulate');
 assert.equal(simulation.rate,'20');
 assert.equal(ux.offerContext({...o,discount:'Hasta 20%'},day,'simulate'),null);
 assert.equal(ux.offerContext({...o,discount:'$100/litro'},day,'simulate'),null);
 assert.equal(ux.offerContext(o,'2027-01-02','simulate'),null);
 assert.equal(ux.offerContext(o,'2027-01-02','purchase').mode,'purchase');
});

test('MX-15 registro de compra requiere montos reales incluso cuando hay una estimación, conserva origen y datos previos',()=>{
 const core=require('../src/salego/screens-core');
 const today='2026-12-25',input={name:'Comercio',date:today,category:'Súper',paid:'',saved:'',estimate:2000,offerId:'ux-a'};
 assert.equal(core.purchaseEntry(input,'record',today),null);
 assert.equal(core.purchaseEntry({...input,paid:'8000',saved:''},'record',today),null);
 const record=core.purchaseEntry({...input,paid:'8500',saved:'1500'},'record',today);
 assert.equal(record.paid,8500);
 assert.equal(record.amount,1500);
 assert.equal(record.estimate,2000);
 assert.equal(record.offerId,'ux-a');
 assert.equal(core.purchaseEntry({...input,paid:'8000',saved:'0',date:'2026-12-26'},'record',today),null);
 assert.equal(core.purchaseEntry({...input,paid:'0',saved:'0'},'record',today).amount,0);
 const legacy={id:'old',name:'Compra antigua',amount:300,date:today};
 assert.deepEqual(core.cleanEntries(JSON.parse(JSON.stringify([legacy,record]))),[legacy,record]);
 const summary=core.summarize([legacy,record],[],[],today.slice(0,7));
 assert.equal(summary.saved,1800);assert.equal(summary.paid,8500);assert.equal(summary.estimate,2000);assert.equal(summary.paired,1500);assert.equal(summary.missing,1);
});

// MX-21: one theme registry for the full app, including stored legacy values.
const theme=require('../src/salego/theme-core');
test('apariencia conserva claro, oscuro, sistema y Navidad y agrega Año Nuevo',()=>{
 assert.deepEqual(theme.options.map(o=>o.id),['system','light','dark','christmas','new-year','san-valentin','vuelta-a-clases','pascua','dia-de-la-madre','dia-del-padre','invierno','dia-del-nino','fiestas-patrias','halloween','retro']);
 for(const option of theme.options) {
  assert.equal(theme.cleanTheme(JSON.parse(JSON.stringify({theme:option.id})).theme),option.id);
  assert.equal(theme.themeLabel(option.id),option.label);
 }
});
test('preferencia inválida o ausente vuelve al oscuro sin aceptar claves arbitrarias',()=>{
 for(const input of [null,undefined,'',false,{},'__proto__','constructor','navidad','dark ']){
  assert.equal(theme.cleanTheme(input),'dark');
  assert.equal(theme.resolveTheme(input,'light'),theme.resolveTheme('dark','dark'));
 }
});
test('Sistema sigue el teléfono; los temas manuales no cambian con él',()=>{
 assert.equal(theme.resolveTheme('system','dark'),theme.resolveTheme('dark'));
 assert.equal(theme.resolveTheme('system','light'),theme.resolveTheme('light'));
 assert.equal(theme.resolveTheme('system',null),theme.resolveTheme('light'));
 for(const id of ['light','dark','christmas','new-year'])assert.equal(theme.resolveTheme(id,'dark'),theme.resolveTheme(id,'light'));
});
test('Navidad tiene decoración exclusiva y se mantiene con independencia del sistema',()=>{
 const p=theme.resolveTheme('christmas','dark');
 assert.equal(p.dark,false);
 assert.equal(p.season.greeting,'¡Felices fiestas!');
 assert.equal(p.season.motif,'ornaments');
 assert.equal(p.season.colors.length,3);
 assert.notEqual(p.gold,theme.resolveTheme('light').gold);
 for(const id of ['light','dark','system'])assert.equal(theme.resolveTheme(id,'dark').season,undefined);
});
function luminance(hex){
 const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const light=luminance(a),dark=luminance(b);return (Math.max(light,dark)+.05)/(Math.min(light,dark)+.05)}
test('paletas completas y contraste de texto principal, secundario, cupones y botones',()=>{
 for(const id of ['light','dark','christmas','new-year']){
  const p=theme.resolveTheme(id);
  for(const k of ['bg','surface','stub','ink','muted','line','gold','active','input','green','glow','onAccent','onPrimary','couponAccent'])assert.match(p[k],/^#[0-9A-F]{6}$/i,id+' '+k);
  assert.equal(p.headerGradient.length,6);
  assert.equal(p.headerGradient[0],p.bg);
  assert.equal(p.headerGradient.at(-1),p.bg);
  assert.equal(p.primaryGradient.length,2);
  for(const bg of [p.bg,p.surface,p.active,p.stub,p.input])for(const fg of [p.ink,p.muted,p.gold]){
   assert.ok(contrast(fg,bg)>=4.5,id+' '+fg+' / '+bg+' '+contrast(fg,bg).toFixed(2));
  }
  assert.ok(contrast(p.couponAccent,p.stub)>=4.5,id+' cupón');
  assert.ok(contrast(p.onAccent,p.gold)>=4.5,id+' selección');
  for(const bg of p.primaryGradient)assert.ok(contrast(p.onPrimary,bg)>=4.5,id+' botón');
 }
});

// MX-22: the header and picker share one adaptive logo, always from the official vectors.
const salegoBrand=require('../src/salego/generated/brand.json');
test('Año Nuevo es manual y usa su propio saludo, destellos y tema nocturno',()=>{
 const p=theme.resolveTheme('new-year','light');
 assert.equal(theme.cleanTheme('new-year'),'new-year');
 assert.equal(theme.themeLabel('new-year'),'Año Nuevo');
 assert.equal(p.dark,true);
 assert.equal(p.season.greeting,'¡Feliz Año Nuevo!');
 assert.equal(p.season.motif,'sparkles');
 assert.equal(p.season.colors.length,3);
 assert.notEqual(p.bg,theme.resolveTheme('dark').bg);
 assert.notEqual(p.gold,theme.resolveTheme('dark').gold);
 assert.equal(theme.resolveTheme('new-year','dark'),p);
});
test('logo original claro/oscuro y Sistema conservan exactamente sus archivos oficiales',()=>{
 assert.equal(theme.logoSvg(salegoBrand,theme.resolveTheme('light')),salegoBrand.light);
 assert.equal(theme.logoSvg(salegoBrand,theme.resolveTheme('dark')),salegoBrand.dark);
 assert.equal(theme.logoSvg(salegoBrand,theme.resolveTheme('system','light')),salegoBrand.light);
 assert.equal(theme.logoSvg(salegoBrand,theme.resolveTheme('system','dark')),salegoBrand.dark);
});
test('Navidad y Año Nuevo recolorean exclusivamente los dos roles de relleno del logo, sin alterar su geometría',()=>{
 const fixedGeometry=svg=>svg.replace(/fill="#[0-9A-Fa-f]{6}"/g,'fill="COLOR"');
 const fillRoles=svg=>Array.from(svg.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g),m=>m[1]);
 const before=JSON.stringify(salegoBrand);
 for(const id of ['christmas','new-year']){
  const p=theme.resolveTheme(id),base=p.dark?salegoBrand.dark:salegoBrand.light,logo=theme.logoSvg(salegoBrand,p);
  assert.notEqual(logo,base);
  assert.equal(fixedGeometry(logo),fixedGeometry(base));
  assert.deepEqual(fillRoles(logo),[p.logo.foreground,p.logo.ribbon,p.logo.foreground]);
  assert.notEqual(p.logo.foreground,p.logo.ribbon);
  assert.equal(theme.logoSvg(salegoBrand,theme.resolveTheme(id,'dark')),logo);
 }
 assert.notEqual(theme.logoSvg(salegoBrand,theme.resolveTheme('christmas')),theme.logoSvg(salegoBrand,theme.resolveTheme('new-year')));
 assert.equal(JSON.stringify(salegoBrand),before);
});
test('logos estacionales conservan contraste sobre el encabezado y vista previa',()=>{
 for(const id of ['christmas','new-year']){
  const p=theme.resolveTheme(id);
  for(const color of [p.logo.foreground,p.logo.ribbon]){
   assert.match(color,/^#[0-9A-F]{6}$/i);
   for(const bg of [p.bg,...p.headerGradient])assert.ok(contrast(color,bg)>=4.5,id+' '+color+' / '+bg+' '+contrast(color,bg).toFixed(2));
  }
 }
});
test('si un logo sincronizado cambia sus roles conocidos, conserva el vector oficial sin adivinar colores',()=>{
 const brand={light:'<svg><path fill="#ABCDEF" d="M0 0"/><path fill="#E9BD70" d="M1 1"/></svg>',dark:'<svg><path fill="#FAF6EE" d="M0 0"/><path fill="#ABCDEF" d="M1 1"/></svg>'};
 assert.equal(theme.logoSvg(brand,theme.resolveTheme('christmas')),brand.light);
 assert.equal(theme.logoSvg(brand,theme.resolveTheme('new-year')),brand.dark);
});

// MX-23: a single conservative discovery/agenda gate and editable real purchases.
const discovery23=require('../src/salego/discovery-core');
const catalogCore23=require('../src/salego/core');
const screen23=require('../src/salego/screens-core');
const agendaToday='2026-12-29';
const agendaOffer={id:'agenda-a',name:'Mercado Ñandú',bank:'Bci',category:'Supermercados',discount:'20%',card:'Crédito',terms:'Confirma condiciones oficiales',url:'https://example.com/a',checked:agendaToday,start:'2026-12-29',end:'2027-01-04',days:[0,1,2,3,4,5,6]};
const fixtureWeek=(rows,banks=[],cards=[],saved=[],interests=[])=>discovery23.buildWeek(rows,agendaToday,banks,cards,saved,interests);
test('MX-23 agenda cruza año/mes con siete fechas exactas y no inventa calendario',()=>{
 const dates={...agendaOffer,dates:['2026-12-29','2027-01-01']};
 const w=fixtureWeek([dates]);
 assert.deepEqual(w.map(d=>d.date),['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04']);
 assert.deepEqual(w.map(d=>d.items.length),[1,0,0,1,0,0,0]);
 assert.deepEqual(discovery23.buildWeek([agendaOffer],'2026-02-30'),[]);
});
test('MX-23 excluye vencidas, privadas, revisiones futuras y stale, horas o días sin confirmar',()=>{
 const bad=[
  {...agendaOffer,id:'expired',end:'2026-12-28',start:'2026-12-20'},
  {...agendaOffer,id:'stale',checked:'2026-12-21'},
  {...agendaOffer,id:'future-review',checked:'2026-12-30'},
  {...agendaOffer,id:'required',required_plan:'Plan X'},
  {...agendaOffer,id:'private',private:true},
  {...agendaOffer,id:'pending',status:'pending'},
  {...agendaOffer,id:'no-schedule',days:undefined},
  {...agendaOffer,id:'unknown',day_unknown59:true},
  {...agendaOffer,id:'limited',hours:[{start:'18:00',end:'19:00'}]},
  {id:'conditional-membership',name:'Member',scope:'conditional',checked:agendaToday,start:agendaToday,end:'2027-01-04'}
 ];
 const w=fixtureWeek(bad);
 assert.ok(w.every(d=>d.items.length===0));
});
test('MX-23 agenda usa evidencia de hoy y también la ventana de revisión de cada fecha futura',()=>{
 const w=fixtureWeek([{...agendaOffer,checked:'2026-12-23',excluded_dates:['2026-12-30']},{...agendaOffer,id:'starts',start:'2027-01-01'}]);
 assert.deepEqual(w.map(d=>d.items.map(i=>i.offer.id)),[['agenda-a'],[],[],['starts'],['starts'],['starts'],['starts']]);
});
test('MX-23 personaliza por banco compatible e interés antes de porcentaje, no mezcla porcentajes variables',()=>{
 const rows=[
  {...agendaOffer,id:'other-bank',bank:'Santander',discount:'70%'},
  {...agendaOffer,id:'restaurant',category:'Gastronomía',discount:'50%'},
  {...agendaOffer,id:'variable',discount:'Hasta 90%'},
  {...agendaOffer,id:'preferred',discount:'30%'},
  {...agendaOffer,id:'mismatch',card:'Débito',discount:'80%'}
 ];
 const card={bank:'Bci',type:'Crédito',network:'',tier:'',plan:''};
 const items=fixtureWeek(rows,['Bci'],[card],['other-bank'],['Súper'])[0].items;
 assert.deepEqual(items.map(x=>x.offer.id).slice(0,3),['preferred','variable','restaurant']);
 assert.equal(items.find(x=>x.offer.id==='mismatch').wallet,false);
 assert.equal(items.find(x=>x.offer.id==='other-bank').favorite,true);
 assert.deepEqual(discovery23.scopeItems(items,'wallet').map(x=>x.offer.id),['preferred','variable','restaurant']);
 assert.deepEqual(discovery23.scopeItems(items,'favorites').map(x=>x.offer.id),['other-bank']);
 assert.equal(discovery23.scopeItems(items,'all').length,5);
});
test('MX-23 planes reciben el día elegido si está confirmado y nunca inventan fechas',()=>{
 const w=fixtureWeek([{...agendaOffer,dates:['2026-12-30','2027-01-02']}]);
 assert.equal(discovery23.planDate(w,agendaOffer.id,'2027-01-02'),'2027-01-02');
 assert.equal(discovery23.planDate(w,agendaOffer.id,'2027-01-03'),'2026-12-30');
 assert.equal(discovery23.planDate(w,'unavailable'),null);
 assert.equal(screen23.planChoices([agendaOffer],[agendaOffer.id],'2027-01-02',agendaToday).length,1);
});
test('MX-23 no duplica identificadores y mantiene variantes con IDs distintos, no modifica el catálogo',()=>{
 const rows=[agendaOffer,{...agendaOffer},{...agendaOffer,id:'variant',discount:'40%',card:'Débito'}];
 const before=JSON.stringify(rows);
 assert.equal(fixtureWeek(rows)[0].items.length,2);
 assert.equal(JSON.stringify(rows),before);
});
test('MX-23 catálogo real: calendario de hoy coincide con filtro confirmado y proyección no pasa ningún gate',()=>{
 const data=require('../src/salego/catalog-data').dataset,cut='2026-12-26';
 const rows=catalogCore23.merged(data,cut),week=discovery23.buildWeek(rows,cut);
 assert.equal(week[0].items.length,catalogCore23.select(rows,{q:'',onlyToday:true,banks:[]},cut).length);
 assert.ok(week[0].items.length>0);
 for(const d of week)for(const item of d.items){
  assert.ok(catalogCore23.eligible(item.offer,cut));
  assert.ok(catalogCore23.availability(item.offer,d.date).today);
  assert.ok(screen23.planChoices(rows,[item.offer.id],d.date,cut).some(x=>x.id===item.offer.id));
 }
});
test('MX-23 búsqueda por varias palabras independiente del orden y de acentos',()=>{
 const row={...agendaOffer,category:'Supermercados'};
 for(const q of ['BCI ñandú','CRéDITO mercado 20%','súper bci mercado','20% bci crédito'])
  assert.equal(catalogCore23.select([row],{q,banks:[]},agendaToday).length,1);
 assert.equal(catalogCore23.select([row],{q:'bci inventado',banks:[]},agendaToday).length,0);
});
test('MX-23 editar una compra mantiene ID, origen y estimación, no suma dos veces',()=>{
 const old={id:'purchase23',name:'Mercado',date:'2026-12-22',amount:1000,paid:5000,category:'Súper',estimate:1200,offerId:'original'};
 const updated=screen23.revisePurchase(old,{name:'Mercado corregido',date:'2026-12-22',paid:'6000',saved:'2000',category:'Súper'},agendaToday);
 assert.deepEqual(updated,{id:old.id,name:'Mercado corregido',date:old.date,amount:2000,paid:6000,category:'Súper',estimate:1200,offerId:'original'});
 const ledger=[old].map(e=>e.id===old.id?updated:e);
 const summary=screen23.summarize(ledger,[],[],'2026-12');
 assert.equal(ledger.length,1);assert.equal(summary.saved,2000);assert.equal(summary.paid,6000);
 assert.equal(old.paid,5000);
});
test('MX-23 corrige un registro antiguo sin inventar pago ni origen',()=>{
 const legacy={id:'legacy23',name:'Mercado',date:'2026-12-20',amount:500};
 const input={name:'Mercado',date:legacy.date,paid:'',saved:'500',category:'Súper'};
 assert.equal(screen23.revisePurchase(legacy,input,agendaToday),null);
 const revised=screen23.revisePurchase(legacy,{...input,paid:'10000'},agendaToday);
 assert.equal(revised.id,legacy.id);
 assert.equal(revised.paid,10000);
 assert.ok(!('estimate' in revised)&&!('offerId' in revised));
});
test('MX-23 no acepta editar compras con montos inválidos o fecha futura',()=>{
 const old={id:'r23',name:'Mercado',date:'2026-12-20',amount:500,paid:10000};
 const good={name:old.name,date:old.date,paid:'10000',saved:'500',category:'Súper'};
 for(const override of [{date:'2027-01-01'},{saved:'-500'},{paid:'abc'},{name:''},{category:'Inválida'}])assert.equal(screen23.revisePurchase(old,{...good,...override},agendaToday),null);
 assert.equal(screen23.revisePurchase(null,good,agendaToday),null);
});

const daily24=require('../src/salego/daily-core');
const day24='2026-12-26';
const favorite24={...promo,id:'fav24',name:'Mercado',checked:day24,start:day24,end:'2026-12-29',days:[0,1,2,3,4,5,6]};
const item24={id:'x',name:' Arroz ',category:'Súper',quantity:' 2 kg ',done:false};
test('MX-24 migra datos ausentes y depura lista, meta y avisos sin mutar originales',()=>{
 assert.deepEqual(daily24.clean(null),{items:[],goal:null,readDay:'',readIds:[]});
 const raw={items:[item24,{...item24,name:'Duplicado'},{...item24,id:'bad',category:'incorrecta'},null],goal:-1,readDay:'2026-02-30',readIds:['x']};
 const before=JSON.stringify(raw),cleaned=daily24.clean(raw);
 assert.deepEqual(cleaned.items,[{...item24,name:'Arroz',quantity:'2 kg'}]);
 assert.equal(cleaned.goal,null);assert.equal(cleaned.readDay,'');assert.deepEqual(cleaned.readIds,[]);assert.equal(JSON.stringify(raw),before);
});
test('MX-24 lista crea, edita en el mismo ID, completa, elimina y reutiliza',()=>{
 const first=daily24.upsert([],item24,'x'),checked=daily24.toggle(first,'x');
 assert.equal(checked[0].done,true);assert.equal(first[0].done,false);
 const edited=daily24.upsert(checked,{name:'Pasta',category:'Súper',quantity:'1'},'x');
 assert.deepEqual(edited,[{id:'x',name:'Pasta',category:'Súper',quantity:'1',done:true}]);
 assert.deepEqual(daily24.reuse(edited),[{...edited[0],done:false}]);
 assert.deepEqual(edited.filter(x=>x.id!=='x'),[]);
 assert.equal(daily24.upsert(first,{...item24,name:'   '},'b'),null);
});
test('MX-24 límite de lista no elimina artículos ni impide editar al alcanzar capacidad',()=>{
 const all=Array.from({length:daily24.MAX_ITEMS},(_,i)=>({...item24,id:String(i)}));
 assert.equal(daily24.upsert(all,item24,'new'),null);
 assert.equal(daily24.upsert(all,{...item24,name:'Editado'},'0').length,all.length);
 assert.equal(daily24.clean({items:[...all,item24]}).items.length,all.length);
});
test('MX-24 agenda del día y término de vigencia se distinguen, no notifica ofertas no guardadas, vencidas o sin revisión',()=>{
 const rows=[favorite24,{...favorite24,id:'unknown',days:[]},{...favorite24,id:'private',paid_only:true},
  {...favorite24,id:'old',checked:'2026-12-01'},{...favorite24,id:'expired',end:'2026-12-25'},
  {...favorite24,id:'unsaved'}];
 const a=daily24.notices(rows,rows.slice(0,-1).map(o=>o.id),[],[],[],[],[],day24);
 assert.equal(a.filter(n=>n.kind==='agenda').length,1);
 assert.match(a.find(n=>n.kind==='agenda').title,/^1 favorito /);
 assert.deepEqual(a.filter(n=>n.kind==='offer').map(n=>n.offerId),['fav24','unknown']);
 assert.equal(daily24.notices(rows,[],[],[],[],[],[],day24).length,0);
});
test('MX-24 planes de hoy o mañana conservan recordatorio cuando falta un calendario confirmado',()=>{
 const plans=[{id:'today',name:'Compra',date:day24,offerIds:['fav24']},{id:'tomorrow',name:'Salida',date:'2026-12-27',offerIds:['missing']},{id:'old',name:'Anterior',date:'2026-12-25',offerIds:[]},{id:'later',name:'Próximo',date:'2027-01-01',offerIds:[]}];
 const a=daily24.notices([favorite24],[],plans,[],[],[],[],day24);
 assert.deepEqual(a.map(n=>n.kind),['plans','plans']);
 assert.match(a[0].description,/1 de 1/);assert.match(a[1].description,/0 de 1/);
});
test('MX-24 membresías solo avisan campañas guardadas, fechadas y recientes sin afirmar elegibilidad',()=>{
 const program={id:'tel',kind:'telefonia',name:'Telco'};
 const campaign={id:'campaign',programId:program.id,name:'Prueba',provider:'Telco',category:'Compras',discount:'25%',start:day24,end:'2026-12-28',checked:day24,windowLabel:'diciembre',requirement:'clientes',terms:'términos',url:'https://example.com',scope:'conditional',status:'verified'};
 const undated={id:'directory',programId:program.id,name:'Directorio',category:'Compras',offerLabel:'beneficio',checked:day24,requirement:'clientes',terms:'términos',url:'https://example.com',status:'published'};
 const a=daily24.notices([],[],[],['tel:campaign','tel:directory','tel:old'],[program],[campaign,{...campaign,id:'old',checked:'2026-12-01'}],[undated],day24);
 assert.equal(a.length,1);assert.equal(a[0].kind,'telefonia');assert.match(a[0].description,/requisitos/);
});
test('MX-24 lecturas conservan avisos accesibles, distinguen nuevos y reinician al siguiente día',()=>{
 const base=daily24.clean({items:[item24],goal:10000}),a=[{id:'a'},{id:'b'}];
 const state=daily24.read(base,['a'],day24);
 assert.deepEqual(daily24.unread(state,a,day24),[{id:'b'}]);
 const done=daily24.read(state,['b','a'],day24);
 assert.deepEqual(done.readIds,['a','b']);assert.equal(daily24.unread(done,a,day24).length,0);
 assert.deepEqual(daily24.unread(done,a,'2026-12-27'),a);
 assert.deepEqual(daily24.read(done,['b'],'2026-12-27').readIds,['b']);
 assert.deepEqual(daily24.clean(JSON.parse(JSON.stringify(done))),done);
 assert.equal(done.goal,base.goal);assert.deepEqual(done.items,base.items);
});
test('MX-24 meta de mes actual usa ahorro registrado y no estimado ni de otro mes',()=>{
 const summary=c.summarize([{date:day24,amount:3000,paid:5000,estimate:10000},{date:'2026-11-30',amount:9000,paid:10000}],[],[],'2026-12');
 assert.deepEqual(daily24.goalProgress(10000,summary.saved),{target:10000,saved:3000,remaining:7000,percent:30,reached:false});
 assert.deepEqual(daily24.goalProgress(1000,3000),{target:1000,saved:3000,remaining:0,percent:100,reached:true});
 for(const g of [null,0,-1,Infinity,1.5,'1000'])assert.equal(daily24.goalProgress(g,1000).target,null);
 assert.equal(daily24.goalProgress(1000,NaN).saved,0);
});

const personal25=require('../src/salego/personal-core');
test('MX-25 sin coincidencias personales no presenta recomendaciones ficticias',()=>{
 const rows=[agendaOffer];
 assert.deepEqual(personal25.recommendations(fixtureWeek(rows),agendaToday,[]),[]);
 const r=personal25.recommendations(fixtureWeek(rows),agendaToday,[{category:'Súper',done:true}]);
 assert.deepEqual(r,[]);
});
test('MX-25 recomendaciones combinan billetera, lista pendiente, favoritos e intereses; se deduplican por ID',()=>{
 const rows=[agendaOffer,{...agendaOffer,id:'variant25',card:'Débito',discount:'30%'}];
 const cards=[{bank:'Bci',type:'Crédito',network:'',tier:'',plan:''}];
 const week=fixtureWeek(rows,['Bci'],cards,[agendaOffer.id],['Súper']);
 const shopping=[{category:'Súper',done:false}],before=JSON.stringify([week,shopping]);
 const r=personal25.recommendations(week,agendaToday,shopping);
 assert.equal(r.length,2);assert.equal(r[0].offer.id,agendaOffer.id);
 assert.deepEqual(r[0].reasons,['wallet','list','favorite','interest']);
 assert.deepEqual(r[1].reasons,['list','interest']);
 assert.equal(r[0].date,agendaToday);assert.equal(JSON.stringify([week,shopping]),before);
});
test('MX-25 excluye rubros completados y respeta fechas futuras respaldadas',()=>{
 const later={...agendaOffer,id:'later25',start:'2027-01-01'};
 const rows=[later,{...agendaOffer,id:'stale25',checked:'2026-12-01'},{...agendaOffer,id:'unknown25',days:[]},{...agendaOffer,id:'limited25',hours:[{start:'10:00',end:'11:00'}]}];
 const week=fixtureWeek(rows);
 const r=personal25.recommendations(week,agendaToday,[{category:'Súper',done:false}]);
 assert.deepEqual(r.map(x=>[x.offer.id,x.date]),[['later25','2027-01-01']]);
 assert.deepEqual(personal25.recommendations(week,agendaToday,[{category:'Súper',done:true}]),[]);
});
test('MX-25 no adelanta revisión futura ni confunde campaña condicional con ficha bancaria',()=>{
 const rows=[{...agendaOffer,checked:'2027-01-01'}, {...agendaOffer,id:'campaign25',bank:'',scope:'conditional'},{...agendaOffer,id:'expired25',end:'2026-12-28'}];
 const synthetic=[{date:agendaToday,items:rows.map(offer=>({offer,wallet:true,favorite:true,interest:true}))}];
 assert.equal(personal25.recommendations(synthetic,agendaToday,[]).length,0);
});
test('MX-25 comparador deduplica, conserva variantes y limita a tres sin reemplazar selección',()=>{
 const rows=Array.from({length:4},(_,i)=>({...agendaOffer,id:String(i),discount:(20+i)+'%'}));
 assert.deepEqual(personal25.cleanCompare(['1','1','99','0','2','3'],rows),['1','0','2']);
 const full=personal25.toggleCompare(['0','1','2'],'3',rows,agendaToday);
 assert.deepEqual(full,{ids:['0','1','2'],status:'full'});
 assert.deepEqual(personal25.toggleCompare(full.ids,'1',rows,agendaToday),{ids:['0','2'],status:'removed'});
 assert.deepEqual(personal25.toggleCompare(['0','2'],'3',rows,agendaToday),{ids:['0','2','3'],status:'added'});
 assert.deepEqual(personal25.cleanCompare(null,rows),[]);
});
test('MX-25 comparación permite leer y quitar fichas guardadas por verificar, pero no añadirlas',()=>{
 const stale={...agendaOffer,id:'stale',checked:'2026-12-01',end:'2026-12-25'};
 assert.equal(personal25.toggleCompare([],'stale',[stale],agendaToday).status,'unavailable');
 const [d]=personal25.comparison([stale],['stale'],agendaToday);
 assert.equal(d.fresh,false);assert.equal(d.status,'Por verificar');assert.equal(d.directPercent,null);
 assert.deepEqual(personal25.toggleCompare(['stale'],'stale',[stale],agendaToday),{ids:[],status:'removed'});
});
test('MX-25 comparación no inventa mínimo ni tope o porcentaje: conserva texto y diferencias de tipo',()=>{
 const variable={...agendaOffer,id:'var25',discount:'Hasta 40%'};
 const fixed={...agendaOffer,id:'fixed25',discount:'$5.000',minimum_clp:25000};
 const rows=[agendaOffer,variable,fixed],before=JSON.stringify(rows);
 const r=personal25.comparison(rows,rows.map(x=>x.id),agendaToday);
 assert.equal(r[0].directPercent,20);assert.equal(r[1].directPercent,null);assert.equal(r[2].directPercent,null);
 assert.equal(r[0].minimum,'No precisada');assert.equal(r[2].minimum,catalogCore23.money(25000));
 assert.equal(r[1].cap,'No precisado');assert.equal(r[1].offer.discount,'Hasta 40%');assert.equal(JSON.stringify(rows),before);
});
test('MX-25 resumen lunes-domingo cruza año, mes y respeta el día de corte',()=>{
 assert.deepEqual(personal25.weekBounds('2027-01-01'),{start:'2026-12-28',end:'2027-01-03',through:'2027-01-01'});
 assert.deepEqual(personal25.weekBounds('2027-01-03'),{start:'2026-12-28',end:'2027-01-03',through:'2027-01-03'});
 assert.deepEqual(personal25.weekBounds('2027-01-04',-1),{start:'2026-12-28',end:'2027-01-03',through:'2027-01-03'});
 assert.equal(personal25.weekBounds('2026-02-30'),null);
});
test('MX-25 ahorro semanal excluye fechas futuras, gastos y estimaciones como ahorro, distingue montos faltantes',()=>{
 const entries=[
  {id:'a',date:'2026-12-28',amount:1200,paid:4000,estimate:10000,category:'Súper'},
  {id:'b',date:'2027-01-01',amount:800,category:'Farmacias'},
  {id:'c',date:'2027-01-02',amount:9000,paid:10000},
  {id:'d',date:'2026-12-27',amount:7000,paid:10000},
  {id:'bad',date:'2026-12-30',amount:-50,paid:10000}
 ];
 const before=JSON.stringify(entries),w=personal25.weekly(entries,'2027-01-01');
 assert.equal(w.saved,2000);assert.equal(w.paid,4000);assert.equal(w.count,2);assert.equal(w.missing,1);
 assert.deepEqual(w.days.map(x=>x.saved),[1200,0,0,0,800,null,null]);
 assert.deepEqual(w.groups.map(x=>[x.category,x.saved]),[['Súper',1200],['Farmacias',800]]);
 assert.equal(w.delta,null);assert.equal(JSON.stringify(entries),before);
});
test('MX-25 compara el mismo tramo de días y actualiza el cálculo ante correcciones del registro',()=>{
 const entries=[{id:'cur',date:'2027-01-05',amount:1000,paid:3500},{id:'prev',date:'2026-12-29',amount:500,paid:7000},{id:'prev-late',date:'2027-01-02',amount:9000,paid:9000}];
 const w=personal25.weekly(entries,'2027-01-05');
 assert.deepEqual(w.previous,{start:'2026-12-28',through:'2026-12-29',saved:500,count:1});
 assert.equal(w.delta,500);
 assert.equal(personal25.weekly(entries.map(e=>e.id==='cur'?{...e,amount:50}:e),'2027-01-05').delta,-450);
 assert.equal(personal25.weekly(entries,'2027-01-05',-1).saved,9500);
 assert.equal(personal25.weekly(entries.filter(e=>e.id!=='cur'),'2027-01-05').delta,null);
});
test('MX-25 datos reales del catálogo: solo recomendaciones recientes, respaldadas y afines a señales personales',()=>{
 const cut='2026-12-26',rows=catalogCore23.merged(require('../src/salego/catalog-data').dataset,cut);
 const week=discovery23.buildWeek(rows,cut,['Bci'],[],[],['Súper']);
 const rec=personal25.recommendations(week,cut,[{category:'Farmacias',done:false}]);
 assert.ok(rec.length>0);assert.equal(new Set(rec.map(r=>r.offer.id)).size,rec.length);
 for(const r of rec){
  assert.ok(catalogCore23.eligible(r.offer,cut));
  assert.ok(catalogCore23.availability(r.offer,r.date).today);
  assert.ok(r.reasons.length>0);
 }
});

const assistant26=require('../src/salego/assistant-core');
const shop26=[{id:'rice',name:'Arroz',category:'Súper',quantity:'2 kg',done:false},{id:'soap',name:'Jabón',category:'Compras',quantity:'',done:false},{id:'done',name:'Pan',category:'Súper',quantity:'',done:true}];
test('MX-26 restaura fechas por ID, conserva un único plan por artículo y elimina referencias huérfanas',()=>{
 const raw=[{itemId:'rice',date:'2026-12-29'},{itemId:'rice',date:'2026-12-30'},{itemId:'missing',date:'2026-12-29'},{itemId:'soap',date:'2026-02-30'},null];
 const before=JSON.stringify(raw);
 assert.deepEqual(assistant26.cleanSchedule(null,shop26),[]);
 assert.deepEqual(assistant26.cleanSchedule(raw,shop26),[{itemId:'rice',date:'2026-12-29'}]);
 assert.deepEqual(assistant26.cleanSchedule(raw,shop26.filter(x=>x.id!=='rice')),[]);
 assert.equal(JSON.stringify(raw),before);
});
test('MX-26 planifica y reprograma lista sin crear duplicados ni registrar compras',()=>{
 const scheduled=assistant26.scheduleFor([],shop26,'rice','2026-12-29','2026-12-29');
 assert.deepEqual(scheduled,[{itemId:'rice',date:'2026-12-29'}]);
 const moved=assistant26.scheduleFor(scheduled,shop26,'rice','2027-01-03','2026-12-29');
 assert.deepEqual(moved,[{itemId:'rice',date:'2027-01-03'}]);assert.equal(scheduled[0].date,'2026-12-29');
 assert.equal(shop26[0].done,false);
 for(const [id,date] of [['rice','2026-12-28'],['rice','2027-01-05'],['rice','2027-02-30'],['done','2026-12-30'],['missing','2026-12-30']])assert.equal(assistant26.scheduleFor(moved,shop26,id,date,'2026-12-29'),null);
});
test('MX-26 conserva programación anterior para reprogramar, incluso si el artículo se completó',()=>{
 const old=[{itemId:'done',date:'2026-12-25'},{itemId:'rice',date:'2026-12-20'}];
 assert.deepEqual(assistant26.cleanSchedule(old,shop26),old);
 assert.deepEqual(assistant26.scheduleFor(old,shop26,'rice','2026-12-30','2026-12-29'),[{itemId:'done',date:'2026-12-25'},{itemId:'rice',date:'2026-12-30'}]);
});
test('MX-26 hábitos son registros reales en días distintos y ventana de 28 días, no simulaciones',()=>{
 const records=[
  {date:'2026-12-02',category:'Supermercado',amount:100,paid:400},
  {date:'2026-12-29',category:'Súper',amount:300,paid:500,estimate:99999},
  {date:'2026-12-01',category:'Súper',amount:5000},
  {date:'2026-12-30',category:'Súper',amount:4000},
  {date:'2026-12-29',category:'Farmacias',amount:30},
  {date:'2026-12-29',category:'Farmacias',amount:50},
  {date:'2026-12-12',category:'Súper',amount:-50},
  {date:'2026-12-20',category:'Súper',estimate:8000}
 ];
 assert.deepEqual(assistant26.habits(records,'2026-12-29'),[{category:'Súper',count:2,saved:400,days:2}]);
});
test('MX-26 calendario combina señales y rubros habituales, con fechas únicas y cruce de año',()=>{
 const week=fixtureWeek([agendaOffer,{...agendaOffer,id:'variant26',card:'Débito',category:'Farmacias'}],['Bci'],[{bank:'Bci',type:'Crédito',network:'',tier:'',plan:''}],[agendaOffer.id],['Súper']);
 const days=assistant26.calendar(week,agendaToday,[{...shop26[0]}],[{category:'Farmacias'}]);
 assert.equal(days.length,7);assert.equal(days[6].date,'2027-01-04');
 assert.deepEqual(days[0].items[0].reasons,['wallet','list','favorite','interest']);
 assert.deepEqual(days[0].items[1].reasons,['habit']);
 const repeats=assistant26.recurring(days);
 assert.equal(repeats.length,2);assert.equal(repeats[0].dates.length,7);
 assert.equal(new Set(repeats[0].dates).size,repeats[0].dates.length);
});
test('MX-26 calendario excluye revisiones obsoletas, horarios limitados, fecha futura sin respaldo y ofertas sin señales',()=>{
 const rows=[agendaOffer,{...agendaOffer,id:'stale26',checked:'2026-12-01'}, {...agendaOffer,id:'hours26',hours:[{start:'10:00',end:'11:00'}]}, {...agendaOffer,id:'unknown26',days:[]}, {...agendaOffer,id:'future26',checked:'2027-01-01'}, {...agendaOffer,id:'unrelated26',category:'Transporte'}];
 const synthetic=[{date:agendaToday,items:rows.map(offer=>({offer,wallet:false,favorite:false,interest:false}))},{date:'2027-01-04',items:[{offer:{...agendaOffer,id:'end26',checked:'2026-12-24'},wallet:true,favorite:false,interest:false}]}];
 const days=assistant26.calendar(synthetic,agendaToday,shop26,[]);
 assert.deepEqual(days[0].items.map(x=>x.offer.id),[agendaOffer.id]);
 assert.ok(days.slice(1).every(d=>d.items.length===0));
 assert.deepEqual(assistant26.recurring(days),[]);
});
test('MX-26 estadísticas actuales cortan fechas futuras y periodos anteriores incluyen su cierre calendario',()=>{
 assert.deepEqual(assistant26.bounds('2027-01-01','month',0),{start:'2027-01-01',end:'2027-01-31',through:'2027-01-01'});
 assert.deepEqual(assistant26.bounds('2027-01-01','month',-1),{start:'2026-12-01',end:'2026-12-31',through:'2026-12-31'});
 assert.deepEqual(assistant26.bounds('2024-03-01','month',-1),{start:'2024-02-01',end:'2024-02-29',through:'2024-02-29'});
 assert.deepEqual(assistant26.bounds('2027-01-01','year',-1),{start:'2026-01-01',end:'2026-12-31',through:'2026-12-31'});
 assert.equal(assistant26.bounds('2027-02-30','month',0),null);
 assert.equal(assistant26.bounds('2027-01-01','year',1),null);
});
test('MX-26 estadísticas mensuales agregan tramos, montos reales y pagos faltantes sin inferencias',()=>{
 const e=[{date:'2026-12-01',amount:100,paid:500,category:'Súper',estimate:9000},{date:'2026-12-07',amount:200,paid:600,category:'Compras'},{date:'2026-12-08',amount:300,category:'Súper'},{date:'2026-12-27',amount:10000,paid:10000},{date:'2026-11-30',amount:10000,paid:10000},{date:'2026-12-10',amount:-10},{date:'2026-12-10',estimate:2500}];
 const before=JSON.stringify(e),s=assistant26.statistics(e,'2026-12-26','month');
 assert.equal(s.saved,600);assert.equal(s.paid,1100);assert.equal(s.count,3);assert.equal(s.missing,1);
 assert.deepEqual(s.bins.map(b=>b.saved),[300,300,0,0,null]);
 assert.deepEqual(s.groups.map(g=>[g.category,g.saved]),[['Súper',400],['Compras',200]]);
 assert.equal(JSON.stringify(e),before);
});
test('MX-26 estadísticas anuales contabilizan solo meses transcurridos y reaccionan a correcciones',()=>{
 const e=[{id:'x',date:'2026-01-15',amount:400,paid:2000},{id:'y',date:'2026-02-15',amount:500,paid:3000},{id:'z',date:'2026-04-01',amount:4000},{id:'old',date:'2025-12-31',amount:999}];
 const s=assistant26.statistics(e,'2026-03-01','year');
 assert.equal(s.saved,900);assert.equal(s.paid,5000);assert.equal(s.bins.length,12);
 assert.deepEqual(s.bins.map(b=>b.saved),[400,500,0,null,null,null,null,null,null,null,null,null]);
 assert.equal(assistant26.statistics(e.map(x=>x.id==='x'?{...x,amount:50}:x),'2026-03-01','year').saved,550);
 assert.equal(assistant26.statistics(e,'2026-03-01','year',-1).saved,999);
});
test('MX-26 calendario sobre catálogo móvil real respeta todas las puertas de evidencia',()=>{
 const date='2026-12-26',rows=catalogCore23.merged(require('../src/salego/catalog-data').dataset,date);
 const days=assistant26.calendar(discovery23.buildWeek(rows,date,['Bci'],[],[],['Súper']),date,shop26,[{category:'Farmacias'}]);
 assert.ok(days.some(d=>d.items.length>0));
 for(const d of days)for(const x of d.items){
  assert.ok(x.reasons.length);
  assert.ok(catalogCore23.eligible(x.offer,date));
  assert.ok(catalogCore23.availability(x.offer,d.date).today);
 }
 for(const x of assistant26.recurring(days))assert.ok(x.dates.length>=2&&x.dates.every(date=>days.find(d=>d.date===date).items.some(i=>i.offer.id===x.offer.id)));
});

const search27=require('../src/salego/search-core');
const muni27={id:'muni27',kind:'municipal',name:'Ñuñoa',program:'Tarjeta Vecino',region:'Región Metropolitana',status:'portal',url:'https://example.com/nunoa'};
const tel27={id:'tel27',kind:'telefonia',name:'Movistar',program:'Club',status:'unconfirmed',url:'https://example.com/club'};
const convenio27={id:'farm27',programId:muni27.id,name:'Farmacia Ñandú',category:'Farmacias',offerLabel:'20% informado',requirement:'Presentar tarjeta vecinal',terms:'Ver condiciones',status:'published',checked:agendaToday,url:'https://example.com/farm'};
const notice27={id:'notice27',programId:tel27.id,provider:'Movistar',name:'Club de compras',category:'Compras',discount:'Oferta publicada',requirement:'Según plan',terms:'Ver condiciones',status:'announcement',scope:'conditional',start:agendaToday,end:'2027-01-04',checked:agendaToday,url:'https://example.com/notice',windowLabel:'Consultar fechas',offerKind:'paid-addon'};
const standalone27={...notice27,id:'independent27',programId:'',name:'Mercado especial'};
const searchInput27={rows:[agendaOffer,{...agendaOffer,id:'debit27',card:'Débito'},{...agendaOffer,id:'stale27',checked:'2026-12-01'},{...agendaOffer,id:'private27',private:true}],programs:[muni27,tel27],campaigns:[notice27,standalone27],convenios:[convenio27,{...convenio27,id:'stale-member',checked:'2026-12-01'}],banks:['Bci'],cards:[{bank:'Bci',type:'Crédito',network:'',tier:'',plan:''}],selected:[muni27.id],today:agendaToday,query:'Mercado'};
const searchFor27=(query,other={})=>search27.searchCatalog({...searchInput27,query,...other});
test('MX-27 buscador elimina fichas obsoletas y privadas, conserva variantes y normaliza acentos',()=>{
 assert.deepEqual(searchFor27('   nandu BCI ').bank.map(x=>x.id).sort(),['agenda-a','debit27']);
 assert.equal(searchFor27('nandu bci',{mine:true}).bank[0].id,agendaOffer.id);
 assert.equal(searchFor27('nandu bci',{mine:true}).bank.length,1);
 assert.equal(searchFor27('nandu bci',{banks:[],cards:[],mine:true}).bank.length,0);
});
test('MX-27 busca simultáneamente atributos de programa y convenio, sin convertir convenios en ofertas bancarias',()=>{
 const r=searchFor27('farmacias nunoa');
 assert.equal(r.bank.length,0);assert.equal(r.municipal.length,1);assert.equal(r.municipal[0].key,'muni27:farm27');assert.equal(r.municipal[0].saved,true);
 assert.equal(r.telefonia.length,0);assert.equal(r.programs.length,0);
});
test('MX-27 directorio y campañas con requisitos diferenciados, selección de billetera respeta membresías',()=>{
 const r=searchFor27('movistar');assert.equal(r.programs[0].program.status,'unconfirmed');assert.equal(r.telefonia[0].item.offerKind,'paid-addon');
 assert.equal(searchFor27('movistar',{mine:true}).programs.length,0);assert.equal(searchFor27('movistar',{mine:true}).telefonia.length,0);
 assert.equal(searchFor27('mercado').conditional[0].id,standalone27.id);
 assert.equal(searchFor27('mercado',{mine:true}).conditional.length,0);
 assert.equal(searchFor27('vecinal',{mine:true}).programs[0].program.id,muni27.id);
});
test('MX-27 consulta vacía y no encontrada no generan sugerencias falsas, no muta catálogo',()=>{
 const before=JSON.stringify(searchInput27);
 assert.deepEqual(searchFor27('   '),{bank:[],municipal:[],telefonia:[],programs:[],conditional:[]});
 assert.deepEqual(searchFor27('xyz987xyz'),{bank:[],municipal:[],telefonia:[],programs:[],conditional:[]});
 searchFor27('movistar');assert.equal(JSON.stringify(searchInput27),before);
});
test('MX-27 historial desactivado por defecto y no conserva información previa sin consentimiento',()=>{
 const off=search27.cleanHistory({queries:['Mercado'],views:[agendaOffer.id]},searchInput27.rows);
 assert.deepEqual(off,{enabled:false,queries:[],views:[]});assert.equal(search27.rememberQuery(off,'Farmacias'),off);assert.equal(search27.rememberView(off,agendaOffer,agendaToday),off);
 assert.deepEqual(search27.setHistory(search27.setHistory(off,true),false),off);
});
test('MX-27 historial evita datos que parecen correo, número largo o URL, deduplica y mantiene límite',()=>{
 let h=search27.setHistory(search27.cleanHistory(null,[]),true);
 for(const q of ['a@b.cl','https://example.com','www.example.com','Rut 12.345.678','tarjeta 123456','1234567','a'.repeat(61)])assert.equal(search27.rememberQuery(h,q),h);
 for(const q of ['Ñuñoa','Nunoa','Bci','Itaú','Movistar','Claro','Farmacias','Súper'])h=search27.rememberQuery(h,q);
 assert.deepEqual(h.queries,['Súper','Farmacias','Claro','Movistar','Itaú','Bci']);
 const recent=search27.rememberQuery(search27.rememberQuery(h,'Ñuñoa'),'Nunoa');
 assert.equal(recent.queries[0],'Nunoa');assert.equal(recent.queries.filter(x=>catalogCore23.norm(x)==='nunoa').length,1);
});
test('MX-27 restaura datos válidos, omite referencias inexistentes y oculta vistas sin revisión reciente',()=>{
 const h=search27.cleanHistory({enabled:true,queries:['Ñuñoa','nunoa','12345678','Bci'],views:['missing','stale27',agendaOffer.id,agendaOffer.id]},searchInput27.rows);
 assert.deepEqual(h.queries,['Ñuñoa','Bci']);assert.deepEqual(h.views,['stale27',agendaOffer.id]);
 assert.deepEqual(search27.recentViews(h,searchInput27.rows,agendaToday).map(x=>x.id),[agendaOffer.id]);
 assert.equal(search27.rememberView(h,searchInput27.rows[2],agendaToday),h);
 assert.equal(search27.rememberView(h,agendaOffer,agendaToday).views[0],agendaOffer.id);
});
test('MX-27 texto compartido de banco incluye fuente, tarjeta y vigencia sin datos de billetera',()=>{
 const msg=search27.bankMessage({...agendaOffer,minimum_clp:5000},agendaToday);
 assert.ok(msg.includes(agendaOffer.url));assert.ok(msg.includes('Crédito'));assert.ok(msg.includes(agendaOffer.end));assert.ok(msg.includes('Compra mínima informada'));assert.ok(msg.includes('cupos y elegibilidad'));
 assert.equal(search27.bankMessage(searchInput27.rows[2],agendaToday),null);
 assert.equal(search27.bankMessage({...agendaOffer,url:'http://example.com'},agendaToday),null);
});
test('MX-27 mensajes de membresía distinguen vigencia desconocida, anuncio y pago adicional',()=>{
 const msg=search27.memberMessage(convenio27,muni27,agendaToday);assert.ok(msg.includes('Sin fecha final publicada'));assert.ok(msg.includes(convenio27.url));assert.ok(msg.includes('No confirma elegibilidad'));
 const t=search27.memberMessage(notice27,tel27,agendaToday);assert.ok(t.includes('Suscripción adicional de pago'));assert.ok(t.includes('Anuncio'));assert.ok(t.includes(notice27.requirement));
 assert.equal(search27.memberMessage(notice27,muni27,agendaToday),null);
 assert.equal(search27.memberMessage({...convenio27,checked:'2026-12-01'},muni27,agendaToday),null);
});
test('MX-27 catálogo real conserva gates y muestra Movistar como directorio separado',()=>{
 const today='2026-12-26',rows=catalogCore23.merged(require('../src/salego/catalog-data').dataset,today);
 const input={rows,programs:require('../src/salego/programs.json'),campaigns:require('../src/salego/program-campaigns.json'),convenios:require('../src/salego/program-convenios.json'),banks:['Bci'],cards:[],selected:[],today};
 assert.ok(search27.searchCatalog({...input,query:'movistar'}).programs.some(x=>x.program.name.includes('Movistar')));
 const grocery=search27.searchCatalog({...input,query:'súper'});
 assert.ok(grocery.bank.length>0);assert.ok(grocery.bank.every(x=>catalogCore23.eligible(x,today)));
});

const watch28=require('../src/salego/watch-core');
const shop28={...agendaOffer,id:'shop28',name:'Cruz Verde — miércoles',category:'Farmacias'};
const shopOther28={...shop28,id:'shopOther28',name:'Cruz Verde — pago Bci',card:'Débito',end:'2027-01-01'};
const near28={...shop28,id:'near28',end:'2026-12-31',days:[]};
const other28={...agendaOffer,id:'other28',name:'Otra farmacia',category:'Farmacias'};
const stale28={...shop28,id:'stale28',checked:'2026-12-01'};
const private28={...shop28,id:'private28',paid_only:true};
const rows28=[shop28,shopOther28,near28,other28,stale28,private28];
const initial28=watch28.observe(watch28.clean(null),rows28,agendaToday);
const followed28=watch28.toggle(initial28,'cruz verde',rows28,agendaToday).state;
const input28={rows:rows28,state:followed28,today:agendaToday,banks:['Bci'],cards:[],interests:[],saved:[]};
const pick28=(p,patch={})=>watch28.personalized({...input28,...patch,state:{...followed28,...patch.state,prefs:{...followed28.prefs,...p}}});
test('MX-28 migración conserva recordatorios existentes y no crea novedades al instalar',()=>{
 assert.deepEqual(initial28.added,[]);assert.equal(initial28.prefs.favorites,true);assert.equal(initial28.prefs.plans,true);assert.equal(initial28.prefs.interests,false);assert.equal(initial28.prefs.paused,false);
 assert.equal(watch28.personalized({...input28,state:initial28}).today.length,0);
 const baseline=watch28.clean({follows:[{key:'cruz verde',label:'Cruz Verde'},{key:'cruz verde',label:'Cruz Verde'},{key:'bad',label:'wrong'}],prefs:{interests:'true',paused:true}});
 assert.equal(baseline.follows.length,1);assert.equal(baseline.prefs.interests,false);assert.equal(baseline.prefs.paused,true);
});
test('MX-28 agrupa variantes explícitas por nombre normalizado sin mezclar marcas parecidas',()=>{
 assert.equal(watch28.merchantKey({name:' Crúz  Verde — Otra campaña'}),'cruz verde');
 assert.notEqual(watch28.merchantKey({name:'Cruz Verde Express'}),'cruz verde');
 const group=watch28.directory([...rows28,shop28],followed28,agendaToday).find(g=>g.key==='cruz verde');
 assert.equal(group.followed,true);assert.deepEqual(group.rows.map(x=>x.id),['shop28','shopOther28','near28']);assert.equal(watch28.directory(rows28,followed28,agendaToday).length,2);
});
test('MX-28 seguir y dejar de seguir no altera favoritos ni depende de que continúe el beneficio',()=>{
 const absent=watch28.directory([],followed28,agendaToday)[0];assert.equal(absent.key,'cruz verde');assert.equal(absent.rows.length,0);
 assert.equal(watch28.toggle(followed28,'cruz verde',[],agendaToday).status,'removed');
 assert.equal(watch28.toggle(initial28,'cruz verde',[stale28],agendaToday).status,'unavailable');
 assert.equal(watch28.toggle(initial28,'unknown',rows28,agendaToday).state,initial28);
 assert.equal(watch28.clean(JSON.parse(JSON.stringify(followed28))).follows[0].label,'Cruz Verde');
});
test('MX-28 límite de 50 no elimina seguimiento previo y conserva la acción de quitar',()=>{
 const state={...initial28,follows:Array.from({length:watch28.MAX_FOLLOWS},(_,i)=>({key:'merchant'+i,label:'merchant'+i}))};
 assert.equal(watch28.toggle(state,'cruz verde',rows28,agendaToday).status,'full');
 assert.equal(watch28.toggle(state,'merchant0',rows28,agendaToday).state.follows.length,49);
});
test('MX-28 personaliza por comercio y separa vencimiento de hoy sin incluir privadas ni obsoletas',()=>{
 const r=pick28({});
 assert.deepEqual(r.ending.map(x=>x.offer.id).sort(),['near28','shopOther28']);
 assert.deepEqual(r.today.map(x=>x.offer.id),['shop28']);
 assert.deepEqual(r.today[0].reasons,['Comercio seguido']);assert.equal(r.new.length,0);
});
test('MX-28 si solo activa hoy, omite fechas sin calendario y horario limitado',()=>{
 const r=pick28({ending:false},{rows:[...rows28,{...shop28,id:'hours28',hours:[{start:'10:00',end:'11:00'}]}]});
 assert.deepEqual(r.today.map(x=>x.offer.id).sort(),['shop28','shopOther28']);assert.equal(r.ending.length,0);
});
test('MX-28 rubros son voluntarios, usan la misma configuración y combinan razones sin duplicar',()=>{
 assert.equal(pick28({},{interests:['Farmacias']}).today.some(x=>x.offer.id===other28.id),false);
 const r=pick28({interests:true},{interests:['Farmacias']});
 assert.ok(r.today.find(x=>x.offer.id===other28.id));assert.deepEqual(r.today.find(x=>x.offer.id===shop28.id).reasons,['Comercio seguido','Rubro de interés']);
 assert.deepEqual(pick28({followed:false,interests:true},{interests:['Farmacias']}).today.find(x=>x.offer.id===shop28.id).reasons,['Rubro de interés']);
});
test('MX-28 filtro billetera descarta incompatibilidades conocidas y no presupone tarjeta',()=>{
 const result=pick28({mine:true},{cards:[{bank:'Bci',type:'Crédito',network:'',tier:'',plan:''}]});
 assert.ok(!result.ending.some(x=>x.offer.id===shopOther28.id));
 assert.deepEqual(pick28({mine:true},{banks:[],cards:[]}),{new:[],ending:[],today:[]});
});
test('MX-28 no duplica calendario/vencimiento de favoritos ya notificados, respeta su ajuste',()=>{
 assert.equal(pick28({},{saved:[shop28.id,near28.id]}).today.length,0);
 assert.equal(pick28({},{saved:[shop28.id,near28.id]}).ending.some(x=>x.offer.id===near28.id),false);
 assert.equal(pick28({favorites:false},{saved:[shop28.id]}).today.length,1);
});
test('MX-28 nuevas fichas detectadas solo tras baseline, conserva lecturas del día y no anuncia revisión como lanzamiento',()=>{
 const fresh={...shop28,id:'new28'},next=[...rows28,fresh];
 const state=watch28.observe(followed28,next,agendaToday);
 assert.deepEqual(state.added,['new28']);assert.deepEqual(watch28.observe(state,next,agendaToday).added,['new28']);
 assert.deepEqual(watch28.observe(state,next,'2026-12-30').added,[]);
 const r=watch28.personalized({...input28,rows:next,state});
 assert.deepEqual(r.new.map(x=>x.offer.id),['new28']);assert.equal(r.today.some(x=>x.offer.id==='new28'),false);
 const combined=watch28.combine([],r,state,agendaToday);assert.ok(combined[0].description.includes('no necesariamente en el banco'));
 assert.equal(watch28.personalized({...input28,rows:next,state,today:'2026-12-30'}).new.length,0);
});
test('MX-28 campana integra avisos existentes y pausa sin borrar preferencias',()=>{
 const base=[{kind:'agenda',id:'a'},{kind:'plans',id:'p'},{kind:'municipal',id:'m'},{kind:'offer',id:'o'}];
 const r=pick28({});
 const alerts=watch28.combine(base,r,followed28,agendaToday);
 assert.equal(alerts.filter(n=>n.kind==='watch').length,2);assert.deepEqual(alerts.filter(n=>n.kind!=='watch'),base);
 assert.deepEqual(watch28.combine(base,r,{...followed28,prefs:{...followed28.prefs,favorites:false,plans:false}},agendaToday).filter(x=>x.kind!=='watch'),[]);
 assert.deepEqual(watch28.combine(base,r,{...followed28,prefs:{...followed28.prefs,paused:true}},agendaToday),[]);
 assert.deepEqual(pick28({paused:true}),{new:[],ending:[],today:[]});
});
test('MX-28 lectura estable ante reordenamiento y nuevo conjunto cambia el ID de aviso',()=>{
 const first=watch28.combine([],pick28({}),followed28,agendaToday);
 const same=watch28.combine([],pick28({},{rows:[...rows28].reverse()}),followed28,agendaToday);
 assert.deepEqual(first.map(n=>n.id),same.map(n=>n.id));
 const read=daily24.read(daily24.clean(null),first.map(n=>n.id),agendaToday);
 assert.equal(daily24.unread(read,same,agendaToday).length,0);
 const changed=watch28.combine([],pick28({},{rows:[...rows28,{...shop28,id:'new-calendar'}]}),followed28,agendaToday);
 assert.equal(daily24.unread(read,changed,agendaToday).length,1);
});
test('MX-28 catálogo real identifica variantes de Copec sin inventar fechas o agrupar Pronto Copec',()=>{
 const date='2026-12-26',rows=catalogCore23.merged(require('../src/salego/catalog-data').dataset,date);
 const state=watch28.toggle(watch28.observe(watch28.clean(null),rows,date),'copec',rows,date).state;
 const group=watch28.directory(rows,state,date).find(g=>g.key==='copec');
 assert.ok(group.followed);assert.ok(group.rows.length>=2);assert.ok(group.rows.every(o=>catalogCore23.eligible(o,date)&&!o.name.startsWith('Pronto')));
 const b=watch28.personalized({rows,state,today:date,banks:[],cards:[],interests:[],saved:[]});
 assert.ok(Object.values(b).flat().every(x=>catalogCore23.eligible(x.offer,date)&&watch28.merchantKey(x.offer)==='copec'));
});
const copy29=require('../src/salego/copy-core');
test('MX-29 contadores en singular, plural y sin resultados',()=>{
 assert.equal(copy29.todayCount(36),'36 descuentos para hoy');assert.equal(copy29.todayCount(1),'1 descuento para hoy');assert.equal(copy29.todayCount(0),'Sin descuentos confirmados para hoy');
 assert.equal(copy29.mineCount(5),'5 son de tus bancos.');assert.equal(copy29.mineCount(1),'1 es de tus bancos.');assert.equal(copy29.mineCount(0),'Hoy no hay descuentos confirmados de tus bancos.');
 assert.equal(copy29.plural(1,'guardada','guardadas'),'1 guardada');
});
test('MX-29 tope y vigencia del destacado sin inventar un tope ausente',()=>{
 assert.equal(copy29.limits({cap_clp:3000,end:'2026-12-31'}),'Tope $3.000 · Hasta el '+copy29.date('2026-12-31'));
 assert.equal(copy29.limits({end:'2026-12-31'}),'Tope no informado · Hasta el '+copy29.date('2026-12-31'));
 assert.match(copy29.limits({cap_clp:5000,minimum_clp:15000,end:'2026-12-31'}),/Compra mínima \$15\.000/);
});
test('MX-29 tarjeta no repite su tipo',()=>{
 assert.equal(copy29.cardFooter({type:'Prepago'}),'');assert.equal(copy29.cardFooter({type:'Crédito',tier:'Gold'}),'Crédito');assert.equal(copy29.cardFooter({type:'Débito',plan:'Joven'}),'Joven');
});

test('MX-39 fechas legibles, calendario y montos con puntos',()=>{
 const c=require('../src/salego/copy-core'),t='2026-12-26';
 assert.equal(c.date('2026-12-09',t),'9 dic');assert.equal(c.date('2027-08-01',t),'1 ago 2027');assert.equal(c.date('01/02/2026',t),'');
 assert.equal(c.longDate(t,t),'Hoy, 26 dic');assert.equal(c.longDate('2026-12-24',t),'jue 24 dic');assert.equal(c.monthName('2027-01'),'enero 2027');
 for(const [month,days,first] of [['2026-12',31,1],['2027-02',28,0],['2028-02',29,1],['2026-11',30,6]]){
  const grid=c.monthGrid(month),cells=grid.flat();assert.ok(grid.every(w=>w.length===7));assert.equal(cells.filter(Boolean).length,days);assert.equal(cells.findIndex(Boolean),first);
 }
 for(const [raw,shown] of [['','']  ,['0','0'],['950','950'],['1500000','1.500.000'],['0012000','12.000'],['12a34','1.234']])assert.equal(c.groupDigits(raw),shown);
});
test('MX-50 todo el texto pasa por el componente con límite de tamaño',()=>{
 const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'../src/salego');
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.tsx')&&f!=='text.tsx')){
  const m=fs.readFileSync(path.join(dir,f),'utf8').match(/import \{([^}]*)\} from 'react-native';/);
  assert.ok(!m||!m[1].split(',').map(x=>x.trim()).some(x=>x==='Text'||x==='TextInput'),f);
 }
});
test('MX-51 lo pesado no viaja al abrir la app',()=>{
 const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'../src/salego');
 for(const f of fs.readdirSync(dir).filter(f=>/\.(tsx?|js)$/.test(f))){
  const text=fs.readFileSync(path.join(dir,f),'utf8');
  assert.doesNotMatch(text,/from '@expo\/vector-icons'/,f);
  assert.doesNotMatch(text,/(?:require\(|from )'\.\/generated\/cartola-pdf\.json'/,f);
 }
});
test('MX-73 atrás recorre las pantallas y nunca reabre una ventana cerrada',()=>{
 const b=require('../src/salego/back-core'),at=(tab,sheet=null)=>({tab,sheet}),run=(...list)=>list.reduce((s,n)=>b.move(s.trail,n),{trail:[at('Inicio')]});
 const ficha=run(at('Billetera'),at('Billetera','detail'));assert.equal(ficha.step,1);assert.deepEqual(b.back(ficha.trail).at(-1),at('Billetera'));assert.deepEqual(b.back(b.back(ficha.trail)).at(-1),at('Inicio'));
 const cerrada=b.move(ficha.trail,at('Billetera'));assert.equal(cerrada.step,-1);assert.equal(cerrada.trail.length,2);
 const menu=run(at('Inicio','menu'),at('Agenda'));assert.equal(menu.step,0);assert.deepEqual(menu.trail,[at('Inicio'),at('Agenda')]);assert.deepEqual(b.back(menu.trail),[at('Inicio')]);
 assert.equal(b.move([at('Inicio')],at('Inicio')).step,0);assert.deepEqual(b.back([at('Mi ahorro')]),[at('Inicio')]);
});
test('MX-73 cada campo explica qué falta',()=>{
 const c=require('../src/salego/copy-core'),T='2026-12-27';
 assert.deepEqual(Object.keys(c.purchaseProblems({name:' ',date:'2026-12-28',paid:'',saved:''},T)),['name','date','paid','saved']);
 assert.deepEqual(c.purchaseProblems({name:'Pan',date:T,paid:'1000',saved:'0'},T),{});
 assert.deepEqual(Object.keys(c.incomeProblems({name:'Sueldo',date:T,amount:'0'},T)),['amount']);
});

