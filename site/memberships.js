const SalegoPlans=(()=>{
 const plans={personal:['Personas Plus',2990],business:['Negocios Plus',9990,3],premium:['Negocios Premium',19990,10]};
 const empty={enabled:false,subs:[],queue:[],mine:[]};
 const labels={pending:'En revisión',published:'Publicado',withdrawn:'Retirado',rejected:'Rechazado'};
 const panel=()=>'<details class="panel sg" id="sgPlans"><summary>Planes y suscripciones</summary><div></div><p role="status"></p></details>';
 const feed=()=>betaSandbox?'<details class="panel sg" id="sgFeed"><summary>Descuentos directos de negocios</summary><div></div><p role="status"></p></details>':'';
 const btn=(action,label,key='',main=false)=>`<button type="button" class="btn ${main?'sgGold':''}" data-sg="${action}" data-key="${E(key)}">${label}</button>`;
 const coupon=p=>`<article><strong>${E(p.discount)}% · ${E(p.merchant)}</strong><div>${E(p.place)}</div><small>${E(p.starts)} al ${E(p.ends)}</small><div>${E(p.terms)}</div></article>`;
 function week(){
  const rows=Array.from({length:7},(_,i)=>{
   const d=add(today(),i),list=offers.filter(o=>fav.has(o.id)&&eligible(o)&&!o.day_unknown59&&applies(o,d));
   return list.length?`<article><strong>${fmt(d)}</strong>${list.map(o=>`<div>${E(o.name)} · ${E(o.bank)}</div>`).join('')}</article>`:'';
  }).join('');
  return '<h3>Tu semana de favoritos</h3>'+(rows||'Sin favoritos aplicables en los próximos 7 días.');
 }
 function testPlan(data,business){
  const t=data.tests?.find(x=>(x.plan!=='personal')===business);
  if(!t)return '';
  const status={authorized:'Autorizada',pending:'Pendiente',creating:'En proceso',paused:'Pausada',cancelled:'Renovación cancelada'};
  const until=new Date(t.until_ms).toLocaleDateString('es-CL',{timeZone:'America/Santiago'});
  const buttons=t.state==='creating'?'':btn('test-sync','Consultar pago',t.plan)+
   (t.state==='cancelled'?'':btn('test-cancel','Cancelar renovación',t.plan));
  return `<article><small>Mercado Pago · Solo pruebas</small><b>${plans[t.plan][0]} · ${clp(plans[t.plan][1])}/mes</b>
   <div>${status[t.state]||'Revisar'} · ${t.active?'Prueba vigente hasta el '+until:'Sin acceso de prueba vigente'}</div>
   <div style="display:flex;flex-wrap:wrap;gap:8px">${buttons}</div>
   ${t.active&&business?'<p>'+t.drafts.length+' de '+t.limit+' cupos privados · Sin publicación</p><a class="btn" href="/?empresas">Preparar descuentos</a>':''}</article>`;
 }
 function tier(key,data){
  const [title,price,limit]=plans[key],s=data.subs.find(x=>x.plan===key);
  const busy=data.subs.some(x=>(x.plan==='personal')===(key==='personal')&&(x.active||x.state!=='cancelled'));
  const cost=clp(price)+' CLP al mes';
  let action='';
  if(key==='personal'&&data.tests?.some(t=>t.plan===key))return '';
  if(s&&(s.active||s.state!=='cancelled')){
   action=s.active?'Acceso pagado hasta el '+new Date(s.until_ms).toLocaleDateString('es-CL',{timeZone:'America/Santiago'}):'Sin pago vigente confirmado';
   if(s.state==='trial')action=s.active?'Prueba gratuita hasta el '+new Date(s.until_ms).toLocaleDateString('es-CL',{timeZone:'America/Santiago'})+' · Sin renovación':'Prueba finalizada';
   else if(s.state==='cancelled')action+=' · Renovación cancelada';
   else if(s.state==='creating')action+=' · Solicitud en curso. Si persiste, contacta a soporte.';
   else if(data.enabled){
    if(s.state==='pending')action+=btn('resume','Continuar en Mercado Pago',key);
    action+=btn('sync','Actualizar estado',key)+btn('cancel','Cancelar suscripción',key);
   }
  }else if(!busy&&data.enabled){
   action=`<details><summary>Elegir ${title}</summary><form data-plan="${key}">
   <label>Correo de Mercado Pago<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
   <label><input type="checkbox" required> Autorizo la renovación automática de ${cost} hasta cancelar desde Mi cuenta.</label>
   <button class="btn sgGold">Suscribirme con Mercado Pago</button></form></details>`;
  }
  return `<article><b>${title}</b><strong>${cost}</strong><div>${limit?'Hasta '+limit+' descuentos publicados o en revisión a la vez.':'Agenda de tus favoritos para los próximos 7 días.'}</div>${action}</article>`;
 }
 function editor(data){
  const d=load('merchant-draft',{}),active=data.subs.find(s=>s.active&&s.plan!=='personal');
  const limit=active?plans[active.plan][2]:0,used=active?.used??0;
  const sandbox=data.tests?.find(t=>t.active&&t.limit);
  const drafts=sandbox?`<article><b>Prueba privada · ${plans[sandbox.plan][0]}</b>
   <p>${sandbox.drafts.length} de ${sandbox.limit} cupos. Estos descuentos quedan fuera del catálogo.</p>
   ${sandbox.drafts.map(d=>coupon(d)+btn('remove-test','Eliminar borrador privado',d.id)).join('')}</article>`:'';
  const summary=active?`<article><b>Mis descuentos</b><strong>${used} de ${limit} cupos usados</strong>
   <progress style="width:100%;accent-color:#d99d39" aria-label="Cupos usados" max="${limit}" value="${used}"></progress>
   <small>Los descuentos en revisión y publicados ocupan un cupo hasta su vencimiento o retiro.</small></article>`:'';
  const status=p=>!active&&p.state==='published'?'Sin cobertura':p.ends<today()&&['published','pending'].includes(p.state)?'Vencido':p.state==='published'&&p.starts>today()?'Programado':labels[p.state];
  function field(name,title,type,max){
   return `<label>${title}<input required type="${type}" name="${name}" value="${E(d[name]??'')}" ${type==='number'?'min="1" max="100"':type==='text'?'minlength="2" maxlength="'+max+'"':''}></label>`;
  }
  return `${drafts}${summary}<details><summary>Crear descuento</summary>
  <form data-promo>${field('merchant','Nombre del negocio','text',70)}${field('discount','Descuento (%)','number')}
  ${field('place','Sucursal, comuna o canal online','text',150)}${field('starts','Desde','date')}${field('ends','Hasta','date')}
  <label>Condiciones, topes y exclusiones<textarea name="terms" required minlength="2" maxlength="600">${E(d.terms||'')}</textarea></label>
  <button class="btn" value="draft">Guardar y previsualizar</button>
  <div data-preview>${d.merchant?coupon(d):''}</div>
  ${sandbox&&sandbox.drafts.length<sandbox.limit?'<button class="btn" value="sandbox">Guardar en prueba privada</button>':''}
  ${sandbox&&!active?'':active&&used>=limit?'Sin cupos disponibles. Puedes guardar el borrador.':active?'<button class="btn sgGold" value="submit">Enviar a revisión</button>':'El borrador queda en este navegador. Para enviarlo necesitas un plan de negocio activo.'}</form></details>
  ${data.mine.map(p=>coupon(p)+status(p)+(['pending','published'].includes(p.state)?btn('withdraw','Retirar',p.id):'')).join('')}`;
 }
 function company(root){
  const data=root.info,sub=data.subs.find(x=>x.plan!=='personal'&&(x.active||x.state!=='cancelled'));
  const tabs={offers:'Promociones',stats:'Estadísticas',plan:'Suscripción'};
  const tab=root.section||'offers';
  const total=field=>data.mine.reduce((sum,p)=>sum+(p[field]||0),0);
  const metrics=[['views','Aperturas'],['saves','Guardados'],['redemptions','Canjes']];
  const cards=metrics.map(([key,name])=>`<div><strong>${total(key)}</strong>${name}</div>`).join('');
  const stats=`<div class="sgStats">${cards}</div>
   <p>Últimas 50 promociones del contrato actual. Cada perfil cuenta una vez por cupón abierto. Los guardados son actuales y los canjes requieren validación.</p>
   ${data.mine.map(p=>`<article><b>${E(p.merchant)} · ${p.discount}%</b><small>${E(p.starts)} — ${E(p.ends)}</small>
    ${metrics.map(([key,name])=>`<div class="sgMetric"><span>${name}</span><progress max="${Math.max(1,p.views)}" value="${p[key]}"></progress><b>${p[key]}</b></div>`).join('')}</article>`).join('')||'Aquí aparecerán los resultados de tu primera promoción.'}`;
  const trial=data.trial&&!sub?btn('trial','Activar Premium gratis por 30 días','',true):'';
  const collect=`<details class="sgCollect"><summary>Validar canje</summary>
   <form data-redeem><label>Código del cliente<input required name="code" autocomplete="off" maxlength="10" pattern="[a-fA-F0-9]{10}" placeholder="10 caracteres"></label>
   <button class="btn sgGold">Confirmar canje</button></form></details>`;
  root.querySelector('div').innerHTML=`<div class="sgHead"><div><b>SaleGo <em>Empresas</em></b><small>${sub?plans[sub.plan][0]+(sub.active?' · Activo':sub.state==='trial'?' · Finalizado':' · Pendiente'):'Sin plan activo'}</small></div><a href="/">Volver a SaleGo</a></div>
   ${data.trial?'<p>Beta privada · Sin pagos ni renovación automática</p>'+trial:''}
   <div class="sgMenu">${Object.entries(tabs).map(([k,v])=>btn('section',v,k,k===tab)).join('')}</div>
   <section class="panel"><h2>${tabs[tab]}</h2>
   ${tab==='stats'?stats:tab==='plan'?(data.enabled?'Renovación mensual con Mercado Pago.':'Vista previa · Pagos aún no habilitados.')+tier('business',data)+tier('premium',data):
    (sub?.active?collect:'<p>Prepara tu primer descuento. Activa un plan en Suscripción para enviarlo a revisión.</p>')+editor(data)}</section>`;
 }
 function customer(p){
  return `<details class="sgTicket" data-offer="${E(p.id)}"><summary><strong>${p.discount}%</strong><span>${E(p.merchant)}<small>${E(p.place)}</small></span></summary>
   <p>${E(p.terms)}</p><small>Del ${E(p.starts)} al ${E(p.ends)}</small>
   <div>${btn(p.saved?'unsave':'save',p.saved?'♥ Guardado':'♡ Guardar',p.id)}
   ${p.redeemed?'Canje realizado':btn('issue','Obtener código',p.id,true)}</div><output></output></details>`;
 }
 document.addEventListener('toggle',e=>{
  const ticket=e.target;
  if(ticket.open&&ticket.matches('#sgFeed [data-offer]'))api({action:'view',id:ticket.dataset.offer}).catch(()=>{});
 },true);
 document.addEventListener('click',async e=>{
  const b=e.target.closest('#sgFeed [data-sg]');
  if(!b||b.disabled)return;
  const out=b.closest('details').querySelector('output'),action=b.dataset.sg;
  b.disabled=true;
  try{
   const result=await api({action,id:b.dataset.key});
   if(action==='issue'){
    out.textContent='Muestra este código en caja · '+result.code+' · Hasta las '+new Date(result.expires).toLocaleTimeString('es-CL')+'. Un canje por perfil. Un código nuevo invalida el anterior.';
    b.textContent='Renovar código';
   }else{
    b.dataset.sg=action==='save'?'unsave':'save';
    b.textContent=action==='save'?'♥ Guardado':'♡ Guardar';
   }
  }catch(err){out.textContent=err.message}
  finally{b.disabled=false}
 });
 function openCompany(returnPlan){
  document.body.classList.add('sgBusiness');
  document.title='SaleGo Empresas';
  const root=document.createElement('section');
  root.id='sgCompany';
  root.className='sg';
  root.innerHTML='<p role="status" aria-live="polite"></p><div></div>';
  document.body.append(root);
  if(returnPlan){root.returnPlan=returnPlan;root.section='plan';history.replaceState(null,'','/?empresas')}
  run(root);
 }
 function draw(root){
  if(root.id==='sgCompany')return company(root);
  const data=root.info,biz=root.biz;
  root.querySelector('div').innerHTML=`<div class="sgTabs">${btn('person','Personas','',!biz)}${btn('biz','Pymes y empresas','',biz)}</div>
  ${data.enabled?'Renovación mensual con Mercado Pago.':'Beta · Cobros reales deshabilitados.'}
  ${testPlan(data,!!biz)}
  ${biz?(betaSandbox?'<a class="btn sgGold" href="/?empresas">Abrir SaleGo Empresas</a>':tier('business',data)+tier('premium',data)):
  '<article><b>Personas Free · $0</b>Beneficios, billetera, favoritos y ahorro.</article>'+tier('personal',data)+([...data.subs,...(data.tests||[])].some(s=>s.plan==='personal'&&s.active)?week():'')}
  ${data.queue.length?'<h3>Revisión de comercios</h3>'+data.queue.map(p=>coupon(p)+btn('approve','Publicar',p.id)+btn('reject','Rechazar',p.id)).join(''):''}`;
 }
 async function api(body,path='account'){
  if(!betaSandbox){if(body)throw Error('Solo en la beta.');return empty}
  const res=await fetch('/members/'+path,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Vuelve a iniciar sesión en la beta.');
  const data=await res.json();
  if(!res.ok)throw Error(data.error);
  return data;
 }
 async function run(root,body){
  if(root.busy)return;
  const status=root.querySelector('[role=status]'),content=root.querySelector('div');
  root.busy=content.inert=true;
  status.textContent='Consultando…';
  try{
   if(root.id==='sgFeed'){
    content.innerHTML=(await api(null,'feed')).map(customer).join('')||'Sin descuentos directos vigentes.';
   }else{
    if(body){
     const result=await api(body);
     if(result.url&&root.isConnected){location.assign(result.url);return}
     if(body.action==='submit')save('merchant-draft',{});
    }
    root.info=await api();
    const plan=root.returnPlan;
    delete root.returnPlan;
    if(plan&&root.info.enabled&&root.info.subs.some(s=>s.plan===plan&&s.state!=='creating')){
     await api({action:'sync',plan});
     root.info=await api();
    }
    if(root.isConnected)draw(root);
   }
   status.textContent=body?.action==='test-payment'?'Estado actualizado.':body?.action==='test-draft'?'Prueba privada actualizada.':body?.action==='submit'?'Enviado a revisión.':body?.action==='redeem'?'Canje confirmado.':'';
  }catch(err){status.textContent=err.message}
  finally{root.busy=content.inert=false}
 }
 document.addEventListener('toggle',e=>{
  if(e.target.open&&['sgPlans','sgFeed'].includes(e.target.id))run(e.target);
 },true);
 document.addEventListener('click',e=>{
  const button=e.target.closest('#sgPlans [data-sg],#sgCompany [data-sg]');
  if(!button)return;
  const root=button.closest('#sgPlans,#sgCompany'),{sg:action,key}=button.dataset;
  if(action==='remove-test'){
   if(confirm('¿Eliminar este borrador privado?'))run(root,{action:'test-draft',remove:key});
   return;
  }
  if(action==='test-sync'||action==='test-cancel'){
   if(action==='test-cancel'&&!confirm('¿Cancelar la renovación de prueba de '+plans[key][0]+'?'))return;
   return run(root,{action:'test-payment',op:action.slice(5),plan:key});
  }
  if(action==='section'){root.section=key;draw(root);root.querySelector('[role=status]').textContent='';return}
  if(['biz','person'].includes(action)){root.biz=action==='biz';draw(root);return}
  if(action==='trial'&&!confirm('¿Activar 30 días de Premium de prueba sin cobro ni renovación?'))return;
  if(action==='cancel'&&!confirm('¿Cancelar la renovación de '+plans[key][0]+'? Mantendrás el acceso por el período pagado.'))return;
  if(action==='withdraw'&&!confirm('¿Retirar este descuento?'))return;
  run(root,{action,...(['resume','cancel','sync'].includes(action)?{plan:key}:{id:key})});
 });
 document.addEventListener('submit',e=>{
  const f=e.target,root=f.closest('#sgPlans,#sgCompany');
  if(!root)return;
  e.preventDefault();
  const b=Object.fromEntries(new FormData(f)),plan=f.dataset.plan;
  if(f.hasAttribute('data-redeem'))return run(root,{action:'redeem',code:b.code});
  if(plan)return run(root,{action:'subscribe',email:b.email.trim(),amount:plans[plan][1],plan,accept:true});
  b.discount=Number(b.discount);
  const preview=f.querySelector('[data-preview]');
  if(b.ends<b.starts||b.ends<today()){preview.textContent='Revisa la vigencia del descuento.';return}
  if(e.submitter?.value==='sandbox')return run(root,{action:'test-draft',...b});
  if(e.submitter?.value==='submit')return run(root,{action:'submit',...b});
  preview.innerHTML=(save('merchant-draft',b)?'Borrador guardado en este navegador.':'No se pudo guardar.')+coupon(b);
 });
 window.addEventListener('load',()=>{
  const params=new URLSearchParams(location.search);
  if(betaSandbox&&params.has('empresas'))return openCompany();
  if(betaSandbox&&params.get('membership')==='return'&&['business','premium'].includes(params.get('tier')))return openCompany(params.get('tier'));
  if(betaSandbox&&new URLSearchParams(location.search).get('membership')==='return'){
   go('account');
   const root=document.getElementById('sgPlans');
   if(root){
    const key=new URLSearchParams(location.search).get('tier');
    if(Object.hasOwn(plans,key)){
     root.biz=key!=='personal';
     root.returnPlan=key;
    }
    history.replaceState(null,'',location.pathname);
    root.open=true;
   }
  }
 });
 return {panel,feed};
})();
