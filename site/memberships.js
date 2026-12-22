const SalegoPlans=(()=>{
 const styles=document.createElement('style');
 styles.textContent=`
 body.sgBusiness>.shell,body.sgBusiness>#navMobile,body.sgBusiness>.skip66{display:none!important}
 #sgCompany{max-width:860px;margin:auto;padding:20px clamp(12px,3vw,28px) calc(105px + env(safe-area-inset-bottom))}
 #sgPlans,#sgCompany{overflow-wrap:anywhere;min-width:0;color:var(--ink);--sgGold:#ffda77;--sgTone:color-mix(in srgb,var(--ink) 5%,transparent);--sgWash:color-mix(in srgb,#dea532 11%,var(--surface))}
 #sgPlans{max-width:850px;margin:0 auto 16px;scroll-margin-bottom:120px}
 :is(#sgPlans,#sgCompany) :is(a,button,input,summary,select,textarea){scroll-margin-block:90px 130px;min-width:0;max-width:100%;white-space:normal;min-height:44px}
 :is(#sgPlans,#sgCompany) summary{cursor:pointer;font-weight:700;line-height:1.4;padding:12px 0}
 :is(#sgPlans,#sgCompany) .btn{display:inline-flex;justify-content:center;align-items:center;font-size:14px;font-weight:650;padding:10px 14px;text-decoration:none;background:var(--sgTone);color:inherit;border:1px solid var(--line);border-radius:13px}
 :is(#sgPlans,#sgCompany) .sgGold,#sgCompany .btn[value=submit]{background:var(--sgGold)!important;color:#291c06!important;border-color:transparent}
 :is(#sgPlans,#sgCompany) :is(article,form){display:grid;gap:10px;min-width:0;margin-block:12px;padding:16px;border-radius:17px;border:1px solid var(--line);background:var(--surface)}
 :is(#sgPlans,#sgCompany) :is(form,article)>*{min-width:0}
 :is(#sgPlans,#sgCompany) label{display:grid;gap:5px;font-size:14px;font-weight:600}
 :is(#sgPlans,#sgCompany) :is(input:not([type=checkbox]),textarea,select){background:var(--bg);color:var(--ink);font:inherit;font-size:16px;padding:10px;width:100%;border:1px solid var(--line);border-radius:12px}
 #sgCompany textarea{min-height:90px;resize:vertical}
 :is(#sgPlans,#sgCompany) :is(small,.sgNote){font-size:13px;color:var(--muted);line-height:1.5}
 :is(#sgPlans,#sgCompany) .sgFlex,#sgCompany .sgCompanyHead{display:flex;gap:9px;flex-wrap:wrap;align-items:center;justify-content:space-between}
 #sgCompany .sgCompanyHead b{display:block;font-size:24px;letter-spacing:-1px}
 #sgCompany .sgCompanyHead em{font-style:normal;color:var(--green)}
 #sgCompany .sgCompanyHead a{color:inherit;display:flex;align-items:center}
 #sgPlans .sgTabs,#sgCompany .sgMenu{display:flex;gap:5px;padding:5px;background:var(--sgTone);border-radius:16px;margin:12px 0;flex-wrap:wrap}
 #sgPlans .sgTabs button,#sgCompany .sgMenu button{flex:1 1 80px;border:0;background:transparent;padding:8px 4px}
 :is(#sgPlans,#sgCompany) .sgPrices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(232px,100%),1fr));gap:12px;margin-block:14px}
 :is(#sgPlans,#sgCompany) .sgPrices article{margin:0;align-content:start}
 :is(#sgPlans,#sgCompany) .sgFeatured{background:linear-gradient(125deg,var(--sgWash),var(--surface));border-color:#c4953c}
 :is(#sgPlans,#sgCompany) .sgAmount{font-size:28px;line-height:1.1;letter-spacing:-1px}
 :is(#sgPlans,#sgCompany) .sgAmount small{font-weight:500;letter-spacing:0}
 :is(#sgPlans,#sgCompany) .sgChipPlan{font-weight:700;font-size:12px;background:var(--sgGold);color:#2d1e04;border-radius:20px;padding:4px 10px}
 :is(#sgPlans,#sgCompany) .sgBenefits{list-style:none;padding:0;margin:0;font-size:14px;display:grid;gap:6px}
 .sgBenefits li{display:flex;gap:7px}.sgBenefits li:before{content:'✓';font-weight:800;color:var(--green)}
 #sgCompany .sgStats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-block:15px}
 #sgCompany .sgStats div{font-size:clamp(11px,3vw,14px);text-align:center;border-radius:14px;background:var(--sgTone);padding:12px 2px}
 #sgCompany .sgStats strong{display:block;font-size:24px}
 #sgCompany .sgMetric{display:grid;align-items:center;gap:10px;grid-template-columns:80px 1fr auto;font-size:14px}
 #sgCompany progress{max-width:100%;min-width:0;width:100%;height:9px;accent-color:#d6a136}
 #sgCompany .sgTicket{grid-template-columns:auto 1fr;align-items:center;background:var(--sgWash)}
 #sgCompany .sgTicket strong{font-size:25px;letter-spacing:-1px;padding-right:12px;border-right:1px dashed #b99150}
 #sgCompany .sgTicket small{display:block}
 #sgCompany .sgDates{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:10px}
 #sgCompany .sgDates label{min-width:0}
 #sgCompany .panel{padding:clamp(12px,3vw,24px)}
 #sgCompany [data-editor]>summary{background:var(--sgGold);color:#261b07;text-align:center;border-radius:12px;margin:12px 0}
 #sgCompany [data-editor] form{border:none;padding:0}
 :is(#sgCompany,#sgPlans) .sgCenter{display:flex;flex-wrap:wrap;gap:8px}
 #sgCompany [role=status]:not(:empty),#sgPlans [role=status]:not(:empty){padding:12px;background:var(--sgWash);border-radius:12px}
 @media(max-width:420px){#sgCompany .sgMenu button{font-size:12px;flex-basis:70px}#sgPlans .sgTabs button{font-size:13px}#sgCompany .sgCompanyHead b{font-size:21px}}
 `;
 document.head.append(styles);
 const communityEnabled=!!document.querySelector('meta[name="sg-community"]');
 let community=null,accountInfo=null,promotions=[],fetchError='',feedError=false;
 const communityStyles=`
 .sgCommunity{margin:0 auto 16px;max-width:850px;overflow-wrap:anywhere;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:21px;padding:clamp(14px,4vw,23px);scroll-margin-block:84px 120px}
 dialog.sgCommunity{width:min(440px,94vw);margin:auto;max-height:88dvh;overflow:auto;position:fixed;inset:0}
 dialog.sgCommunity::backdrop{background:#090804ad;backdrop-filter:blur(5px)}
 .sgCommunity .sgLine{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
 .sgCommunity h2,.sgCommunity p{margin:6px 0}.sgCommunity h2{font-size:22px;letter-spacing:-.5px}
 .sgCommunity small,.sgCommunity p{font-size:14px;color:var(--muted);line-height:1.5}
 .sgCommunity button,.sgCommunity a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;border-radius:13px;text-decoration:none;padding:9px 13px;color:var(--ink);border:1px solid var(--line);background:var(--surface);font-size:14px;font-weight:650;scroll-margin-bottom:115px}
 .sgCommunity .sgPrimary{background:#ffda77;color:#281b04;border-color:transparent}
 .sgCommunity form,.sgCommunity label{display:grid;gap:8px;min-width:0;font-weight:600;font-size:14px}
 .sgCommunity form{gap:14px;margin-top:12px}
 .sgCommunity input:not([type=checkbox]),.sgCommunity textarea,.sgCommunity select{box-sizing:border-box;min-width:0;width:100%;padding:11px;background:var(--bg);border-radius:12px;border:1px solid var(--line);color:inherit;font:inherit;font-size:16px;scroll-margin-bottom:130px}
 .sgCommunity input[type=checkbox]{width:19px;height:19px;margin:0;accent-color:#d7a83e}
 .sgCommunity summary{font-weight:650;cursor:pointer;padding:12px 0}
 .sgCommunity details,.sgCommunity .sgNews{margin-top:12px;border-top:1px solid var(--line)}
 .sgCommunity .sgNews{padding-top:10px}
 .sgCommunity .sgFace{width:58px;height:58px;border-radius:50%;background:#ffda77;color:#332305;font-size:24px;font-weight:800;display:grid;place-items:center;object-fit:cover}
 .sgCommunity .sgMeta{flex:1;min-width:125px}
 .sgCommunity output{font-size:14px;font-weight:600}
 .sgCommunity .sgWelcome{font-weight:800;color:var(--green);letter-spacing:1px}
 .sgCommunity .sgFlag{font-size:12px;font-weight:700;color:var(--green)}
 #sgFeed .sgSeal{display:block;font-weight:700;color:var(--green)}
 `;
 const categories={error:'Error',idea:'Sugerencia',closed:'Resuelto'};
 function face(name){
  const url=load('profile-photo7','');
  return typeof url==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(url)
   ?`<img class="sgFace" src="${url}" alt="Foto de perfil">`
   :`<span class="sgFace" aria-hidden="true">${E(Array.from(name)[0]?.toUpperCase()||'S')}</span>`;
 }
 const roleSelect=(role='person')=>`<label>¿Cómo usarás SaleGo?<select name="audience"><option value="person">Persona · Buscar descuentos</option><option value="business" ${role==='business'?'selected':''}>Pyme o empresa · Publicar descuentos</option></select></label>`;
 const aliasField=name=>`<label>Nombre o alias<input name="alias" minlength="2" maxlength="40" autocomplete="nickname" placeholder="Cómo te llamamos" value="${E(name)}" required></label>`;
 const privacy='<p>Guardamos tu alias, tipo de perfil, fecha de registro y última visita para administrar la beta y medir su uso. La foto y las preferencias de avisos quedan en este navegador.</p>';
 function welcome(){
  if(document.getElementById('sgWelcome'))return;
  const dialog=document.createElement('dialog');
  dialog.className='sgCommunity';dialog.id='sgWelcome';dialog.setAttribute('aria-labelledby','sgWelcomeTitle');
  dialog.innerHTML=`<span class="sgWelcome">SALEGO · BETA</span><h2 id="sgWelcomeTitle">Te damos la bienvenida</h2>
   <p>Descubre beneficios para tus compras o crea descuentos para tu negocio. Puedes cambiar tu elección en Mi cuenta.</p>
   <form data-community="join">${aliasField('')}${roleSelect()}${privacy}
   <button class="sgPrimary">Crear mi perfil</button><button type="button" data-later>Ahora no</button><output role="status"></output></form>`;
  dialog.onclose=()=>dialog.remove();
  dialog.querySelector('[data-later]').onclick=()=>dialog.close();
  document.body.append(dialog);dialog.showModal();
 }
 const checkPref=(key,label,enabled)=>`<label class="sgLine"><input name="${key}" type="checkbox" ${enabled?'checked':''}>${label}</label>`;
 function profileHTML(){
  if(!community)return `<p>${E(fetchError||'Cargando perfil…')}</p>${fetchError?'<button data-reload-profile>Reintentar</button>':''}`;
  const user=community.profile,role=user?.audience,name=user?.name||'Tu perfil';
  const current=accountInfo?.subs?.find(t=>t.active&&(t.plan!=='personal')===(role==='business'));
  const plan=current?plans[current.plan][0]+(current.state==='trial'?' · Prueba gratuita':''):role==='business'?'Sin plan activo':'Personas Free';
  return `<div class="sgLine">${face(name)}<div class="sgMeta"><h2>${E(name)}</h2><small>${accountInfo?plan:'Revisa tu plan en Planes y suscripciones'}</small></div>
    <a href="/?empresas">Empresas →</a></div>
   <details><summary>${user?'Editar perfil y preferencias':'Completar perfil'}</summary>
   <form data-community="edit">${aliasField(user?.name||'')}${roleSelect(role)}
   <label>Foto opcional<input type="file" accept="image/jpeg,image/png,image/webp" name="photo"></label>
   ${checkPref('remove','Quitar foto de este navegador',false)}
   <b>Avisos dentro de SaleGo</b>
   ${checkPref('newOffers','Nuevos descuentos',alertPrefs.newOffers)}${checkPref('expiry','Próximos vencimientos',alertPrefs.expiry)}
   ${checkPref('promos','Promociones de empresas',load('promo-notices7',true))}
   ${privacy}<button class="sgPrimary">Guardar cambios</button><output role="status"></output></form></details>
   <details><summary>Ayuda y sugerencias</summary><form data-community="help">
   <label>Tipo de mensaje<select name="category"><option value="idea">Sugerencia</option><option value="error">Reportar un error</option></select></label>
   <label>Mensaje<textarea name="message" minlength="8" maxlength="800" rows="4" required></textarea></label>
   <small>Lo recibe Administración. Evita incluir datos personales, claves o información de pago.</small>
   <button class="sgPrimary">Enviar a soporte</button><output role="status"></output></form>
   ${community.support.map(t=>`<p>${localDate(t.created)} · ${categories[t.status]||'Mensaje'}${t.status==='closed'?'':' · Recibido'}</p>`).join('')}</details>
   <details><summary>Privacidad y sesión</summary>${privacy}<form method="post" action="/_beta/logout"><button>Cerrar sesión</button></form></details>
   <output role="status" data-profile-status></output>`;
 }
 function profileBlock(){
  return communityEnabled?`<section class="sgCommunity" id="sgProfile">${profileHTML()}</section>`:'';
 }
 async function photoData(file){
  if(!file?.name)return null;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4000000)throw Error('Elige una foto JPG, PNG o WebP de hasta 4 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>null);
  if(!bitmap)throw Error('No pudimos leer la imagen.');
  const size=Math.min(bitmap.width,bitmap.height),canvas=document.createElement('canvas');
  canvas.width=canvas.height=180;
  canvas.getContext('2d').drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,180,180);
  bitmap.close();return canvas.toDataURL('image/jpeg',.84);
 }
 function notices(){
  const list=[];
  if(load('promo-notices7',true))for(const p of promotions){
   if(p.ends<today()||p.starts>today())continue;
   const ending=alertPrefs.expiry&&p.ends<=add(today(),Number(alertPrefs.days)||3);
   list.push({key:'offer:'+p.id+':'+(ending?'end':'live'),title:p.discount+'% · '+p.merchant,
    text:(ending?'Vence pronto':'Promoción de empresa')+' · '+p.place+' · Hasta '+fmt(p.ends),id:p.id});
  }
  for(const p of accountInfo?.mine||[])if(p.state!=='withdrawn')list.push({key:'mine:'+p.id+':'+p.state,title:p.merchant+' · '+p.discount+'%',text:'Tu promoción · '+(labels[p.state]||'En revisión'),mine:true});
  for(const t of accountInfo?.subs||[])if(alertPrefs.expiry&&t.until_ms&&t.until_ms>Date.now()&&t.until_ms-Date.now()<=7*86400000)
   list.push({key:'plan:'+t.plan+':'+t.until_ms,title:plans[t.plan][0],text:'Vigente hasta el '+localDate(t.until_ms),plan:true});
  return list;
 }
 function newsBlock(){
  const read=new Set(load('news-read7',[])),items=notices().sort((a,b)=>Number(read.has(a.key))-Number(read.has(b.key)));
  if(!items.length&&!feedError)return '';
  const count=items.filter(x=>!read.has(x.key)).length;
  return `<section class="sgCommunity" id="sgNews"><details ${count?'open':''}><summary>Empresas y planes · ${count} sin leer</summary>
   ${feedError?'<p>No se pudieron actualizar las promociones. Vuelve a abrir SaleGo.</p>':''}
   ${count?'<button data-news-all>Marcar estos avisos como leídos</button>':''}
   ${items.map(x=>`<div class="sgNews">${read.has(x.key)?'':'<span class="sgFlag">NUEVO · </span>'}<b>${E(x.title)}</b><p>${E(x.text)}</p>
    <button data-news="${E(x.key)}">${x.mine?'Mis promociones':x.plan?'Ver mi plan':'Ver descuento'}</button></div>`).join('')}</details></section>`;
 }
 function showNews(){
  const anchor=document.querySelector('#alertPrefBox');
  if(!anchor||document.getElementById('sgNews'))return;
  anchor.insertAdjacentHTML('afterend',newsBlock());
 }
 function markNews(key){
  const old=new Set(load('news-read7',[]));
  const keys=notices().filter(x=>!key||x.key===key||old.has(x.key)).map(x=>x.key);
  save('news-read7',keys);
  document.getElementById('sgNews')?.remove();showNews();
 }
 async function loadCommunity(){
  try{
   community=await api(null,'community');
   if(community.profile)api({action:'visit'}).catch(()=>{});
   const params=new URLSearchParams(location.search);
   if(params.has('bienvenida')){
    history.replaceState(null,'','/');
    if(community.profile?.audience==='business'){location.replace('/?empresas');return}
   }
   if(!community.profile&&!params.has('empresas')&&!params.has('cuenta')&&!params.has('membership'))welcome();
   [accountInfo,promotions]=await Promise.all([api().catch(()=>null),api(null,'feed').catch(()=>{feedError=true;return []})]);
  }catch(e){fetchError=e.message}
  const block=document.getElementById('sgProfile');
  if(block&&!block.querySelector('details[open]'))block.innerHTML=profileHTML();
  document.getElementById('sgNews')?.remove();showNews();
 }
 function startCommunity(){
  if(!communityEnabled||!betaSandbox)return;
  if(new URLSearchParams(location.search).has('cuenta'))go('account');
  new MutationObserver(showNews).observe(document.getElementById('view'),{childList:true});
  loadCommunity();
  document.addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-reload-profile'))return loadCommunity();
   if(b.hasAttribute('data-news-all')||b.dataset.alertAction==='readall')return markNews();
   if(!b.dataset.news)return;
   const item=notices().find(x=>x.key===b.dataset.news);if(!item)return;
   markNews(item.key);
   if(item.mine){location.assign('/?empresas');return}
   if(item.plan){go('account');document.getElementById('sgPlans').open=true;return}
   brandState.key='';go('brands');
   const feed=document.getElementById('sgFeed');
   if(!feed)return;
   feed.open=true;await run(feed);
   const ticket=Array.from(feed.querySelectorAll('[data-offer]')).find(el=>el.dataset.offer===item.id);
   if(ticket){ticket.open=true;ticket.scrollIntoView({block:'center'})}
   else feed.scrollIntoView({block:'center'});
  });
  document.addEventListener('submit',async e=>{
   const form=e.target,mode=form.dataset.community;if(!mode)return;
   e.preventDefault();if(form.inert)return;
   const f=new FormData(form),out=form.querySelector('output');
   form.inert=true;out.textContent='Guardando…';
   try{
    if(mode==='help'){
     await api({action:'support',category:f.get('category'),message:f.get('message')});
     form.reset();out.textContent='Mensaje recibido. Gracias por ayudarnos a mejorar.';
     community.support.unshift({status:f.get('category'),created:Date.now()});community.support.length=Math.min(5,community.support.length);return;
    }
    const photo=f.has('remove')?'':await photoData(f.get('photo'));
    const name=f.get('alias').trim(),audience=f.get('audience');
    await api({action:'profile',name,audience});
    community.profile={name,audience};
    if(mode==='join'){
     form.closest('dialog').close();
     if(audience==='business'){location.assign('/?empresas');return}
     go('home');return;
    }
    const prefs={...alertPrefs,expiry:f.has('expiry'),newOffers:f.has('newOffers')};
    alertPrefs=prefs;
    const saved=[save('alerts-prefs-v1',prefs),save('promo-notices7',f.has('promos')),photo===null||save('profile-photo7',photo)].every(Boolean);
    updateAlertBadge();
    const block=document.getElementById('sgProfile');
    if(block){block.innerHTML=profileHTML();block.querySelector('[data-profile-status]').textContent=saved?'Perfil actualizado.':'Se guardó el perfil. Revisa el almacenamiento local de foto y avisos.'}
   }catch(err){out.textContent=err.message}
   finally{form.inert=false}
  });
 }
 if(communityEnabled)styles.textContent+=communityStyles;
 const plans={personal:['Personas Plus',2990],business:['Negocios Plus',9990,3],premium:['Negocios Premium',19990,10]};
 const empty={enabled:false,subs:[],queue:[],mine:[]};
 const labels={pending:'En revisión',published:'Publicado',withdrawn:'Retirado',rejected:'Rechazado'};
 const panel=()=>profileBlock()+'<details class="panel sg" id="sgPlans"><summary>Planes y suscripciones</summary><div></div><p role="status"></p></details>';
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
 const localDate=n=>new Date(n).toLocaleDateString('es-CL',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Santiago'});
 function prices(data,biz){
  const current=data.subs.find(s=>s.active&&(s.plan!=='personal')===biz);
  const preview=data.tests?.find(t=>t.active&&(t.plan!=='personal')===biz);
  const free=!current&&!preview;
  const list=items=>'<ul class="sgBenefits">'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
  const price=(name,n,features,badge,extra='')=>`<article class="${n?'sgFeatured':''}">
   <div class="sgFlex"><b>${name}</b>${badge?'<span class="sgChipPlan">'+badge+'</span>':''}</div>
   <strong class="sgAmount">${clp(n)} <small>CLP / mes</small></strong>${list(features)}${extra}</article>`;
  const basic=price('Personas Free',0,['Beneficios y favoritos','Billetera y simulador de ahorro'],free?'Plan actual':'');
  const cards=(biz?['business','premium']:['personal']).map(key=>{
   const [title,amount,limit]=plans[key];
   const badge=current?.plan===key?(current.state==='trial'?'Prueba gratuita':'Plan actual'):preview?.plan===key?'Simulación':'';
   const features=limit?['Hasta '+limit+' descuentos simultáneos','Publicación con revisión','Estadísticas y canjes']:['Todo lo incluido en Free','Agenda de favoritos para los próximos 7 días'];
   return price(title,amount,features,badge,tier(key,data));
  }).join('');
  return '<div class="sgPrices">'+(biz?'':basic)+cards+'</div><p class="sgNote">'+
   (data.enabled?'Renovación mensual con Mercado Pago.':'Precios mensuales en pesos chilenos. Los cobros reales están desactivados.')+'</p>';
 }
 function testPlan(data,business){
  const t=data.tests?.find(x=>(x.plan!=='personal')===business);
  if(!t)return '';
  const status={authorized:'Autorizada',pending:'Pendiente de autorización',creating:'En proceso',paused:'Renovación pausada',cancelled:'Renovación cancelada'};
  const buttons=t.state==='creating'?'':btn('test-sync','Consultar pago',t.plan)+
   (t.state==='cancelled'?'':btn('test-cancel','Cancelar renovación',t.plan));
  const coverage=t.active?'Vigente hasta el '+localDate(t.until_ms):t.until_ms&&t.until_ms<=Date.now()?'Venció el '+localDate(t.until_ms):'Sin acceso de prueba vigente';
  return `<article><div class="sgFlex"><b>${plans[t.plan][0]}</b><span class="sgChipPlan">Pago simulado</span></div>
   <div>${coverage}</div><small>Mercado Pago · ${status[t.state]||'Revisar'}${t.checked?' · Consultado el '+localDate(t.checked):''}</small>
   ${t.active&&business?'<div>'+t.drafts.length+' de '+t.limit+' cupos privados · Sin publicación</div>':''}
   <div class="sgCenter">${buttons}</div></article>`;
 }
 function tier(key,data){
  const [title,price]=plans[key],s=data.subs.find(x=>x.plan===key);
  const busy=data.subs.some(x=>(x.plan==='personal')===(key==='personal')&&(x.active||x.state!=='cancelled'));
  const cost=clp(price)+' CLP al mes';
  let action='';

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
  return action?'<div class="sgNote">'+action+'</div>':'';
 }
 function ticket(p){
  return `<article class="sgTicket"><strong>${E(p.discount||0)}%</strong><div><b>${E(p.merchant||'Tu comercio')}</b><small>${E(p.place||'Sucursal o canal')}</small></div>
   <div style="grid-column:1/-1">${E(p.terms||'Condiciones del descuento')}<small>${p.starts&&p.ends?fmt(p.starts)+' — '+fmt(p.ends,{day:'numeric',month:'short',year:'numeric'}):'Define la vigencia'}</small></div></article>`;
 }
 function statsPanel(data){
  const metrics=[['views','Aperturas'],['saves','Guardados'],['redemptions','Canjes']];
  const total=k=>data.mine.reduce((n,p)=>n+p[k],0);
  const cards=metrics.map(([k,name])=>`<div><strong>${total(k)}</strong>${name}</div>`).join('');
  const ordered=[...data.mine].sort((a,b)=>b.redemptions-a.redemptions||b.views-a.views);
  const peak=Math.max(1,...ordered.flatMap(p=>metrics.map(([k])=>p[k])));
  return `<div class="sgStats">${cards}</div><p class="sgNote">Hasta 50 promociones del plan actual. Una apertura por perfil y cupón. Solo se cuentan los canjes validados.</p>
   ${ordered.length?'<h3>Por canjes</h3>':'Cuando envíes tu primera promoción, verás su actividad aquí.'}
   ${ordered.map(p=>`<article><div class="sgFlex"><b>${E(p.merchant)} · ${p.discount}%</b><small>${E(p.place)}</small></div>
   <small>${fmt(p.starts)} — ${fmt(p.ends)}</small>
   ${metrics.map(([k,name])=>`<div class="sgMetric"><span>${name}</span><progress aria-label="${name}" max="${peak}" value="${p[k]}"></progress><b>${p[k]}</b></div>`).join('')}</article>`).join('')}`;
 }
 function editor(data){
  const d={merchant:data.profile?.name||'',starts:today(),...load('merchant-draft',{})},active=data.subs.find(s=>s.active&&s.plan!=='personal');
  const limit=active?plans[active.plan][2]:0,used=active?.used??0;
  const sandbox=data.tests?.find(t=>t.active&&t.limit);
  const drafts=sandbox?`<details><summary>Borradores privados · ${plans[sandbox.plan][0]} (${sandbox.drafts.length}/${sandbox.limit})</summary>
   <p>${sandbox.drafts.length} de ${sandbox.limit} cupos. Estos descuentos quedan fuera del catálogo.</p>
   ${sandbox.drafts.map(d=>ticket(d)+btn('remove-test','Eliminar borrador privado',d.id)).join('')}</details>`:'';
  const summary=active?`<article><b>Mis descuentos</b><strong>${used} de ${limit} cupos usados</strong>
   <progress style="width:100%;accent-color:#d99d39" aria-label="Cupos usados" max="${limit}" value="${used}"></progress>
   <small>Los descuentos en revisión y publicados ocupan un cupo hasta su vencimiento o retiro.</small></article>`:'';
  const status=p=>!active&&p.state==='published'?'Sin cobertura':p.ends<today()&&['published','pending'].includes(p.state)?'Vencido':p.state==='published'&&p.starts>today()?'Programado':labels[p.state];
  function field(name,title,type,max){
   return `<label>${title}<input required type="${type}" name="${name}" value="${E(d[name]??'')}" ${type==='number'?'min="1" max="100"':type==='text'?'minlength="2" maxlength="'+max+'"':''}></label>`;
  }
  return `${summary}<details data-editor><summary>Crear descuento</summary>
  <form data-promo>${field('merchant','Nombre del negocio','text',70)}${field('discount','Descuento (%)','number')}
  ${field('place','Sucursal, comuna o canal online','text',150)}<div class="sgDates">${field('starts','Desde','date')}${field('ends','Hasta','date')}</div>
  <label>Condiciones, topes y exclusiones<textarea name="terms" required minlength="2" maxlength="600">${E(d.terms||'')}</textarea></label>
  <b>Vista previa</b><div data-preview>${ticket(d)}</div>
  <div class="sgCenter"><button class="btn" value="draft">Guardar borrador local</button>
  ${sandbox&&sandbox.drafts.length<sandbox.limit?'<button class="btn" value="sandbox">Guardar en prueba privada</button>':''}
  ${sandbox&&!active?'':active&&used>=limit?'Sin cupos disponibles. Puedes guardar el borrador.':active?'<button class="btn sgGold" value="submit">Enviar a revisión</button>':'El borrador queda en este navegador. Para enviarlo necesitas un plan de negocio activo.'}</div></form></details>${drafts}
  ${data.mine.length?'<h3>Mis promociones</h3>':''}
  ${data.mine.map(p=>`<article><div class="sgFlex"><b>${E(p.merchant)} · ${p.discount}%</b><span class="sgChipPlan">${status(p)}</span></div>
   <small>${E(p.place)} · ${fmt(p.starts)} — ${fmt(p.ends)}</small><div>${E(p.terms)}</div>
   <div class="sgCenter">${btn('duplicate','Usar como base',p.id)}${['pending','published'].includes(p.state)?btn('withdraw','Retirar',p.id):''}</div></article>`).join('')}`;
 }
 function company(root){
  const data=root.info,sub=data.subs.find(x=>x.plan!=='personal'&&(x.active||x.state!=='cancelled'));
  const tabs={offers:'Promociones',stats:'Estadísticas',plan:'Suscripción'};
  const tab=root.section||'offers';
  const trial=data.trial&&!sub?btn('trial','Activar Premium gratis por 30 días','',true):'';
  const collect=`<details class="sgCollect"><summary>Validar canje</summary>
   <form data-redeem><label>Código del cliente<input required name="code" autocomplete="off" maxlength="10" pattern="[a-fA-F0-9]{10}" placeholder="10 caracteres"></label>
   <button class="btn sgGold">Confirmar canje</button></form></details>`;
  root.querySelector('div').innerHTML=`<div class="sgCompanyHead"><div><b>SaleGo <em>Empresas</em></b><small>${sub?plans[sub.plan][0]+(sub.active?(sub.state==='trial'?' · Gratis hasta ':' · Hasta ')+localDate(sub.until_ms):sub.state==='trial'?' · Finalizado':' · Pendiente'):'Sin plan activo'}</small></div><a href="/">Volver a SaleGo</a></div>
   ${data.trial&&tab==='plan'&&!sub?'<p>La prueba gratuita dura 30 días y termina sin renovación.</p>'+trial:''}
   <div class="sgMenu">${Object.entries(tabs).map(([k,v])=>btn('section',v,k,k===tab)).join('')}</div>
   <section class="panel"><h2>${tabs[tab]}</h2>
   ${tab==='stats'?statsPanel(data):tab==='plan'?testPlan(data,true)+prices(data,true):
    (sub?.active?collect:'<p>Prepara tu primer descuento. En Suscripción puedes revisar tus opciones para publicar.</p>')+editor(data)}</section>`;
 }
 function customer(p){
  return `<details class="sgTicket" data-offer="${E(p.id)}"><summary><strong>${p.discount}%</strong><span>${E(p.merchant)}${p.verified?'<small class="sgSeal">✓ Empresa verificada</small>':''}<small>${E(p.place)}</small></span></summary>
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
  const data=root.info,biz=!!root.biz;
  root.querySelector('div').innerHTML=`<div class="sgTabs">${btn('person','Personas','',!biz)}${btn('biz','Pymes y empresas','',biz)}</div>

  ${testPlan(data,!!biz)}
  ${prices(data,biz)}
  ${biz&&betaSandbox?'<a class="btn sgGold" href="/?empresas">Abrir SaleGo Empresas</a>':''}
  ${!biz&&[...data.subs,...(data.tests||[])].some(s=>s.plan==='personal'&&s.active)?week():''}
  ${data.queue.length?'<h3>Revisión de comercios</h3>'+data.queue.map(p=>coupon(p)+btn('approve','Publicar',p.id)+btn('reject','Rechazar',p.id)).join(''):''}`;
 }
 async function api(body,path='account'){
  if(!betaSandbox){if(body)throw Error('Solo en la beta.');return empty}
  const headers=communityEnabled?{'X-SaleGo-Profile':betaProfile}:{};
  if(body)headers['Content-Type']='application/json';
  const res=await fetch('/members/'+path,{cache:'no-store',headers,...(body?{method:'POST',body:JSON.stringify(body)}:{})});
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
    if(communityEnabled)accountInfo=root.info;
    if(root.isConnected)draw(root);
   }
   status.textContent=body?.action==='test-payment'?'Estado actualizado.':body?.action==='test-draft'?'Prueba privada actualizada.':body?.action==='submit'?'Enviado a revisión.':body?.action==='redeem'?'Canje confirmado.':'';
  }catch(err){status.textContent=err.message;status.scrollIntoView({block:'center'})}
  finally{root.busy=content.inert=false}
 }
 document.addEventListener('toggle',e=>{
  if(e.target.open&&['sgPlans','sgFeed'].includes(e.target.id))run(e.target);
 },true);
 document.addEventListener('click',e=>{
  const button=e.target.closest('#sgPlans [data-sg],#sgCompany [data-sg]');
  if(!button)return;
  const root=button.closest('#sgPlans,#sgCompany'),{sg:action,key}=button.dataset;
  if(action==='duplicate'){
   const promo=root.info.mine.find(p=>p.id===key),editor=root.querySelector('[data-editor]'),form=editor.querySelector('form');
   if(!promo||form.dataset.changed&&!confirm('¿Reemplazar los datos sin guardar del formulario?'))return;
   editor.open=true;
   for(const k of ['merchant','discount','place','terms'])form.elements[k].value=promo[k];
   form.elements.starts.value=today();form.elements.ends.value='';
   form.dispatchEvent(new Event('input',{bubbles:true}));
   form.elements.ends.focus();return;
  }
  if(action==='remove-test'){
   if(confirm('¿Eliminar este borrador privado?'))run(root,{action:'test-draft',remove:key});
   return;
  }
  if(action==='test-sync'||action==='test-cancel'){
   const sub=root.info.tests.find(t=>t.plan===key);
   if(action==='test-cancel'&&!confirm('¿Cancelar la renovación de prueba de '+plans[key][0]+'?'+(sub?.active?' Mantendrás el acceso de prueba hasta el '+localDate(sub.until_ms)+'.':'')))return;
   return run(root,{action:'test-payment',op:action.slice(5),plan:key});
  }
  if(action==='section'){
   if(key===(root.section||'offers'))return;
   const f=root.querySelector('form[data-promo]');
   if(f?.dataset.changed&&!save('merchant-draft',Object.fromEntries(new FormData(f)))&&!confirm('No se pudo guardar el borrador. ¿Salir igualmente?'))return;
   root.section=key;draw(root);root.querySelector('[role=status]').textContent='';return}
  if(['biz','person'].includes(action)){root.biz=action==='biz';draw(root);return}
  if(action==='trial'&&!confirm('¿Activar 30 días de Premium de prueba sin cobro ni renovación?'))return;
  if(action==='cancel'&&!confirm('¿Cancelar la renovación de '+plans[key][0]+'? Mantendrás el acceso por el período pagado.'))return;
  if(action==='withdraw'&&!confirm('¿Retirar este descuento?'))return;
  run(root,{action,...(['resume','cancel','sync'].includes(action)?{plan:key}:{id:key})});
 });
 document.addEventListener('input',e=>{
  const form=e.target.closest('#sgCompany [data-promo]');
  if(!form)return;
  form.dataset.changed='1';
  form.querySelector('[data-preview]').innerHTML=ticket(Object.fromEntries(new FormData(form)));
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
  if(e.submitter?.value==='submit'){
   if(confirm('¿Enviar el descuento de '+b.discount+'% de '+b.merchant+' a revisión para publicarlo en la beta?'))return run(root,{action:'submit',...b});
   return;
  }
  preview.innerHTML=(save('merchant-draft',b)?'Borrador guardado en este navegador.':'No se pudo guardar.')+ticket(b);
 });
 window.addEventListener('load',()=>{
  startCommunity();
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
