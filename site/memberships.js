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
 function tier(key,data){
  const [title,price,limit]=plans[key],s=data.subs.find(x=>x.plan===key);
  const busy=data.subs.some(x=>(x.plan==='personal')===(key==='personal')&&(x.active||x.state!=='cancelled'));
  const cost=clp(price)+' CLP al mes';
  let action='';
  if(s&&(s.active||s.state!=='cancelled')){
   action=s.active?'Acceso pagado hasta el '+new Date(s.until_ms).toLocaleDateString('es-CL',{timeZone:'America/Santiago'}):'Sin pago vigente confirmado';
   if(s.state==='cancelled')action+=' · Renovación cancelada';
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
  const summary=active?`<article><b>Mis descuentos</b><strong>${used} de ${limit} cupos usados</strong>
   <progress style="width:100%;accent-color:#d99d39" aria-label="Cupos usados" max="${limit}" value="${used}"></progress>
   <small>Los descuentos en revisión y publicados ocupan un cupo hasta su vencimiento o retiro.</small></article>`:'';
  const status=p=>p.ends<today()&&['published','pending'].includes(p.state)?'Vencido':p.state==='published'&&p.starts>today()?'Programado':labels[p.state];
  function field(name,title,type,max){
   return `<label>${title}<input required type="${type}" name="${name}" value="${E(d[name]??'')}" ${type==='number'?'min="1" max="100"':type==='text'?'minlength="2" maxlength="'+max+'"':''}></label>`;
  }
  return `${summary}<details><summary>Crear descuento</summary>
  <form data-promo>${field('merchant','Nombre del negocio','text',70)}${field('discount','Descuento (%)','number')}
  ${field('place','Sucursal, comuna o canal online','text',150)}${field('starts','Desde','date')}${field('ends','Hasta','date')}
  <label>Condiciones, topes y exclusiones<textarea name="terms" required minlength="2" maxlength="600">${E(d.terms||'')}</textarea></label>
  <button class="btn" value="draft">Guardar y previsualizar</button>
  <div data-preview>${d.merchant?coupon(d):''}</div>
  ${active&&used>=limit?'Sin cupos disponibles. Puedes guardar el borrador.':active?'<button class="btn sgGold" value="submit">Enviar a revisión</button>':'El borrador queda en este navegador. Para enviarlo necesitas un plan de negocio activo.'}</form></details>
  ${data.mine.map(p=>coupon(p)+status(p)+(['pending','published'].includes(p.state)?btn('withdraw','Retirar',p.id):'')).join('')}`;
 }
 function draw(root){
  const data=root.info,biz=root.biz;
  root.querySelector('div').innerHTML=`<div class="sgTabs">${btn('person','Personas','',!biz)}${btn('biz','Pymes y empresas','',biz)}</div>
  ${data.enabled?'Renovación mensual con Mercado Pago.':'Vista previa · Pagos aún no habilitados.'}
  ${biz?tier('business',data)+tier('premium',data)+editor(data):
  '<article><b>Personas Free · $0</b>Beneficios, billetera, favoritos y ahorro.</article>'+tier('personal',data)+(data.subs.some(s=>s.plan==='personal'&&s.active)?week():'')}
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
    content.innerHTML=(await api(null,'feed')).map(coupon).join('')||'Sin descuentos directos vigentes.';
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
   status.textContent=body?.action==='submit'?'Enviado a revisión.':'';
  }catch(err){status.textContent=err.message}
  finally{root.busy=content.inert=false}
 }
 document.addEventListener('toggle',e=>{
  if(e.target.open&&['sgPlans','sgFeed'].includes(e.target.id))run(e.target);
 },true);
 document.addEventListener('click',e=>{
  const button=e.target.closest('#sgPlans [data-sg]');
  if(!button)return;
  const root=button.closest('#sgPlans'),{sg:action,key}=button.dataset;
  if(['biz','person'].includes(action)){root.biz=action==='biz';draw(root);return}
  if(action==='cancel'&&!confirm('¿Cancelar la renovación de '+plans[key][0]+'? Mantendrás el acceso por el período pagado.'))return;
  if(action==='withdraw'&&!confirm('¿Retirar este descuento?'))return;
  run(root,{action,...(['resume','cancel','sync'].includes(action)?{plan:key}:{id:key})});
 });
 document.addEventListener('submit',e=>{
  const f=e.target,root=f.closest('#sgPlans');
  if(!root)return;
  e.preventDefault();
  const b=Object.fromEntries(new FormData(f)),plan=f.dataset.plan;
  if(plan)return run(root,{action:'subscribe',email:b.email.trim(),amount:plans[plan][1],plan,accept:true});
  b.discount=Number(b.discount);
  const preview=f.querySelector('[data-preview]');
  if(b.ends<b.starts||b.ends<today()){preview.textContent='Revisa la vigencia del descuento.';return}
  if(e.submitter?.value==='submit')return run(root,{action:'submit',...b});
  preview.innerHTML=(save('merchant-draft',b)?'Borrador guardado en este navegador.':'No se pudo guardar.')+coupon(b);
 });
 window.addEventListener('load',()=>{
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
