import {themes} from './themes.mjs';
// The browser functions are self-contained. No user inputs are interpolated in executable code.
export function enhance(admin){
 return '<script>('+attach.toString()+')('+Boolean(admin)+')</script>';
}
function attach(admin){
 function refresh(){
  const root=document.querySelector('#sgCompany'),head=root?.querySelector('.sgCompanyHead');
  if(head&&!head.dataset.tools){
   head.dataset.tools='1';
   const box=document.createElement('div');
   if(admin)box.innerHTML='<a class="btn sgGold" href="/admin">Administración →</a>';
   else box.innerHTML='<a href="/admin/entrar" style="font-size:13px;color:inherit">Acceso administrador</a>';
   const link=document.createElement('a');
   link.href='/registro';link.className='btn';link.textContent=root.info?.profile?'Editar empresa':'Registrar empresa';
   box.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-block:12px';
   box.append(link);
   if(root.info?.profile){
    const merchant=root.querySelector('[name=merchant]');
    if(merchant&&!merchant.value)merchant.value=root.info.profile.name;
   }
   if(root.info?.suspended)box.append(' Publicaciones suspendidas. Contacta a SaleGo.');
   for(const item of root.info?.notes||[]){
    const p=document.createElement('p');
    p.textContent=item.merchant+' · Corrección solicitada: '+item.note+' · Envía una nueva versión en Crear descuento.';
    box.append(p);
   }
   head.after(box);
  }
  for(const el of document.querySelectorAll('#sgFeed [data-offer]:not([data-report])')){
   el.dataset.report='1';
   const box=document.createElement('details');
   box.innerHTML='<summary>Reportar cambio</summary><select aria-label="Motivo"><option>Vigencia</option><option>Tope</option><option>Condiciones</option><option>Otro</option></select> <button type="button" class="btn">Enviar reporte</button><p role="status"></p>';
   el.append(box);
   const button=box.querySelector('button');
   button.onclick=async()=>{
    button.disabled=true;
    try{
     const res=await fetch('/members/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'report',id:el.dataset.offer,reason:box.querySelector('select').value})});
     box.querySelector('p').textContent=res.ok?'Reporte recibido.':res.status===409?'Ya existe un reporte o el cupón no admite reportes.':'Vuelve a iniciar sesión.';
    }catch{button.disabled=false;box.querySelector('p').textContent='Revisa tu conexión.'}
   };
  }
 }
 document.addEventListener('DOMContentLoaded',()=>{
  new MutationObserver(refresh).observe(document.body,{subtree:true,childList:true});
  refresh();
 });
}
export function page(admin){
 if(!admin)return new Response('Sin acceso.',{status:403});
 return new Response(`<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Administración · SaleGo</title>
<style>
*{box-sizing:border-box}body{margin:0;background:linear-gradient(var(--glow),var(--bg) 300px) no-repeat var(--bg);min-height:100vh;color:var(--ink);font:16px/1.45 system-ui}
:root{color-scheme:dark;--bg:#181612;--surface:#26221f;--ink:#faf6ee;--muted:#c4beb4;--line:#4b473f;--gold:#e7bc6d;--active:#483927;--input:#26221f;--from:#ffe77f;--to:#ffc247;--on:#261b07;--glow:#503613;--alt:#af9aff}
#season{position:fixed;inset:0 0 auto;height:5px}#look{width:auto;max-width:100%;font:inherit;font-size:14px;font-weight:600;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:13px;padding:10px 12px;min-height:44px}
main{max-width:1050px;margin:auto;padding:22px clamp(16px,4vw,42px) calc(50px + env(safe-area-inset-bottom))}
header,nav,.row,.actions{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
header{border-bottom:1px solid var(--line);padding-bottom:16px}header b{font-size:23px;letter-spacing:-1px}
em,a,small,output{color:var(--gold);font-style:normal}a{padding:10px 0;text-decoration:none}
h1,h2,h3,p{margin:0}h1{font-size:clamp(28px,5vw,40px);letter-spacing:-1.4px}h2{font-size:21px}h3{font-size:18px}p,span,time{color:var(--muted);font-size:14px}
button,input,textarea{font:inherit;background:var(--input);color:inherit;border:1px solid var(--line);border-radius:13px;padding:10px 14px;min-height:44px;cursor:pointer}
button{font-size:14px;font-weight:600}button:hover,:focus-visible{outline:2px solid var(--gold)}[aria-current=true],.primary{background:linear-gradient(115deg,var(--from),var(--to));color:var(--on);border-color:transparent}
nav,.actions{justify-content:flex-start}nav{margin:23px 0}nav button{flex:1}
.row{margin:20px 0}#metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}
article,.tile,dialog{padding:18px;border-radius:19px;background:var(--surface);color:var(--ink);border:1px solid var(--line);overflow-wrap:anywhere}
.tile{display:grid;gap:6px}.tile:first-child{background:var(--active);border-color:var(--gold)}
strong{font-size:30px;letter-spacing:-1px}article{display:grid;gap:9px;margin-top:12px}article b{color:var(--gold)}.actions{margin-top:6px}
small{font-weight:650}dialog{width:min(92%,420px)}dialog::backdrop{background:#000a}textarea,input{width:100%;cursor:text}textarea{margin:12px 0}output{display:block;margin:8px 0}

@media(max-width:550px){nav button{flex:1 1 42%}.tile{padding:10px;gap:3px}.tile span{font-size:13px}strong{font-size:24px}#metrics{gap:6px}article{padding:15px}nav{margin:16px 0}.row{margin:14px 0}}
@media(max-width:355px){.tile{padding:8px}.tile span{font-size:12px}}
#finance{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:10px;margin:12px 0 18px}
#finance article{margin:0;gap:5px}#finance article:nth-child(2){border-color:var(--gold);background:var(--active)}
#finance article:nth-child(2) strong{color:var(--gold)}
#finance small{color:var(--muted)}#finance strong{font-variant-numeric:tabular-nums}
#testing .pay{display:grid;gap:5px}#testing small{color:var(--muted)}
@media(max-width:620px){#metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
#charts{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px}
#charts article{margin:0;min-width:0}.bars,.mix,.bar{display:flex;align-items:center;gap:10px}.mix{justify-content:space-evenly}.bars{height:120px;align-items:end;justify-content:space-between;gap:2px}
.bar{flex:1;flex-direction:column;gap:4px}.bar span{font-size:12px}.bar i{width:65%;border-radius:6px 6px 2px 2px;background:var(--gold)}
.ring{display:grid;place-items:center;width:105px;aspect-ratio:1;border-radius:50%;background:conic-gradient(var(--gold) var(--pct),var(--rest) 0)}.ring b{display:grid;place-items:center;border-radius:50%;width:78%;aspect-ratio:1;background:var(--surface);font-size:24px;color:var(--ink)}
.pay{border-top:1px solid var(--line);padding:12px 0}#testing{margin:16px 0}#testing[hidden],#handover[hidden],#url[hidden]{display:none}#testing summary{cursor:pointer;color:var(--gold);padding-block:12px}
#testing select{padding:10px;border-radius:12px;background:var(--input);color:var(--ink);border:1px solid var(--line);font-size:16px;max-width:100%;margin-top:10px}#testing [role=status]{margin-top:12px}
[hidden]{display:none!important}.tiles,.pair{display:grid;gap:10px;grid-template-columns:repeat(4,minmax(0,1fr))}.pair{grid-template-columns:1fr 1fr}
.flow{display:flex;align-items:end;gap:3px;height:130px;border-bottom:1px solid var(--line)}.flow i{flex:1;min-width:2px;border-radius:4px 4px 0 0;background:var(--gold)}
.rank{display:grid;grid-template-columns:minmax(0,9em) 1fr auto;gap:10px;align-items:center}.rank i{height:8px;border-radius:8px;background:var(--active)}.rank i b{display:block;height:100%;border-radius:8px;background:var(--gold)}
.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:10px 8px;text-align:right;border-top:1px solid var(--line)}th{font-size:13px;color:var(--muted);border:0}th:first-child,td:first-child{text-align:left}
@media(max-width:660px){.tiles{grid-template-columns:1fr 1fr}.pair{grid-template-columns:1fr}}
@media(max-width:660px){#charts{grid-template-columns:1fr}.bar span{font-size:11px}}
</style>
<div id="season" aria-hidden="true"></div><main><header><b>Sale<em>Go</em> <span> / Administración</span></b><a href="/?empresas">Volver a Empresas</a></header>
<div class="row"><div><small>BETA PRIVADA</small><h1>Resumen general</h1></div><div class="actions"><select id="look" aria-label="Apariencia"><option value="system">Sistema</option>${themes.map(t=>`<option value="${t.id}">${t.label}</option>`).join("")}</select><button id="reload">Actualizar</button></div></div>
<section id="metrics"></section><section id="finance" aria-label="Suscripciones y simulaciones"></section>
<section id="charts"></section><nav aria-label="Administración"></nav><div class="row"><h2></h2><span id="count"></span></div>
<article id="handover" hidden style="margin-bottom:16px"><h3>Pago de prueba pendiente</h3>
<p>Abre Mercado Pago en otro navegador con el comprador ficticio. Copia el enlace y pégalo allí. Si aparecen tus tarjetas personales, detente.</p>
<button type="button" id="copy">Copiar enlace de prueba</button><input id="url" aria-label="Enlace de prueba" hidden readonly>
<p role="status"></p><p>Vuelve a esta ventana para consultar el pago. No compartas el enlace.</p></article>
<article id="testing" hidden></article><input id="search" type="search" placeholder="Buscar por comercio o comuna" aria-label="Buscar"><output role="status"></output><section id="list"></section></main>
<dialog><form method="dialog"><h3></h3><p></p><textarea maxlength="300" minlength="3" aria-label="Cambio solicitado" placeholder="Explica qué debe corregir el negocio"></textarea><div class="actions"><button value="cancel" formnovalidate>Cancelar</button><button class="primary" value="yes">Confirmar</button></div></form></dialog>
<script>(${appearance.toString()})(${JSON.stringify(themes)});(${dashboardUI.toString()})()</script></html>`,{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
// The administrator chooses it here and it stays in this browser. Without a choice it follows the private web app.
function appearance(themes){
 const look=document.querySelector('#look'),system=matchMedia('(prefers-color-scheme: light)'),slot='salego.admin.apariencia';
 const known=v=>v==='system'||themes.some(t=>t.id===v);
 const read=()=>{try{
  const own=localStorage.getItem(slot);if(known(own))return own;
  const app=JSON.parse(localStorage.getItem('salego.native.v1')||'null')?.theme;if(known(app))return app;
 }catch{}return 'dark'};
 let choice=read();
 function paint(){
  const id=choice==='system'?(system.matches?'light':'dark'):choice,t=themes.find(x=>x.id===id),root=document.documentElement;
  for(const k of ['bg','surface','ink','muted','line','gold','active','input','from','to','on','glow'])root.style.setProperty('--'+k,t[k]);
  root.style.setProperty('--alt',t.dark?'#af9aff':'#1f7a8c');root.style.colorScheme=t.dark?'dark':'light';
  document.querySelector('#season').style.background=t.season?'linear-gradient(90deg,'+t.season.join(',')+')':'none';
  look.value=choice;
 }
 look.onchange=()=>{choice=look.value;try{localStorage.setItem(slot,choice)}catch{}paint()};
 system.addEventListener('change',paint);paint();
}
function dashboardUI(){
 const $=s=>document.querySelector(s),status=$('output'),search=$('#search'),dialog=$('dialog'),note=$('textarea');
 const tabs=['Promociones','Empresas','Suscripciones','Reportes','Estadísticas'];
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const date=n=>new Date(n).toLocaleDateString('es-CL',{timeZone:'America/Santiago'});
 let data,tab=location.search.includes("prueba=retorno")?2:0,commands=[],busy=false;
 function button(label,op,item,primary=false){
  const i=commands.push({label,op,item})-1;
  return '<button data-action="'+i+'" class="'+(primary?'primary':'')+'">'+label+'</button>';
 }
 function charts(){
  const {offers,metrics:m,companies,now,today,activity}=data;
  const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'});
  const days=Array.from({length:7},(_,i)=>new Date(Date.parse(today)-(6-i)*86400000).toISOString().slice(0,10));
  const buckets=activity.reduce((s,p)=>{const d=fmt.format(p.created);s[d]=(s[d]||0)+1;return s},{});
  const counts=days.map(d=>buckets[d]||0),max=Math.max(1,...counts);
  const bars=days.map((d,i)=>'<div class="bar"><b>'+counts[i]+'</b><i style="height:'+Math.max(2,70*counts[i]/max)+'px"></i><span>'+d.slice(8)+'/'+d.slice(5,7)+'</span></div>').join('');
  const active=companies.filter(c=>c.until_ms>now&&c.access!=='suspend');
  const plus=active.filter(c=>c.plan==='business').length;
  const pct=active.length?100*plus/active.length:0;
  $('#charts').innerHTML='<article><small>Últimos 7 días · Chile</small><h3>Promociones enviadas</h3><div class="bars">'+bars+'</div></article>'+
   '<article><small>'+m.live+(m.live===1?' promoción vigente':' promociones vigentes')+'</small><h3>Planes de empresas en la beta</h3><div class="mix"><div class="ring" style="--pct:'+pct+'%;--rest:'+(active.length?'var(--alt)':'var(--line)')+'"><b>'+active.length+'</b></div><div><p><b>●</b> Plus · '+plus+'</p><p><b style="color:var(--alt)">●</b> Premium · '+(active.length-plus)+'</p><p>Incluye pruebas gratuitas · Excluye simulaciones</p></div></div></article>';
 }
 const plans={personal:['Personas Plus',1990],business:['Negocios Plus',9990],premium:['Negocios Premium',19990]};
 function finance(){
  const {testCount=0,testValue=0,...m}=data.metrics;
  const cash=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
  $('#finance').innerHTML='<article><small>Ingresos reales</small><strong>'+cash(0)+'</strong><p>Cobros deshabilitados · '+m.paid+' planes pagados</p></article>'+
   '<article><small>Valor mensual simulado</small><strong>'+cash(testValue)+'</strong><p>'+testCount+(testCount===1?' plan vigente':' planes vigentes')+' · Mercado Pago de prueba</p></article>'+
   '<article><small>Pruebas gratuitas activas</small><strong>'+m.trials+'</strong><p>Empresas · Sin renovación</p></article>';
 }
 function paymentUI(){
  const box=$('#testing');box.hidden=tab!==2;
  if(box.hidden)return;
  const labels={pending:'Pendiente',authorized:'Autorizada',cancelled:'Cancelada',creating:'En proceso',paused:'Pausada'};
  box.innerHTML='<h3>Mercado Pago · Solo pruebas</h3><p>Usa únicamente el comprador y las tarjetas de prueba. Sin acceso pagado ni ingresos reales.</p>'+
   '<p id="autoCheck" aria-live="polite"></p>'+
   (!data.configured?'<p>Faltan las credenciales de prueba. Puedes ensayar los estados con el simulador local.</p>':'')+
   Object.entries(plans).map(([plan,[name,price]])=>{
    const sub=data.tests.find(s=>s.plan===plan);
    const blocked=data.tests.some(s=>(s.plan==='personal')===(plan==='personal')&&(s.state!=='cancelled'||s.until_ms>data.now));
    const action=(op,title)=>'<button data-pay="'+op+'" data-tier="'+plan+'">'+title+'</button>';
    let controls=blocked?'':action('start','Probar suscripción');
    if(sub&&sub.state!=='creating'){
     controls+=action('sync','Consultar pago');
     if(sub.state==='pending')controls+=action('resume','Continuar');
     if(sub.state!=='cancelled')controls+=action('cancel','Cancelar renovación');
    }
    const checked=sub?.checked?'<small>Última consulta · '+new Date(sub.checked).toLocaleString('es-CL',{timeZone:'America/Santiago'})+' (Chile)</small>':'';
    return '<div class="pay"><b>'+name+' · $'+price.toLocaleString('es-CL')+'/mes</b><p>'+(sub?(labels[sub.state]||'Revisar')+(sub.until_ms>data.now?' · Pago de prueba hasta '+date(sub.until_ms):' · Sin pago vigente'):'Sin contrato')+'</p>'+checked+(data.configured?'<div class="actions">'+controls+'</div>':'')+'</div>';
   }).join('')+'<details><summary>Simulador local de renovación</summary><p>Los cambios de esta simulación desaparecen al actualizar. No se contacta a Mercado Pago.</p><select aria-label="Plan de simulación">'+Object.entries(plans).map(([key,[name]])=>'<option value="'+key+'">'+name+'</option>').join('')+'</select><div class="actions"><button data-demo="pay">Aprobar pago</button><button data-demo="renew" disabled>Renovar</button><button data-demo="stop" disabled>Cancelar renovación</button></div><p role="status">Pendiente de pago</p></details>';
  const demo=box.querySelector('details'),select=demo.querySelector('select');
  let months=0;
  demo.onclick=e=>{
   const action=e.target.dataset.demo;
   if(!action)return;
   if(action!=='stop')months++;
   const [name,price]=plans[select.value];
   select.disabled=true;
   demo.querySelector('[data-demo=pay]').disabled=true;
   for(const key of ['renew','stop'])demo.querySelector('[data-demo='+key+']').disabled=action==='stop';
   demo.querySelector('[role=status]').textContent=name+' · '+months+' mes(es) · $'+(months*price).toLocaleString('es-CL')+' CLP simulados · '+(action==='stop'?'Renovación cancelada':'Renovación mensual activa');
  };
 }
 $('#testing').onclick=e=>{
  const {pay:op,tier:plan}=e.target.dataset;
  if(!op||busy)return;
  const [name,amount]=plans[plan];
  if(op==='start'&&!confirm('¿Probar '+name+' por $'+amount.toLocaleString('es-CL')+' CLP con renovación mensual en Mercado Pago? Usa solo cuentas y tarjetas de prueba.'))return;
  if(op==='cancel'&&!confirm('¿Cancelar la renovación de prueba?'))return;
  load({action:'test-payment',op,plan,amount,accept:true});
 };
 function usageUI(){
  const u=data.usage;
  if(!u)return '<article><h3>Aún no disponible</h3><p>Falta agregar la tabla de estadísticas.</p></article>';
  const max=Math.max(1,...u.days.map(d=>d[1])),short=d=>d.slice(8)+'/'+d.slice(5,7);
  const tile=(name,value,extra='')=>'<div class="tile"><span>'+name+'</span><strong>'+value.toLocaleString('es-CL')+'</strong>'+(extra?'<span>'+extra+'</span>':'')+'</div>';
  const share=(a,b)=>a+b?Math.round(100*a/(a+b))+'%':'–';
  const rank=(title,list)=>{const top=Math.max(1,...list.map(r=>r[1]));return '<article><h3>'+title+'</h3>'+(list.map(([name,n])=>'<div class="rank"><span>'+esc(name)+'</span><i><b style="width:'+100*n/top+'%"></b></i><em>'+n+'</em></div>').join('')||'<p>Sin datos todavía.</p>')+'</article>'};
  return '<div class="tiles">'+tile('Visitas hoy',u.today)+tile('Últimos 7 días',u.week)+tile('Últimos 30 días',u.month)+tile('Primera visita',u.fresh,'en 30 días')+'</div>'+
   '<article><small>'+short(u.since)+' al '+short(u.until)+'</small><h3>Visitas por día</h3><div class="flow" role="img" aria-label="'+u.month+' visitas en 30 días. Máximo diario: '+(u.month?max:0)+'">'+u.days.map(([d,n])=>'<i title="'+short(d)+': '+n+'" style="height:'+(n?Math.max(3,100*n/max):1)+'%"></i>').join('')+'</div><p>Una visita es un navegador en un día. Teléfono '+share(u.phone,u.computer)+' · Computador '+share(u.computer,u.phone)+'</p></article>'+
   '<div class="pair">'+rank('Secciones más abiertas',u.screens)+rank('Bancos más consultados',u.banks)+'</div>'+
   '<article><h3>Empresas · últimos 30 días</h3>'+(u.companies.length?'<div class="scroll"><table><thead><tr><th>Empresa</th><th>Vistas</th><th>Códigos</th><th>Canjes</th></tr></thead><tbody>'+u.companies.map(c=>'<tr><td>'+esc(c.name)+'</td><td>'+c.views+'</td><td>'+c.codes+'</td><td>'+c.redeemed+'</td></tr>').join('')+'</tbody></table></div>':'<p>Sin empresas todavía.</p>')+'</article>'+
   '<p style="margin-top:12px">Conteo anónimo y aproximado. No identifica a las personas y puede incluir tus propias visitas.</p>';
 }
 function draw(){
  if(!data)return;
  const stats=tab===4;
  for(const id of ['#charts','#finance','#metrics','#search'])$(id).hidden=stats;
  commands=[];charts();finance();paymentUI();
  const {metrics:m,offers,companies,reports,now,today}=data;
  const pending=offers.filter(p=>p.state==='pending'&&p.ends>=today).length;
  const open=reports.filter(r=>r.value==='open').length;
  $('#metrics').innerHTML=[['Pendientes',pending],['Perfiles',m.profiles],['Empresas',m.companies],['Vigentes',m.live]].map(([k,v])=>'<div class="tile"><span>'+k+'</span><strong>'+v+'</strong></div>').join('');
  $('nav').innerHTML=tabs.map((t,i)=>'<button aria-current="'+(i===tab)+'" data-tab="'+i+'">'+t+(i===3&&open?' · '+open:'')+'</button>').join('');
  $('h2').textContent=tabs[tab];
  if(stats){$('#count').textContent='';$('#list').innerHTML=usageUI();return}
  const map=new Map(companies.map(c=>[c.id,c]));
  const promo=new Map(offers.map(o=>[o.id,o]));
  search.placeholder=tab===1||tab===2?'Buscar por comercio':'Buscar por comercio o comuna';
  const rows=tab===0?[...offers].sort((a,b)=>Number(b.state==='pending')-Number(a.state==='pending')):tab===3?[...reports].sort((a,b)=>Number(b.value==='open')-Number(a.value==='open')):tab===2?companies.filter(c=>c.plan):companies;
  const cards=[];
  for(const r of rows){
   const p=tab===3?promo.get(r.id):tab===0?r:null;
   const c=p?map.get(p.company):r;
   const title=p?p.merchant:c.merchant||'Empresa '+c.id.slice(0,6);
   if(!(title+' '+(p?.place||'')).toLowerCase().includes(search.value.trim().toLowerCase()))continue;
   const paused=c?.access==='suspend',verified=c?.verified==='verify';
   let actions='',info='',tag='';
   if(p){
    tag=({pending:'En revisión',rejected:'Rechazada',withdrawn:'Retirada',published:'Publicada'})[p.state]||'';
    if(['published','pending'].includes(p.state)){
     if(p.ends<today)tag='Vencida';
     else if(paused||!p.covered)tag='Sin cobertura';
     else if(p.state==='published'&&p.starts>today)tag='Programada';
    }
    info='<p>'+esc(p.place)+' · '+esc(p.starts)+' al '+esc(p.ends)+'</p><div>'+esc(p.terms)+'</div>';
    if(tab===3){
     tag=(r.value==='open'?'Abierto':'Resuelto')+' · '+esc(r.note)+' · '+date(r.stamp);
     if(r.value==='open')actions=button('Resolver','resolve',r,true);
    }else if(p.state==='pending'&&!p.mine){
     if(!paused&&p.covered&&p.ends>=today)actions=button('Aprobar','approve',p,true);
     actions+=button('Pedir corrección','correct',p)+button('Rechazar','reject',p);
    }
    if(!p.mine&&p.state==='published')actions+=button('Retirar publicación','remove',p);
    if(p.mine&&p.state==='pending')info+='<p>Tu promoción necesita otro revisor.</p>';
   }else{
    tag=(paused?'Suspendida':verified?'Verificada':'Sin verificar')+' · '+esc(c.id.slice(0,6));
    info='<p>'+(c.plan==='premium'?'Premium':'Negocios Plus')+' · '+(c.state==='trial'?'Prueba gratuita':'Contrato')+' · '+(c.until_ms>now?'Hasta ':'Finalizó el ')+date(c.until_ms)+'</p>';
    if(!c.plan)info='<p>Empresa registrada · Sin plan</p>';
    if(tab===1&&c.logoId)info+='<img width="58" height="58" style="border-radius:12px" loading="lazy" alt="Logo" src="/members/logo?id='+encodeURIComponent(c.logoId)+'">';
    if(tab===1&&c.rut)info+='<p>RUT '+esc(c.rut)+' · '+esc(c.address)+'</p><p>'+esc(c.contact)+' · '+esc(c.email)+' · '+esc(c.phone)+'</p>';
    if(!c.mine&&tab===1)actions=button(verified?'Quitar verificación':'Verificar',verified?'unverify':'verify',c)+button(paused?'Reactivar':'Suspender',paused?'restore':'suspend',c);
    if(!c.mine&&tab===2&&c.state==='trial'){
     actions=button('Extender 7 días','extend',c);
     if(c.until_ms>now)actions+=button(c.plan==='premium'?'Pasar a Plus':'Pasar a Premium',c.plan==='premium'?'business':'premium',c)+button('Finalizar prueba','stop',c);
    }
   }
   cards.push('<article><small>'+tag+(c?.mine?' · Tu cuenta':'')+'</small><h3>'+(p?'<b>'+esc(p.kind||p.discount+'%')+'</b> · ':'')+esc(title)+'</h3>'+info+(actions?'<div class="actions">'+actions+'</div>':'')+'</article>');
  }
  $('#count').textContent=(tab===2?'Empresas · ':'')+cards.length+(cards.length===1?' resultado':' resultados');
  $('#list').innerHTML=(tab===2?'<h3>Planes de empresas y pruebas gratuitas</h3>':'')+(cards.join('')||'<article>'+(search.value?'No hay coincidencias.':tab===3?'Sin reportes por ahora.':'Sin registros por ahora.')+'</article>');
 }
 let checkoutLink='';
 function clearLink(){
  checkoutLink='';$('#handover').hidden=true;$('#url').value='';$('#url').hidden=true;
  $('#handover p[role=status]').textContent='';
 }
 $('#copy').onclick=async()=>{
  const msg=$('#handover p[role=status]');
  try{await navigator.clipboard.writeText(checkoutLink);msg.textContent='Enlace copiado.'}
  catch{const input=$('#url');input.value=checkoutLink;input.hidden=false;input.select();msg.textContent='Copia el enlace seleccionado.'}
 };
 function checkSession(res){
  if(res.status===401||res.status===403&&res.headers.get('content-type')?.includes('text/plain')){
   location.replace('/admin');throw Error('Revisa tu sesión.');
  }
 }
 let checking=false,lastCheck=-Infinity;
 async function syncMissing(){
  if(tab!==2||busy||checking||!data?.configured||document.hidden||performance.now()-lastCheck<15000)return;
  const snapshot=data;
  const due=data.tests.filter(s=>Object.hasOwn(plans,s.plan)&&
    (s.state==='pending'||(['authorized','paused'].includes(s.state)&&s.until_ms<=Math.max(data.now,Date.now()))));
  if(!due.length)return;
  checking=true;lastCheck=performance.now();
  const report=text=>{const node=$('#autoCheck');if(node&&tab===2)node.textContent=text};
  report('Consultando contratos de prueba en Mercado Pago…');
  const errors=[];
  try{
   for(const {plan} of due){
    if(snapshot!==data||busy||tab!==2)return;
    try{
     const res=await fetch('/members/account',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'test-payment',op:'sync',plan}),signal:AbortSignal.timeout(32000)});
     checkSession(res);
     if(!res.ok)errors.push((await res.json()).error||'Consulta pendiente.');
    }catch{errors.push('No pudimos verificar '+plans[plan][0]+'.')}
   }
   if(snapshot!==data||busy||tab!==2)return;
   const res=await fetch('/members/admin',{cache:'no-store',signal:AbortSignal.timeout(10000)});
   checkSession(res);
   if(!res.ok)throw Error();
   const latest=await res.json();
   if(snapshot!==data||busy||tab!==2)return;
   data=latest;finance();paymentUI();
   report(errors.length?errors.join(' '):'Consulta automática finalizada. Si sigue pendiente, evita repetir el pago.');
  }catch{if(snapshot===data)report('No se pudo actualizar. Usa Consultar pago.')}
  finally{checking=false}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncMissing()});
 async function load(body){
  if(busy)return;
  let message='';clearLink();busy=true;$('main').inert=true;status.textContent='Actualizando…';
  try{
   if(body){
    const res=await fetch('/members/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    checkSession(res);
    const result=await res.json();
    if(!res.ok)throw Error(result.error);
    if(body.action==='test-payment')message=result.message||'Estado actualizado.';
    if(result.url&&body.action==='test-payment')checkoutLink=result.url;
   }
   const res=await fetch('/members/admin',{cache:'no-store'});
   checkSession(res);
   if(res.status===403){location.replace('/admin');return}
   if(!res.ok)throw Error('No se pudo consultar el panel. Vuelve a iniciar sesión.');
   data=await res.json();draw();status.textContent=message||(body?'Cambio guardado.':'');
   if(checkoutLink){
    $('#handover').hidden=false;$('#handover').scrollIntoView({block:'center'});status.textContent='';
   }
  }catch(e){status.textContent=e.message;status.scrollIntoView({block:'center'})}
  finally{busy=false;$('main').inert=false;if(!body)syncMissing()}
 }
 $('nav').onclick=e=>{if(e.target.dataset.tab){clearLink();tab=Number(e.target.dataset.tab);search.value='';status.textContent='';draw();syncMissing()}};
 $('#list').onclick=e=>{
  const cmd=commands[e.target.dataset.action];
  if(!cmd||busy)return;
  const {label,op,item}=cmd;
  $('dialog h3').textContent=label;
  $('dialog p').textContent=item.merchant||'Confirma el cambio seleccionado.';
  note.hidden=note.disabled=op!=='correct';note.required=!note.hidden;note.value='';
  dialog.returnValue='';
  dialog.onclose=()=>{if(dialog.returnValue==='yes')load({action:'manage',op,id:item.id,stamp:item.stamp,updated:item.updated,until_ms:item.until_ms,plan:item.plan,note:note.value})};
  dialog.showModal();
 };
 search.oninput=draw;$('#reload').onclick=()=>load();load();
}
