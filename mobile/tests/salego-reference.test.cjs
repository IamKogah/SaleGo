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
 assert.deepEqual(theme.options.map(o=>o.id),['system','light','dark','christmas','new-year']);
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
