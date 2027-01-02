'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const site=require('../src/salego/cencosud-core'),core=require('../src/salego/core'),load=require('../scripts/traer-cencosud.cjs');
const hand=require('../src/salego/offers-2026-12-27.json').entries,T='2027-01-02';
const card=(head,when,name,{pct=40,cap='40.000',black='',hidden=false}={})=>{const [title,rest]=head.split('|');const h=`<div><h3>${title}</h3><b>${pct}% Dcto.</b><p>${rest}</p><a>Condiciones legales</a><p>Promoci&oacute;n v&aacute;lida ${when}. Consiste en un ${pct}% de descuento con tope de $${cap} por cuenta o tarjeta. V&aacute;lido en restaurante "${name}" de Aqu&iacute;, pagando con Tarjeta Cencosud Scotiabank Mastercard ${black}emitidas. No incluye propinas y otras promociones.</p></div>`;return hidden?'<!-- '+h+' -->':h};
const ROUTE='<body><h2>Restaurantes con 40% de descuento: Cenco Alto</h2>'+[
 card('Margó|Cenco Costanera Jueves','todos los jueves hasta el 31 de Marzo 2027','Margó'),card('Margó|Portal La Dehesa Jueves','todos los jueves hasta el 31 de Marzo 2027','Margó'),
 card('Boga|Mirador Jueves','todos los jueves de enero de 2027','Boga',{hidden:true}),
 '<h2>Regiones</h2>',card('Kuntsmann|Antofagasta Lunes','todos los lunes hasta el 31 de Marzo de 2027','Kunstmann'),
 card('Kato|Las Condes Lunes','todos los lunes hasta el 31 de Marzo de 2027','Kato',{pct:50,cap:'100.000',black:'Black '}),
 card('Sabor & Aroma|Lo Barnechea lunes, miércoles y jueves almuerzo de 13 a 16hrs','de lunes, miercoles y jueves hasta el 31 de Marzo de 2027 entre las 13:00 y 16:00 hrs','Sabor y Aroma',{pct:20,cap:'20.000'}),
 card('Dudoso|Vitacura Martes','todos los jueves hasta el 31 de Marzo de 2027','Dudoso'),card('Viejo|Vitacura Martes','todos los martes hasta junio de 2026','Viejo'),card('Nuevo Bar|Talca Sábado','todos los sabado de enero de 2027','Nuevo Bar'),
].join('')+'</body>';
const item=(title,slug,legal,categories=['comida'])=>({id:1,is_active:true,title,short_description:'',long_description:null,legal_text:legal,categories,url:site.BASE+slug});
function home(list){let refs='',n=26;const rows=list.map(o=>{if(!o.legal_text.startsWith('@'))return o;const id=(n++).toString(16),v='<p>'+o.legal_text.slice(1)+'</p>';refs+=id+':T'+Buffer.byteLength(v).toString(16)+','+v;return {...o,legal_text:'$'+id}});
 const s='2:{"a":1}\n'+refs+'12:["$","div",null,{"benefits":'+JSON.stringify(rows)+'}]\n',out=[];for(let i=0;i<s.length;i+=300)out.push('<script>self.__next_f.push('+JSON.stringify([1,s.slice(i,i+300)]).replace(/</g,'\\u003c')+')</script>');return out.join('')}
