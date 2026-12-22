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
 @media(max-width:420px){#sgCompany .sgMenu button{font-size:13px;flex-basis:40%}#sgPlans .sgTabs button{font-size:13px}#sgCompany .sgCompanyHead b{font-size:21px}}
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
 .sgCover{display:block;width:100%;aspect-ratio:2;object-fit:cover;border-radius:15px;margin-block:12px}
 .sgHero{border-radius:18px;padding:20px;background:linear-gradient(120deg,#452e11,#201b18);color:white;margin:15px 0}
 .sgHero p,.sgHero small{color:#ffda77}
 #sgHub button{white-space:normal;overflow-wrap:anywhere;max-width:100%;margin:3px 0}
 #sgHub{padding-bottom:calc(18px + env(safe-area-inset-bottom))}
 body .topright :is(#accountBtn60,#theme,#settingsBtn){display:none!important}
 body .pure-shortcuts{display:flex;flex-wrap:wrap;gap:8px}
 body .pure-shortcuts .btn{flex:1;min-height:44px}
 #sgDirectory{margin:12px 0;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
 #sgDirectory h2{font-size:18px}
 #sgProfile>.sgLine{margin-bottom:10px}
 #sgProfile .sgLine button{flex:1 1 145px}
  .sgCommunity .sgFlag{font-size:12px;font-weight:700;color:var(--green)}
 #sgFeed .sgSeal{display:block;font-weight:700;color:var(--green)}
 `;
 const categories={critique:'Crítica',idea:'Propuesta de mejora',error:'Error'};
 const prompts={
  critique:'¿Qué te resultó incómodo o confuso? Cuéntanos en qué pantalla ocurrió.',
  idea:'¿Qué cambiarías o agregarías? ¿En qué te ayudaría?',
  error:'¿Qué hiciste, qué esperabas y qué ocurrió?'
 };
 function feedback(){
  hub(`<h2>Críticas y mejoras</h2><p>Tu opinión nos ayuda a decidir qué cambiar en SaleGo.</p>
   <form data-community="help">
    <label>Quiero compartir<select name="category">${Object.entries(categories).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
    <label>Tu mensaje<textarea required name="message" rows="5" minlength="8" maxlength="800" placeholder="${prompts.critique}"></textarea></label>
    <small data-length>0 / 800 · Mínimo 8 caracteres</small>
    <small>Privado entre tú y Administración. Evita compartir claves, datos de pago o información personal. Hasta 5 mensajes en 24 horas.</small>
    <button class="sgPrimary">Enviar opinión</button><output role="status"></output>
   </form>
   <details><summary>Mis últimos 5 mensajes</summary><div data-history></div></details>`);
  const f=document.querySelector('#sgHub form'),field=f.elements.message;
  f.elements.category.onchange=()=>field.placeholder=prompts[f.elements.category.value];
  field.oninput=()=>f.querySelector('[data-length]').textContent=field.value.length+' / 800 · Mínimo 8 caracteres';
  const history=f.nextElementSibling;
  history.ontoggle=async()=>{
   if(!history.open)return;
   const box=history.querySelector('[data-history]');
   box.textContent='Buscando mensajes…';
   try{
    const {support}=await api(null,'community');
    box.innerHTML=support.map(t=>`<article class="sgNews"><b>${categories[t.category]||'Mensaje'} · ${t.status==='closed'?'Revisado':'Recibido'}</b>
     <small>${localDate(t.created)}</small><p style="white-space:pre-wrap">${E(t.message)}</p></article>`).join('')||'<p>Todavía no has enviado opiniones.</p>';
   }catch(err){box.textContent=err.message}
  };
 }

 // Version 1-L, byte mode, fixed mask 0. Keep single-use codes entirely on device.
 function qr(code){
  if(!/^[A-F0-9]{10}$/.test(code))throw Error('Código inválido');
  const bytes=[64,160],words=Array(7).fill(0);
  for(const c of code){
   const v=c.charCodeAt(0);
   bytes[bytes.length-1]|=v>>4;bytes.push((v&15)<<4);
  }
  while(bytes.length<19)bytes.push(bytes.length%2?17:236);
  function multiply(a,b){
   let n=0;
   for(;b;b>>=1){if(b&1)n^=a;a=(a<<1)^((a&128)?285:0)}
   return n;
  }
  for(const v of bytes){
   const f=words.shift()^v;words.push(0);
   [127,122,154,164,11,68,117].forEach((c,i)=>words[i]^=multiply(f,c));
  }
  const bits=bytes.concat(words).map(v=>v.toString(2).padStart(8,'0')).join('');
  const grid=Array.from({length:21},()=>Array(21).fill(null));
  for(let i=0;i<21;i++)grid[6][i]=grid[i][6]=1-i%2;
  for(const [x,y] of [[3,3],[17,3],[3,17]])for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   if(grid[y+i]?.[x+j]===undefined)continue;
   grid[y+i][x+j]=+[0,1,3].includes(Math.max(Math.abs(i),Math.abs(j)));
  }
  for(let i=0;i<15;i++){
   const v=(0x77c4>>i)&1;
   grid[i<6?i:i<8?i+1:i+6][8]=v;
   grid[8][i<8?20-i:i===8?7:14-i]=v;
  }
  grid[13][8]=1;
  let k=0,up=true;
  for(let x=20;x>0;x-=2){
   if(x===6)x--;
   for(let n=0;n<21;n++){
    const y=up?20-n:n;
    for(const j of [x,x-1])if(grid[y][j]===null)grid[y][j]=Number(bits[k++])^((y+j)%2===0);
   }
   up=!up;
  }
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=232;canvas.style.cssText='display:block;max-width:100%;height:auto;margin:12px auto';
  canvas.setAttribute('aria-label','QR de canje');
  ctx.fillStyle='white';ctx.fillRect(0,0,232,232);ctx.fillStyle='black';
  grid.forEach((r,y)=>r.forEach((v,x)=>{if(v)ctx.fillRect(32+x*8,32+y*8,8,8)}));
  return canvas;
 }
 const hubButton=(op,label,key='')=>`<button type="button" class="btn" data-hub="${op}" data-ref="${E(key)}">${E(label)}</button>`;
 function hub(html){
  let d=document.getElementById('sgHub');
  if(!d){
   d=document.createElement('dialog');d.id='sgHub';d.className='sgCommunity';
   document.body.append(d);d.addEventListener('close',()=>d.remove());
  }
  d.innerHTML=`<div class="sgLine"><b class="sgMeta">SaleGo · Beta</b>${hubButton('close','Cerrar')}</div>${html}<p role="status"></p>`;
  if(!d.open)d.showModal();
  d.scrollTop=0;
 }
 function discover(){
  const prefs=load('discover8',{}),place=norm(prefs.place);
  const local=new Set(place?nearAvailable().filter(({l})=>norm(l.commune)===place).map(({o})=>o.id):[]);
  const picks=featured().filter(o=>(!place||local.has(o.id))&&(!prefs.category||o.category===prefs.category)).slice(0,4);
  hub(`<h2>Tu selección de hoy</h2><p>Elige una comuna para limitar los resultados a locales del directorio. Tus filtros se guardan en este navegador.</p>
   <form id="sgDiscover"><label>Interés<select name="category"><option value="">Todas las categorías</option>
   ${[...new Set(offers.map(o=>o.category))].sort().map(c=>`<option ${c===prefs.category?'selected':''}>${E(c)}</option>`).join('')}</select></label>
   <label>Comuna<input name="place" list="sgPlaces" maxlength="60" value="${E(prefs.place||'')}" placeholder="Todas"></label>
   <datalist id="sgPlaces">${[...new Set(nearLocations.map(l=>l.commune))].sort().map(c=>`<option value="${E(c)}"></option>`).join('')}</datalist>
   <button class="sgPrimary">Buscar beneficios</button></form>
   <div class="sgNews">${picks.map(o=>hubButton('offer',o.name+' · '+o.discount+' · '+o.bank,o.id)).join('')||'<p>Sin coincidencias verificadas para hoy. Prueba con otra comuna o revisa el calendario.</p>'}</div>
   <div class="sgLine">${hubButton('reset','Borrar filtros')}${hubButton('go','Calendario','calendar')}${hubButton('go','Cerca de ti','nearby')}</div>`);
 }
 function pilot(){
  hub(`<div class="sgHero"><small>PRIMEROS 100 · CHILE</small><h2>Encuentra dónde ahorrar hoy</h2><p>Explora descuentos, sigue negocios de tu barrio y guarda los beneficios que te sirven.</p></div>
   ${hubButton('tour','Conocer SaleGo','0')}
   <h3>Participa en la prueba</h3>
   ${!community?.profile?hubButton('go','Completar mi perfil','account'):community.joined?'<p>Ya estás inscrito.</p>'+hubButton('leave','Retirar inscripción'):
   '<form id="sgPilot"><label class="sgLine"><input type="checkbox" required> Quiero participar. SaleGo guardará mi inscripción asociada a mi perfil hasta que la retire.</label><button class="sgPrimary">Inscribirme gratis</button></form>'}
   <details><summary>Preguntas frecuentes</summary><b>¿Tiene costo?</b><p>La beta no cobra ni activa renovaciones reales.</p><b>¿Cómo canjeo?</b><p>Abre el descuento directo y muestra en caja el QR o el código antes de que venza.</p><b>¿Cómo aviso de un error?</b><p>En Mi cuenta, abre Críticas y mejoras.</p></details>
   <details><summary>Términos · Borrador</summary><p>Uso personal en fase de prueba. Revisa topes, fechas y tarjetas con el comercio antes de comprar. Publica solo promociones e imágenes que tengas autorización para usar. SaleGo puede retirar ofertas incorrectas y suspender usos abusivos.</p></details>
   <details><summary>Privacidad · Borrador</summary><p>El servidor registra alias, tipo de perfil, participación, actividad, seguimiento de negocios, canjes y consultas de soporte. Usamos estos datos para operar la beta y medir su uso. Administración revisa las fichas y solicitudes. Foto personal y preferencias quedan en este navegador. La ubicación es opcional. Solicita correcciones o eliminación desde Críticas y mejoras.</p></details>`);
 }
 function shopForm(data){
  if(!data.profile)return '<a class="btn" href="/registro">Registrar empresa</a>';
  const s=data.shop||{};
  return `<p>${E(data.profile.name)} · ${data.followers||0} seguidores</p>
   <form id="sgStore"><label>Horarios<input name="hours" maxlength="160" value="${E(s.hours||'')}"></label>
   <label>Sucursales públicas<textarea name="branches" maxlength="500" placeholder="Una por línea">${E(s.branches||'')}</textarea></label>
   ${s.cover?`<img class="sgCover" alt="Portada" src="${E(s.cover)}"><label><input type="checkbox" name="clear"> Quitar portada</label>`:''}
   <label>Portada opcional · Hasta 4 MB<input type="file" accept="image/jpeg,image/png,image/webp" name="cover"></label>
   <small>El logo se edita en Editar empresa. Solo se publicarán el nombre, logo, portada, horarios, sucursales y número de seguidores. La ficha necesita verificación.</small>
   <label><input name="visible" type="checkbox" ${s.visible?'checked':''}> Mostrar mi ficha en la beta al estar verificada</label>
   <button class="btn sgGold">Guardar ficha</button></form>`;
 }
 async function shopDetail(id){
  const [s,feed]=await Promise.all([api(null,'shops?id='+encodeURIComponent(id)),api(null,'feed')]);
  hub(`${s.cover?`<img class="sgCover" alt="" src="${E(s.cover)}">`:''}
   ${s.logo?`<img class="sgFace" alt="Logo" src="${E(s.logo)}">`:''}<h2>${E(s.name)}</h2>
   <b>✓ Empresa verificada · ${s.followers} seguidores</b><p>${E(s.hours)}</p><p style="white-space:pre-line">${E(s.branches)}</p>
   ${s.mine?'':hubButton(s.following?'unfollow':'follow',s.following?'Dejar de seguir':'Seguir negocio',s.id)}
   <h3>Descuentos vigentes</h3>${feed.filter(p=>p.shopId===id).map(p=>hubButton('coupon',p.discount+'% · '+p.place,p.id)).join('')||'<p>Sin promociones vigentes. Revisa otros negocios.</p>'}
   <p>${hubButton('shops','Todos los negocios')}</p>`);
 }
 function initHub(){
  const params=new URLSearchParams(location.search);
  if(params.has('opinion'))feedback();else if(params.has('beta'))pilot();
  document.addEventListener('click',async e=>{
   const b=e.target.closest('[data-hub]');if(!b||b.disabled)return;
   const {hub:op,ref}=b.dataset,d=b.closest('dialog');
   b.disabled=true;
   try{
    if(op==='close')d.close();
    if(op==='go'){d?.close();if(ref==='brands')brandState.key='';go(ref)}
    if(op==='pilot')pilot();
    if(op==='feedback')feedback();
    if(op==='tour'){
     const steps=[['Elige tus intereses','En Inicio, abre Para ti para buscar por categoría y comuna.','home','Ir a Inicio'],['Sigue a tus favoritos','En Comercios, abre Negocios verificados. Los que sigues aparecen primero.','brands','Ir a Comercios'],['Aprovecha tus cupones','En Comercios, abre los descuentos directos y pide tu QR en caja.','brands','Ir a Comercios']];
     const i=Number(ref),[title,text,action,label]=steps[i];
     hub(`<div class="sgHero"><b>${i+1} de 3</b><h2>${title}</h2><p>${text}</p></div><div class="sgLine">${hubButton('go',label,action)}${i<2?hubButton('tour','Siguiente',i+1):hubButton('pilot','Terminar')}</div>`);
    }
    if(op==='leave'){await api({action:'pilot',join:false});community.joined=false;pilot()}
    if(op==='reset')save('discover8',{});
    if(['discover','reset'].includes(op)){
     if(!nearLoaded&&!nearLoading)await nearLoad();
     discover();
    }
    if(op==='offer'){d.close();detail(ref)}
    if(op==='shops'){
     const shops=await api(null,'shops');
     hub(`<h2>Negocios verificados</h2><p>Los que sigues aparecen primero.</p><div class="sgLine">${shops.map(s=>hubButton('shop',(s.following?'♥ ':'')+s.name,s.id)).join('')||'<p>Aún no hay fichas visibles. Explora los descuentos bancarios.</p>'}${hubButton('go','Ver comercios','brands')}</div>`);
    }
    if(op==='shop')await shopDetail(ref);
    if(['follow','unfollow'].includes(op)){await api({action:'follow',enabled:op==='follow',id:ref});await shopDetail(ref)}
    if(op==='coupon'){
     d.close();brandState.key='';go('brands');
     const f=document.getElementById('sgFeed');f.open=true;await run(f);
     const el=Array.from(f.querySelectorAll('[data-offer]')).find(t=>t.dataset.offer===ref);
     if(el){el.open=true;el.scrollIntoView({block:'center'})}
    }
   }catch(err){hub('<p>'+E(err.message)+'</p>')}
   finally{b.disabled=false}
  });
  document.addEventListener('submit',async e=>{
   const f=e.target;
   if(!['sgPilot','sgStore','sgDiscover'].includes(f.id))return;
   e.preventDefault();const form=new FormData(f);f.inert=true;
   const root=f.closest('#sgCompany,dialog'),status=root.querySelector('[role=status]');
   try{
    if(f.id==='sgPilot'){await api({action:'pilot',join:true});community.joined=true;pilot()}
    if(f.id==='sgDiscover'){
     if(!save('discover8',{category:form.get('category'),place:form.get('place').trim()}))throw Error('No se pudieron guardar los filtros.');
     discover();
    }
    if(f.id==='sgStore'){
     const cover=form.has('clear')?'':(await photoData(form.get('cover'),true))??root.info.shop?.cover??'';
     if(cover.length>70000)throw Error('Prueba con una portada más sencilla.');
     const shop={cover,visible:form.has('visible'),hours:form.get('hours'),branches:form.get('branches')};
     await api({action:'shop',updated:root.info.profile.updated,...shop});
     root.info.shop=shop;draw(root);status.textContent='Ficha guardada.';status.scrollIntoView({block:'center'});
    }
   }catch(err){status.textContent=err.message;status.scrollIntoView({block:'center'})}
   finally{f.inert=false}
  });
 }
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
  if(!community)return `${fetchError?betaExit():""}<p>${E(fetchError||'Cargando perfil…')}</p>${fetchError?'<button data-reload-profile>Reintentar</button>':''}`;
  const user=community.profile,role=user?.audience,name=user?.name||'Tu perfil';
  const current=accountInfo?.subs?.find(t=>t.active&&(t.plan!=='personal')===(role==='business'));
  const plan=current?plans[current.plan][0]+(current.state==='trial'?' · Prueba gratuita':''):role==='business'?'Sin plan activo':'Personas Free';
  return `<div class="sgLine">${face(name)}<div class="sgMeta"><h2>${E(name)}</h2><small>${accountInfo?plan:'Revisa tu plan en Planes y suscripciones'}</small></div>
    <a href="/?empresas">Empresas →</a></div>
   <details><summary>${user?'Editar perfil':'Completar perfil'}</summary>
   <form data-community="edit">${aliasField(user?.name||'')}${roleSelect(role)}
   <label>Foto opcional<input type="file" accept="image/jpeg,image/png,image/webp" name="photo"></label>
   ${checkPref('remove','Quitar foto de este navegador',false)}
   <button class="sgPrimary">Guardar cambios</button><output role="status"></output></form></details>
   <div class="sgLine sgNews">${hubButton('feedback','Críticas y mejoras')}${hubButton('pilot','Conocer la beta')}</div>
   <details><summary>Privacidad y sesión</summary>${privacy}<form method="post" action="/_beta/logout"><button>Cerrar sesión</button></form></details>
   <output role="status" data-profile-status></output>`;
 }
 function profileBlock(){
  return communityEnabled?`<section class="sgCommunity" id="sgProfile">${profileHTML()}</section>`:'';
 }
 async function photoData(file,wide=false){
  if(!file?.name)return null;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4000000)throw Error('Elige una foto JPG, PNG o WebP de hasta 4 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>null);
  if(!bitmap)throw Error('No pudimos leer la imagen.');
  const ratio=wide?2:1,size=Math.min(bitmap.width/ratio,bitmap.height),canvas=document.createElement('canvas');
  canvas.height=wide?240:180;canvas.width=canvas.height*ratio;
  canvas.getContext('2d').drawImage(bitmap,(bitmap.width-size*ratio)/2,(bitmap.height-size)/2,size*ratio,size,0,0,canvas.width,canvas.height);
  bitmap.close();return canvas.toDataURL('image/jpeg',wide?.66:.84);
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
   if(!community.profile&&!params.has('opinion')&&!params.has('beta')&&!params.has('empresas')&&!params.has('cuenta')&&!params.has('membership'))welcome();
   [accountInfo,promotions]=await Promise.all([api().catch(()=>null),api(null,'feed').catch(()=>{feedError=true;return []})]);
  }catch(e){fetchError=e.message}
  const block=document.getElementById('sgProfile');
  if(block&&!block.querySelector('details[open]'))block.innerHTML=profileHTML();
  document.getElementById('sgNews')?.remove();showNews();
 }
 function startCommunity(){
  if(!communityEnabled||!betaSandbox)return;
  const params=new URLSearchParams(location.search);
  if(['cuenta','beta','opinion'].some(k=>params.has(k)))go('account');
  document.addEventListener('change',e=>{
   if(e.target.id!=='sgPromoAlerts')return;
   if(!save('promo-notices7',e.target.checked)){
    e.target.checked=!e.target.checked;toast('No pudimos guardar la preferencia.');return;
   }
   document.getElementById('sgNews')?.remove();showNews();
  });
  new MutationObserver(showNews).observe(document.getElementById('view'),{childList:true});
  loadCommunity().then(initHub);
  document.addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-reload-profile'))return loadCommunity();
   if(b.hasAttribute('data-news-all')||b.dataset.alertAction==='readall')return markNews();
   if(!b.dataset.news)return;
   const item=notices().find(x=>x.key===b.dataset.news);if(!item)return;
   markNews(item.key);
   if(item.mine){location.assign('/?empresas');return}
   if(item.plan){if(item.key.split(':')[1]!=='personal'){location.assign('/?empresas&plan');return}go('account');document.getElementById('sgPlans').open=true;return}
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
     out.textContent='Enviando…';
     await api({action:'support',category:f.get('category'),message:f.get('message')});
     form.reset();form.elements.category.onchange();form.elements.message.oninput();
     form.nextElementSibling.open=false;
     out.textContent='Gracias, recibimos tu opinión. Puedes consultar su estado abajo.';return;
    }
    const photo=f.has('remove')?'':await photoData(f.get('photo'));
    const name=f.get('alias').trim(),audience=f.get('audience');
    await api({action:'profile',name,audience});
    community.profile={name,audience};api({action:'visit'}).catch(()=>{});
    if(mode==='join'){
     form.closest('dialog').close();
     if(audience==='business'){location.assign('/?empresas');return}
     go('home');return;
    }
    const saved=photo===null||save('profile-photo7',photo);
    const block=document.getElementById('sgProfile');
    if(block){block.innerHTML=profileHTML();block.querySelector('[data-profile-status]').textContent=saved?'Perfil actualizado.':'Se guardó el perfil. Revisa el almacenamiento local de la foto.'}
   }catch(err){out.textContent=err.message}
   finally{form.inert=false}
  });
 }
 if(communityEnabled)styles.textContent+=communityStyles;
 const plans={personal:['Personas Plus',2990],business:['Negocios Plus',9990,3],premium:['Negocios Premium',19990,10]};
 const empty={enabled:false,subs:[],queue:[],mine:[]};
 const labels={pending:'En revisión',published:'Publicado',withdrawn:'Retirado',rejected:'Rechazado'};
 const panel=()=>profileBlock()+'<details class="panel sg" id="sgPlans"><summary>'+(communityEnabled?'Planes personales':'Planes y suscripciones')+'</summary><div></div><p role="status"></p></details>';
 const directory=()=>communityEnabled?`<section id="sgDirectory" class="sgCommunity"><div><h2>Negocios verificados</h2><small>Sigue comercios y consulta sus sucursales.</small></div>${hubButton('shops','Ver negocios')}</section>`:'';
 const feed=()=>betaSandbox?directory()+'<details class="panel sg" id="sgFeed"><summary>Descuentos directos de negocios</summary><div></div><p role="status"></p></details>':'';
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
  return `<div class="sgStats">${cards}</div><p>${data.followers||0} seguidores · ${total("views")?Math.round(100*total("redemptions")/total("views"))+"% de aperturas con canje":"Sin aperturas todavía"}</p><p class="sgNote">Hasta 50 promociones del plan actual. Una apertura por perfil y cupón. Solo se cuentan los canjes validados.</p>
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
  const tabs={offers:'Promociones',stats:'Estadísticas',plan:'Suscripción',...(communityEnabled?{shop:'Mi ficha'}:{})};
  const tab=root.section||'offers';
  const trial=data.trial&&!sub?btn('trial','Activar Premium gratis por 30 días','',true):'';
  const collect=`<details class="sgCollect"><summary>Validar canje</summary>
   <form data-redeem><label>Código del cliente<input required name="code" autocomplete="off" maxlength="10" pattern="[a-fA-F0-9]{10}" placeholder="10 caracteres"></label>
   <button class="btn sgGold">Confirmar canje</button></form></details>`;
  root.querySelector('div').innerHTML=`<div class="sgCompanyHead"><div><b>SaleGo <em>Empresas</em></b><small>${sub?plans[sub.plan][0]+(sub.active?(sub.state==='trial'?' · Gratis hasta ':' · Hasta ')+localDate(sub.until_ms):sub.state==='trial'?' · Finalizado':' · Pendiente'):'Sin plan activo'}</small></div><a href="/">Volver a SaleGo</a></div>
   ${data.trial&&tab==='plan'&&!sub?'<p>La prueba gratuita dura 30 días y termina sin renovación.</p>'+trial:''}
   <div class="sgMenu">${Object.entries(tabs).map(([k,v])=>btn('section',v,k,k===tab)).join('')}</div>
   <section class="panel"><h2>${tabs[tab]}</h2>
   ${tab==='shop'?shopForm(data):tab==='stats'?statsPanel(data):tab==='plan'?testPlan(data,true)+prices(data,true):
    (sub?.active?collect:'<p>Prepara tu primer descuento. En Suscripción puedes revisar tus opciones para publicar.</p>')+editor(data)}</section>`;
 }
 function customer(p){
  return `<details class="sgTicket" data-offer="${E(p.id)}"><summary><strong>${p.discount}%</strong><span>${E(p.merchant)}${p.verified?'<small class="sgSeal">✓ Empresa verificada</small>':''}<small>${E(p.place)}</small></span></summary>
   ${p.shopId?hubButton("shop","Ver negocio",p.shopId):""}<p>${E(p.terms)}</p><small>Del ${E(p.starts)} al ${E(p.ends)}</small>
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
    if(communityEnabled)out.prepend(qr(result.code));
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
  if(communityEnabled&&new URLSearchParams(location.search).has('plan'))root.section='plan';
  if(returnPlan){root.returnPlan=returnPlan;root.section='plan';history.replaceState(null,'','/?empresas')}
  run(root);
 }
 function draw(root){
  if(root.id==='sgCompany')return company(root);
  const data=root.info,biz=!communityEnabled&&!!root.biz;
  root.querySelector('div').innerHTML=`${communityEnabled?'':`<div class="sgTabs">${btn('person','Personas','',!biz)}${btn('biz','Pymes y empresas','',biz)}</div>`}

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
   if(communityEnabled&&root.id==='sgPlans'&&!body)api({action:'plans'}).catch(()=>{});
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
   if(key==='plan'&&communityEnabled)api({action:'plans'}).catch(()=>{});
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
  if(f.id==='sgStore')return;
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
 return {panel,feed,unified:communityEnabled,
  discoverButton:()=>hubButton('discover','Para ti'),
  promoPreference:()=>`<label><input type="checkbox" id="sgPromoAlerts" ${load('promo-notices7',true)?'checked':''}> Promociones de empresas</label>`};
})();
