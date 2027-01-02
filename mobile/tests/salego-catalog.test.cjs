const {test}=require('node:test');
const assert=require('node:assert/strict');
const r=require('../src/salego/renewal-core'),d=require('../src/salego/catalog-daily-core'),core=require('../src/salego/core');
const tool=require('../scripts/renovar-descuentos.cjs');
const {dataset}=require('../src/salego/catalog-data');
const today='2027-01-04';
const offer={id:'x1',bank:'Banco de Chile',name:'Café Ñandú — Santiago',category:'Gastronomía',discount:'20%',card:'Tarjetas',start:'2026-12-01',end:'2027-03-31',days:[1,3],dates:['2026-12-28'],terms:'Tope',url:'https://sitiospublicos.bancochile.cl/a',checked:'2026-12-25'};
const page=(body,extra='')=>'<html><head>'+extra+'<script>var x="99% dcto 31 de marzo de 2027"</script></head><body>'+body+' '+'texto de relleno '.repeat(20)+'</body></html>';
test('MX-44 renueva solo si nombre, término, porcentaje y día coinciden',()=>{
 const good='Caf&eacute; &Ntilde;and&#250; 20% dcto. los lunes. Promoción válida hasta el 31 de marzo de 2027.';
 assert.deepEqual(r.verify(page(good),offer),{ok:true,level:'completa'});
 assert.equal(r.verify(page(good.replace('20% dcto. los lunes. ','')),offer).level,'vigencia');
 assert.equal(r.verify(page('Café Ñandú válida hasta 31-03-2027','<meta name="description" content="20% dto. lunes">'),offer).level,'completa');
 for(const [from,to] of [['20%','15%'],['2027','2026'],['lunes','viernes'],['&Ntilde;and&#250;','Otro']])assert.equal(r.verify(page(good.replace(from,to)),offer).ok,false,to);
 assert.equal(r.verify(page(good+' Beneficio finalizado'),offer).ok,false);assert.equal(r.verify('',offer).ok,false);
 assert.equal(r.verify(page(good),{...offer,discount:'12 cuotas'}).ok,false);
 assert.equal(r.verify('<html><script>Café Ñandú 20% 31 de marzo de 2027 '+'x '.repeat(300)+'</script></html>',offer).ok,false);
});
test('MX-44 la renovación no altera la ficha y deja de valer si la ficha cambia',()=>{
 const entries={x1:{checked:today,signature:r.signature(offer)}},out=r.apply(offer,today,entries);
 assert.equal(out.checked,today);assert.deepEqual(out.dates,['2027-01-04','2027-01-06','2027-01-11']);
 for(const k of ['discount','end','terms','days','start'])assert.deepEqual(out[k],offer[k]);
 assert.equal(r.apply({...offer,discount:'10%'},today,entries).checked,'2026-12-25');assert.equal(r.apply(offer,'2027-01-03',entries).checked,'2026-12-25');
 assert.equal(r.apply({...offer,end:'2027-01-02'},today,{x1:{checked:today,signature:r.signature({...offer,end:'2027-01-02'})}}).checked,'2026-12-25');
 const seen={...offer,commercial_start:null,start:'2026-12-25'},moved=r.apply(seen,today,{x1:{checked:today,signature:r.signature(seen)}});
 assert.equal(moved.start,today);assert.equal(core.eligible(moved,today),true);
 assert.ok(!r.calendar({...offer,days:[5]},'2026-12-31').includes('2027-01-01'));
 assert.equal(core.eligible(out,'2027-01-11'),true);assert.equal(core.eligible(out,'2027-01-12'),false);
});
const row=(i,over={})=>({name:'Local '+i,bank:'Bci',category:'Otros',discount:'15%',card:'Crédito',start:'2027-01-01',end:'2027-01-31',days:[1,2],terms:'Condiciones',url:'https://www.bci.cl/beneficios/beneficios-bci/detalle/l'+i,checked:today,id:'bci-tabla-'+String(i).padStart(20,'a').replace(/[^a-f0-9]/g,'a'),...over});
test('MX-44 el catálogo diario reemplaza a Bci y mantiene descuentos después del 2 de enero',()=>{
 const rows=d.clean(Array.from({length:30},(_,i)=>row(i)),today);assert.equal(rows.length,30);
 const snap={...dataset,base:[...dataset.base]},before=snap.base.filter(o=>o.bank!=='Bci').length;
 assert.equal(core.merged(snap,today).filter(o=>o.bank==='Bci'&&core.eligible(o,today)).length,0);
 assert.equal(d.apply(snap,rows),true);assert.equal(d.apply(snap,rows),false);assert.equal(d.stale(snap,today),false);
 assert.equal(core.merged(snap,today).filter(o=>o.bank==='Bci'&&core.eligible(o,today)).length,30);
 assert.equal(snap.base.filter(o=>o.bank!=='Bci').length,before);
});
test('MX-44 rechaza entregas manipuladas, vacías o viejas',()=>{
 const many=over=>Array.from({length:30},(_,i)=>row(i,over));
 for(const over of [{url:'https://bci.cl.malo.com/x'},{url:'javascript:alert(1)'},{bank:'Itaú'},{id:'otro'},{checked:'2027-02-01'},{days:[9]},{end:'2026-12-01'},{name:''},{terms:'x'.repeat(3001)}])assert.equal(d.clean(many(over),today),null,JSON.stringify(over).slice(0,60));
 for(const bad of [null,{},[],many({}).slice(0,5),many({checked:'2026-12-20'})])assert.equal(d.clean(bad,today),null);
 assert.equal('evil' in d.clean(many({evil:1}),today)[0],false);
});
test('MX-44 el verificador respeta robots.txt, los sitios autorizados y sus redirecciones',async()=>{
 const rule=tool.robots('User-agent: *\nDisallow: /privado\nAllow: /privado/ok\n');
 assert.equal(rule('https://a.cl/x'),true);assert.equal(rule('https://a.cl/privado/1'),false);assert.equal(rule('https://a.cl/privado/ok'),true);
 assert.equal(tool.robots('User-agent: SaleGoBot\nDisallow: /\nUser-agent: *\nAllow: /')('https://a.cl/x'),false);
 assert.equal(tool.allowed('Itaú','https://itaubeneficios.cl/a'),true);assert.equal(tool.allowed('Itaú','https://itaubeneficios.cl.malo.com/a'),false);assert.equal(tool.allowed('Santander','https://banco.santander.cl/a'),false);
 const calls=[],web=async(u,o)=>{calls.push(u);assert.equal(o.headers['User-Agent'],'SaleGoBot/1.0');return u.endsWith('robots.txt')?new Response('',{status:404}):u.endsWith('/sale')?new Response('',{status:302,headers:{location:'https://otro.cl/'}}):new Response('hola')};
 const read=tool.reader(web,async()=>{});
 assert.equal(await read('Itaú','https://itaubeneficios.cl/a'),'hola');await assert.rejects(read('Itaú','https://itaubeneficios.cl/sale'));
 assert.ok(calls.every(u=>u.startsWith('https://itaubeneficios.cl/')));
});
test('MX-48 el panel detecta una actualización a medias y la rama equivocada',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),guard=require('../scripts/revisar-carpeta.cjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'salego-'));
 try{
  fs.mkdirSync(path.join(root,'beta-access'));fs.writeFileSync(path.join(root,'beta-access/bien.mjs'),'export const a=1<<7;\n');
  const git=up=>(...a)=>a[0]==='rev-parse'?'feat/publicar-promociones':a[0]==='config'?'refs/heads/'+up:'';
  assert.deepEqual(guard.check(root,git('feat/publicar-promociones')),{damaged:[],branch:'feat/publicar-promociones',wrong:''});
  assert.equal(guard.check(root,git('feat/planes-negocios')).wrong,'feat/planes-negocios');
  fs.writeFileSync(path.join(root,'beta-access/mal.mjs'),'<'.repeat(7)+' HEAD\r\na\r\n=======\r\nb\r\n'+'>'.repeat(7)+' otra\r\n');
  assert.deepEqual(guard.check(root,git('feat/publicar-promociones')).damaged,['beta-access/mal.mjs']);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
 assert.deepEqual(guard.scan(path.resolve(__dirname,'../..')),[]);
});
test('MX-48 el resumen separa lo que sigue, lo que termina y lo que falta revisar',()=>{
 const {summary}=require('../scripts/renovar-descuentos.cjs');
 const rows=[['Itaú','2027-02-01','2027-01-02'],['Itaú','2026-12-30','2027-01-02'],['Itaú','2027-02-01','2026-12-28'],['Bci','2027-02-01','2027-02-01']].map(([bank,end,seen],id)=>({id:String(id),bank,end,seen}));
 const core={merged:()=>rows,eligible:(o,d)=>d<=o.end&&d<=o.seen};
 assert.deepEqual(summary(core,null,{0:{level:'manual'}},'2026-12-26'),{later:'2027-01-02',banks:{'Itaú':{hoy:3,siguen:1,terminan:1,sin_revisar:1,a_mano:1}}});
});
test('MX-49 los beneficios de Rutpay entran completos y respetan sus fechas',()=>{
 const c=require('../src/salego/core'),{dataset}=require('../src/salego/catalog-data'),batch=require('../src/salego/offers-2026-12-26.json');
 const rows=c.merged(dataset,'2026-12-26'),by=Object.fromEntries(rows.map(o=>[o.id,o]));
 for(const o of batch.entries)assert.ok(by[o.id]&&c.eligible(by[o.id],'2026-12-26'),o.id);
 assert.equal(c.availability(by['mob70-bancoestado-unimarc'],'2026-12-26').today,false);
 assert.equal(c.availability(by['mob70-bancoestado-unimarc'],'2026-12-29').today,true);
 assert.equal(c.eligible(by['mob70-rutpay-cinepolis'],'2027-01-01'),false);
 assert.equal(c.eligible(by['mob70-rutpay-ferias-libres'],'2027-01-01'),true);
 const cash=by['mob70-rutpay-ferias-libres'];
 assert.equal(c.coupon(cash).label,'Devolución');assert.equal(c.percent(cash),null);
 assert.equal(c.eligible({...cash,reviewed_cashback:false},'2026-12-26'),false);
});
{
 const bank=require('../src/salego/bank-chile-core'),core=require('../src/salego/core'),import_=require('../scripts/traer-banco-chile.cjs');
 const ALL=['visa-credito-infinite','visa-credito-signature','visa-credito-platinum','visa-fan-credito','mastercard-credito-black','visa-debito-infinite','visa-debito-bch','visa-cuenta-fan','mastercard-credito-dorada'];
 const COMMON='Exclusivo para clientes que paguen con Tarjetas emitidas por Banco de Chile y Banco Edwards y que soliciten el descuento al momento de pagar en compra presencial. No acumulable con otras promociones.';
 const row=(slug,titulo,tipo,cond,vig,more={})=>({meta:{slug,category_name:'restaurantes-y-bares',private:false,...more.meta},fields:{Titulo:titulo,'Tipo Beneficio':tipo,Extracto:cond,Vigencia:vig,'Condiciones Comerciales':vig+' '+COMMON,Descripcion:'','Tarjetas Permitidas':ALL,Sucursales:'',Planes:{fields:[{Plan:'transversal',Tipo:'DTO',Valor:tipo.split(';')[0],Bajada:'dto.',Condiciones:cond}]},...more.fields}});
 const T='2026-12-27',one=(...a)=>bank.convert(row(...a),T);
 test('MX-72 convierte fichas reales de Banco de Chile sin suponer datos',()=>{
  const a=one('la-trattoria','La Trattoria','30%; dto.','lunes a jueves presencial','Promoción válida hasta el 28 de febrero de 2027.',{fields:{Sucursales:'<ul><li>VACIO;Las violetas 1835;Región del Biobío; San pedro de la paz;VACIO</li></ul>'}}).offer;
  assert.deepEqual([a.id,a.discount,a.days,a.end,a.checked,a.channels],['bch-la-trattoria','30%',[1,2,3,4],'2027-02-28',T,['presencial']]);
  assert.match(a.terms,/^Lunes a jueves presencial\. En San pedro de la paz\. Tope no informado en la ficha\. No acumulable\./);assert.equal(core.daysText(a,T),'Lunes a jueves');assert.ok(core.eligible(a,T));
  assert.equal(one('farmacias-la-botika','FARMACIAS LA BOTIKA','15%; dto.','miércoles','Promoción válida hasta el 31 de enero de 2027.').offer.name,'Farmacias la Botika');
  const opt=one('innova-optica','Innova Óptica','Hasta 20%; dto.','presencial','Promoción válida hasta 20 de abril de 2027.').offer;
  assert.equal(opt.day_unknown59,true);assert.equal(opt.days,undefined);assert.equal(opt.discount,'Hasta 20%');assert.equal(core.availability(opt,T).label,'Confirma día');
  const justo=one('sushi-ryge-justo','Sushi Ryge – Justo','30%; dto.','todos los días online','Promoción válida hasta el 30 de junio de 2027.',{fields:{Descripcion:'<p>Ingresa el código BCHJUSTO26 como cupón de descuento. Tope de dto. $8.000. 2 usos mensuales por cliente</p>'}}).offer;
  assert.equal(justo.coupon_code,'BCHJUSTO26');assert.match(justo.terms,/Tope \$8\.000\. Código BCHJUSTO26\. 2 usos mensuales por cliente\./);assert.equal(core.daysText(justo,T),'Todos los días');
  assert.match(one('mulata','Mulata','40%; dto.','lunes','Promoción válida hasta el 31 de marzo de 2027.',{fields:{'Condiciones Comerciales':'Promoción válida hasta el 31 de marzo de 2027. Pago con Tarjetas de Crédito y Débito VISA. Tope de descuento máximo $50.000 por mesa. No incluye propinas'}}).offer.terms,/Tope \$50\.000 por mesa\..*Tiene exclusiones/);
 });
 test('MX-72 descarta cuotas, planes, fechas dudosas y promociones terminadas',()=>{
  const why=(...a)=>one(...a).reason,ok='Promoción válida hasta el 31 de marzo de 2027.';
  assert.equal(why('orbea','Orbea','','Paga hasta en 24 cuotas sin interés.',ok),'no es un porcentaje directo');
  assert.equal(why('x-abono','Xx','20%; abono','lunes',ok),'no es un porcentaje directo');
  assert.equal(why('fin','Fin','20%; dto.','lunes','Promoción válida hasta el 20 de diciembre de 2026.'),'terminada');
  assert.equal(why('sf','Sin fecha','20%; dto.','lunes',''),'sin fecha de término');
  assert.equal(why('plan','Plan','20%; dto.','lunes',ok,{fields:{Planes:{fields:[{Plan:'plan-travel-black',Valor:'20%'}]}}}),'solo para un plan');
  assert.equal(why('dif','Dif','20%; dto.','lunes',ok,{fields:{'Condiciones Comerciales':'Promoción válida hasta el 30 de abril de 2027.'}}),'fechas contradictorias');
  assert.equal(one('ene','Enero','20%; dto.','sábado','Promoción válida del 02 al 31 de enero de 2027.').offer.start,'2027-01-02');
  assert.deepEqual(bank.days('lunes de diciembre'),[1]);assert.equal(bank.days('todos los días excepto feriados'),null);assert.deepEqual(bank.days('viernes a lunes'),[0,1,5,6]);
 });
 test('MX-72 la ficha revisada a mano tiene prioridad y una lectura dudosa no reemplaza la buena',async()=>{
  const live=one('nuevo-local','Nuevo Local','20%; dto.','todos los días','Promoción válida hasta el 31 de marzo de 2027.').offer;
  const hand={...live,id:'mano-1',terms:'Revisada a mano',checked:T},data=base=>({base,itau:[],tenpo:[],locales:[]}),file={reviewedOn:T,entries:[live]};
  assert.equal(bank.attach(data([]),file,core,T).base.length,1);assert.equal(bank.attach(data([hand]),file,core,T).base.length,1);
  assert.equal(bank.attach(data([{...hand,checked:'2026-12-14',start:'2026-12-14',dates:undefined}]),file,core,T).base.length,2);
  assert.equal(bank.attach(data([]),{...file,entries:[{...live,url:'https://otro.cl/x'}]},core,T).base.length,0);
  assert.equal(import_.confirmed([live],data([hand]),T).length,1);assert.equal(import_.confirmed([{...live,end:'2027-02-28'}],data([hand]),T).length,0);
  assert.match(import_.check(Array(50),0),/Solo/);assert.match(import_.check(Array(210),500),/menos/);assert.equal(import_.check(Array(480),500),'');
  const page=(n,total)=>async()=>JSON.stringify({entries:Array(n).fill({}),meta:{total_entries:total}});
  assert.equal((await import_.download(page(50,100))).length,100);
  let calls=0;await assert.rejects(import_.download(async()=>JSON.stringify({entries:calls++?[]:Array(50).fill({}),meta:{total_entries:400}})),/incompleta/);
  await assert.rejects(import_.download(async()=>'{"entries":{}}'),/formato/);
 });
 test('MX-72 avisa si faltan los descuentos diarios de Bci',()=>{
  const daily=require('../src/salego/catalog-daily-core'),snap=d=>({base:[{id:'bci-tabla-aaaaaaaa',checked:d}]});
  assert.equal(daily.behind(snap('2026-12-27'),T),false);assert.equal(daily.behind(snap('2026-12-26'),T),false);assert.equal(daily.behind(snap('2026-12-24'),T),true);
 });
}