const LIST=[
 item('Todos domingos 25% de descuento en Papa Johns','papa-johns','Promoción del 25% válida los días domingo del mes de enero del 2027. Tope $15.000 de descuento por cliente.'),
 item("Miércoles de McDonald's con 40% dcto. SIN TOPE",'mcdonalds','Promoción del 40% válida todos los días miercoles del mes de enero del 2027. Sin tope descuento.'),
 item('Burger King hamburguesas con 40% de descuento','burger-king','Promoción del 40% válida los días lunes del mes de enero del 2027. Tope de descuento de $9.000 por transacción.'),
 item('Descuento del 35% en Melt Pizzas','melt-pizzas','Promoción del 35% válida los días viernes del mes de enero del 2027. Tope $40.000 de descuento por cliente.'),
 item('$$100 de descuento por litro en Copec','copec','@Promoción válida por compras los días lunes de enero de 2027. Descuento de $100 por litro con tope de descuento por cliente de $10.000 dentro del mes. ñandú'),
 item('25% de descuento en Librería Nueva todos los martes','libreria-nueva','Promoción del 25% válida todos los martes de enero del 2027 en www.nueva.cl. Tope $10.000. No acumulable.',['educacion']),
 item('20% de dcto. en Sin Fecha','sin-fecha','Promoción válida este mes con 20% de descuento.'),item('30% de dcto. en Contradice','contradice','Promoción válida hasta el 31 de enero de 2027. Descuento de 20%.'),
 item('6 cuotas sin interés','cuotas','Promoción válida hasta el 31 de enero de 2027.',['cuotas']),item('Descuento Rappi','rappi','Promoción válida los días jueves de enero del 2027.'),
];
const out=site.build(home(LIST),ROUTE,hand,T),by=Object.fromEntries(out.rows.map(o=>[o.name,o])),why=Object.fromEntries(out.skipped.map(x=>[x.name,x.reason]));
test('MX-81 renueva lo revisado a mano con las fechas nuevas y sin perder su redacción',()=>{
 const p=by['Papa Johns'];assert.deepEqual([p.id,p.end,p.days,p.discount,p.checked],['mob70-cencosud-papa-johns','2027-01-31',[0],'25%',T]);assert.match(p.terms,/Tope \$15\.000/);assert.ok(core.eligible(p,T));
 assert.deepEqual(by["McDonald's"].days,[3]);assert.equal(by['Copec — bencina'].end,'2027-01-31');
});
test('MX-81 si cambió algo usa lo nuevo o lo deja fuera, nunca lo anterior',()=>{
 assert.match(by['Burger King'].terms,/Tope \$9\.000/);assert.ok(!/15\.000/.test(by['Burger King'].terms));assert.deepEqual(by['Melt Pizzas'].days,[5]);
 assert.equal(why['20% de dcto. en Sin Fecha'],'sin fecha de término escrita');assert.equal(why['30% de dcto. en Contradice'],'porcentaje no confirmado en las condiciones');
 assert.match(why['Descuento Rappi'],/códigos/);assert.ok(why['6 cuotas sin interés']);
});
test('MX-81 agrega beneficios nuevos solo con porcentaje, día y fecha escritos',()=>{
 const n=by['Librería Nueva'];assert.deepEqual([n.id,n.days,n.end,n.category],['tcs-libreria-nueva',[2],'2027-01-31','Educación']);assert.match(n.terms,/Online\. Tope \$10\.000\. No acumulable\./);
});
test('MX-81 lee los restaurantes, une sucursales e ignora los ocultos, terminados y contradictorios',()=>{
 assert.match(by['Margó'].terms,/En Cenco Costanera y Portal La Dehesa\./);assert.equal(by['Margó'].id,'mob70-cencosud-margo');assert.equal(by.Kunstmann.id,'mob70-cencosud-kunstmann');
 assert.match(by['Kato — Black'].card,/Black/);assert.deepEqual(by['Sabor & Aroma — almuerzo'].hours,[{start:'13:00',end:'16:00'}]);assert.equal(by['Nuevo Bar'].end,'2027-01-31');
 assert.ok(!by.Boga&&!why.Boga);assert.equal(why.Viejo,'terminada');assert.equal(why.Dudoso,'los días no coinciden');
});
test('MX-81 lo leído reemplaza a la ficha a mano y una lectura pobre no se guarda',()=>{
 const data={base:hand,itau:[],tenpo:[],locales:[]},done=site.attach(data,{reviewedOn:T,entries:out.rows},core,T).base,papa=done.filter(o=>o.id==='mob70-cencosud-papa-johns');
 assert.equal(papa.length,1);assert.equal(papa[0].end,'2027-01-31');assert.equal(new Set(done.map(o=>o.id)).size,done.length);
 assert.equal(site.attach(data,{reviewedOn:'',entries:[]},core,T),data);
 assert.equal(site.attach(data,{reviewedOn:T,entries:[{...out.rows[0],id:'tcs-x',url:'https://otro.cl/x'}]},core,T).base.length,hand.length);
 assert.match(load.check(Array(5).fill({}),{entries:[]},T),/Solo/);assert.match(load.check(Array(30).fill({}),{entries:Array(80).fill({end:'2027-01-31'})},T),/menos/);assert.equal(load.check(Array(30).fill({}),{entries:Array(80).fill({end:'2026-12-31'})},T),'');
 assert.throws(()=>site.build('<html></html>',ROUTE,hand,T),/formato/);
});
test('MX-81 el aviso «No me funcionó» lleva solo datos de la ficha',()=>{
 const copy=require('../src/salego/copy-core'),o=by['Papa Johns'],url=new URL(copy.problemMail('a@b.cl',o,'terminado',T)),body=url.searchParams.get('body');
 assert.equal(url.pathname,'a@b.cl');for(const v of ['Papa Johns','Cencosud','25%','Ya terminó',T,o.id])assert.ok(body.includes(v),v);
});
