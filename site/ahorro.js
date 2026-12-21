/* Local, account-scoped transactions. Simulations never write on their own. */
const Ahorro = (() => {
'use strict';
const key='ahorro-v1';
const categories=['Súper','Gastronomía','Farmacias','Combustible','Transporte','Delivery','Salud','Panoramas','Hogar','Compras','Viajes','Otros'];
const reasons=['Vigencia','Tope','Condiciones'];
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9;
const bucket=c=>categories.includes(c)?c:
  ['Alimentos','Supermercados'].includes(c)?'Súper':
  ['Restaurantes','Cafetería'].includes(c)?'Gastronomía':
  c==='Entretenimiento'?'Panoramas':'Otros';
const monthOf=d=>d.slice(0,7);
let selected='';
const month=()=>selected||monthOf(today());
const empty=()=>({version:1,incomes:[],entries:[],budgets:[],plans:[],reports:[]});
function read(){
 let db;
 try{
  const json=localStorage.getItem(accountKey60(key));
  db=json===null?empty():JSON.parse(json);
 }catch{return null}
 if(!db)return null;
 if(!Object.hasOwn(db,'incomes'))db.incomes=[];
 if(!Array.isArray(db.incomes)||db.version!==1||!['entries','budgets','plans','reports'].every(k=>Array.isArray(db[k])))return null;
 return db;
}
const live=rows=>rows.filter(x=>x&&typeof x.id==='string'&&!x.deletedAt);
function write(table,fields,id,remove=false){
 const db=read();
 if(!db)return false;
 const now=new Date().toISOString();
 const old=live(db[table]).find(x=>x.id===id);
 if(id&&!old)return false;
 const row={id:id||crypto.randomUUID(),createdAt:old?.createdAt||now,updatedAt:now,
   ...(remove?{deletedAt:now}:fields)};
 if(old)db[table][db[table].indexOf(old)]=row;
 else db[table].push(row);
 return save(key,db);
}
function summarize(db,legacy,period){
 const groups=new Map();
 const group=category=>{
  if(!groups.has(category))groups.set(category,{category,paid:0,saved:0,rows:[],limit:null});
  return groups.get(category);
 };
 let paid=0,saved=0,estimate=0,paired=0,count=0,missing=0;
 for(const b of live(db.budgets)){
  if(b.month===period&&categories.includes(b.category)&&money(b.limit)&&b.limit)group(b.category).limit=b.limit;
 }
 const previous=legacy.filter(Boolean).map(x=>({...x,paid:null,estimate:null,category:'Sin categoría',legacy:true}));
 for(const x of [...live(db.entries),...previous]){
  if(typeof x.date!=='string'||monthOf(x.date)!==period||!money(x.amount)||(!x.legacy&&!money(x.paid)))continue;
  const g=group(x.legacy?x.category:bucket(x.category));
  g.rows.push(x);
  saved+=x.amount;
  g.saved+=x.amount;
  if(x.paid===null)missing++;
  else {paid+=x.paid;g.paid+=x.paid}
  if(money(x.estimate)){estimate+=x.estimate;paired+=x.amount;count++}
 }
 for(const g of groups.values())g.rows.sort((a,b)=>b.date.localeCompare(a.date));
 return {paid,saved,estimate,paired,count,missing,groups:[...groups.values()]};
}
const totals=period=>summarize(read()||empty(),ledger,period);
const btn=(action,label,id='',style='')=>`<button type="button" class="btn ${style}" data-ah="${action}" data-ref="${E(id)}">${E(label)}</button>`;
const options=(list,value)=>list.map(c=>`<option ${c===value?'selected':''}>${E(c)}</option>`).join('');
const numeric=(id,label,value='',min=0)=>`<label>${label} ($ CLP)<input id="${id}" type="number" inputmode="numeric" class="field" min="${min}" step="1" max="1000000000" required value="${money(value)?value:''}"></label>`;
function groupView(g){
 const {category,rows,limit,paid,saved}=g;
 return `<div class="ahGroup">
 <div class="ahRow"><strong>${E(category)}</strong>${category==='Sin categoría'?'':btn('budget',limit?'Editar límite':'Definir límite',category)}</div>
 <div class="small">${category==='Sin categoría'?'Gasto desconocido':clp(paid)+' pagados'+(limit?' de '+clp(limit):'')} · ${clp(saved)} ahorrados</div>
 ${limit?`<progress aria-label="Gasto en ${E(category)}" max="${limit}" value="${Math.min(paid,limit)}"></progress>
 <b class="small">${paid>limit?'Exceso de '+clp(paid-limit):'Disponible '+clp(limit-paid)}</b>`:''}
 ${rows.length?`<details><summary>Historial (${rows.length})</summary>${rows.map(x=>`<div class="ahRow ahItem">
 <div><b>${E(x.name)}</b><div class="muted small">${E(x.date)}${x.paid===null?'':' · Pagaste '+clp(x.paid)}</div>
 <div class="small">Ahorro ${clp(x.amount)}${money(x.estimate)?' · Simulado '+clp(x.estimate):''}</div></div>
 ${x.legacy?`<button class="btn" data-remove="${E(x.id)}">Eliminar</button>`:btn('remove','Eliminar',x.id)}</div>`).join('')}</details>`:''}
 </div>`;
}
function panel(){
 const period=month(),t=totals(period),reports=live(read()?.reports||[]);
 return `<section id="ahPanel" class="panel ah">
 <div class="overline">Mi ahorro · Registro real</div>
 ${read()?'':'<p role="alert">No se pudieron leer los datos locales. Los totales pueden estar incompletos.</p>'}
 <div class="ahRow">${btn('prev','Anterior')}<strong aria-live="polite">${fmt(period+'-01',{month:'long',year:'numeric'})}</strong>${period<monthOf(today())?btn('next','Siguiente'):''}</div>
 <div class="ahFigures"><div>Ahorraste<strong>${clp(t.saved)}</strong></div><div>Pagaste<strong>${clp(t.paid)}</strong></div></div>
 ${t.missing?'<small>El gasto excluye registros antiguos sin monto pagado.</small>':''}
 <div class="ahCompare"><b>Real vs. simulador</b>
 <p class="small">${t.count?`En ${t.count} ${t.count===1?"compra":"compras"} con simulación ahorraste ${clp(t.paired)} de ${clp(t.estimate)} estimados. ${t.paired===t.estimate?'Coincide con la estimación.':clp(Math.abs(t.paired-t.estimate))+(t.paired>t.estimate?' más.':' menos.')}`:'Simula una compra y toca «Marcar como usado» para comparar el ahorro real.'}</p></div>
 <div class="ahRow"><h3>Presupuesto por rubro</h3>${btn('budget','Definir límite')}</div>
 <p class="small muted">El límite mensual se aplica a lo que pagaste. El ahorro ya está descontado.</p>
 ${t.groups.map(groupView).join('')||'<p>Aún no hay compras ni límites este mes.</p>'}
 <div class="ahRow">${btn('manual','Registrar compra','','primary')}${btn('sim','Ir al simulador')}</div>
 ${reports.length?`<details><summary>Reportes locales (${reports.length})</summary>${reports.map(r=>`<div class="ahRow"><span>${E(r.name)} · ${E(r.reason)}</span>${btn('reportText','Compartir',r.id)}${btn('deleteReport','Eliminar',r.id)}</div>`).join('')}</details>`:''}
 <small class="muted">Compras, límites, planes y reportes se guardan solo en este navegador.</small></section>`;
}
function entryForm(o,sim,inline=false){
 const prefix=inline?'ledger':'ah';
 const day=state.page!=='savings'||month()===monthOf(today())||o||sim?today():last(month()+'-01');
 return `<form class="formgrid ah" data-ah-form="entry" id="${prefix}Form" data-ref="${E(o?.id)}" data-estimate="${sim?sim.estimate:''}">
 ${sim?`<p>Estimación de ahorro · ${clp(sim.estimate)}. Confirma los montos reales antes de guardar.</p>`:''}
 <label>Comercio o descripción<input class="field" id="${prefix}Name" maxlength="100" required value="${E(o?.name?.slice(0,100))}"></label>
 <label>Rubro<select class="field" id="${prefix}Category">${options(categories,bucket(o?.category||sim?.category))}</select></label>
 ${numeric(prefix+'Paid','Total pagado',sim?.paid)}
 ${numeric(prefix+'Amount','Ahorro real',sim?.estimate)}
 <label>Fecha de compra<span class="date696"><input class="field" type="date" id="${prefix}Date" max="${today()}" value="${day}" required></span></label>
 <small>Registra solo descuentos recibidos. Si hay devolución, espera el abono. Este registro no consume cupones ni modifica tarjetas.</small>
 <button class="btn primary">Guardar compra</button><span role="alert"></span></form>`;
}
function dialog(title,html){
 const d=$('detail');
 d.innerHTML=`<button class="iconbtn close" data-action="close" aria-label="Cerrar">${I('x')}</button><h2 id="offerTitle" tabindex="-1">${E(title)}</h2><div class="ah">${html}</div>`;
 if(!d.open)d.showModal();
 $('offerTitle').focus({preventScroll:true});
 d.scrollTop=0;
}
function budget(category){
 const value=c=>totals(month()).groups.find(g=>g.category===c)?.limit;
 dialog('Presupuesto de '+fmt(month()+'-01',{month:'long',year:'numeric'}),`<form data-ah-form="budget" class="formgrid">
 <label>Rubro<select class="field" id="ahBucket">${options(categories,category)}</select></label>
 ${numeric('ahLimit','Límite mensual',value(category||categories[0]),1)}
 <button class="btn primary">Guardar límite</button>${btn('clear','Quitar límite')}<span role="alert"></span></form>`);
 $('ahBucket').onchange=e=>$('ahLimit').value=value(e.target.value)??'';
}
function active(o,day){
 return day>=today()&&eligible(o)&&!disputed693(o)&&!o.day_unknown59&&applies(o,day)
  &&validDate(o.checked)&&o.checked<=today()&&o.checked>=add(today(),-7)
  &&!lifecycle696.couponState(o,day,load('coupon-uses696',{}))?.exhausted;
}
const available=p=>offers.filter(o=>p.offerIds.includes(o.id)&&active(o,p.date));
const find=(table,id)=>live(read()?.[table]||[]).find(x=>x.id===id);
function plans(){
 return `<section class="panel ah"><div class="ahRow"><h2>Mis planes</h2>${btn('plan','Crear plan','','primary')}</div>
 <p class="small muted">Agrupa favoritos por ocasión o agrega beneficios desde su ficha. Revisa las condiciones antes de pagar.</p>
 <div class="ahRow">${btn('occasion','Reposición mensual') }${btn('occasion','Salida rápida')}</div>
 ${live(read()?.plans||[]).map(p=>{
  const rows=available(p);
  return `<details class="ahGroup"><summary>${E(p.name)} · ${E(p.date)} · ${rows.length} de ${p.offerIds.length} disponibles</summary>
  ${rows.map(o=>`<button class="btn" data-detail="${E(o.id)}">${E(o.name)} · ${E(o.discount)} · ${E(o.bank)}</button>`).join('')}
  ${rows.length<p.offerIds.length?'<p class="small">Se omiten beneficios fuera de fecha, sin revisión reciente o incompatibles con los filtros actuales.</p>':''}
  <div class="ahRow">${btn('edit','Editar',p.id)}${rows.length?btn('sharePlan','Compartir',p.id):''}${btn('deletePlan','Eliminar',p.id)}</div></details>`;
 }).join('')}</section>`;
}
function planEditor(p,offer,occasion=''){
 const day=p?.date>=today()?p.date:offer?next(offer,today(),offer.end)||today():today();
 dialog('Organizar plan',`<form class="formgrid" data-ah-form="plan" data-ref="${E(p?.id)}">
 <label>Nombre<input class="field" id="planName" required maxlength="60" placeholder="Compra del mes" value="${E(p?.name||occasion)}"></label>
 <label>Fecha<span class="date696"><input class="field" id="planDate" type="date" min="${today()}" value="${E(day)}" required></span></label>
 <small>Solo se guardan los beneficios seleccionados disponibles ese día. Confirma tarjeta y condiciones en la fuente.</small>
 <div id="planChoices"></div><button class="btn primary">Guardar plan</button><span role="alert"></span></form>`);
 const ids=new Set(p?.offerIds||[]);
 if(offer)ids.add(offer.id);
 function list(){
  const rows=offers.filter(o=>(fav.has(o.id)||ids.has(o.id))&&active(o,$('planDate').value));
  const preset=occasion==='Reposición mensual'?['Súper','Farmacias','Hogar']:occasion?['Gastronomía','Panoramas','Delivery']:[];
  $('planChoices').innerHTML=rows.map(o=>`<label class="ahChoice"><input type="checkbox" name="choice" value="${E(o.id)}" ${ids.has(o.id)||preset.includes(bucket(o.category))?'checked':''}>${E(o.name)} · ${E(o.discount)} · ${E(o.bank)}</label>`).join('')||'<p>No hay favoritos disponibles ese día. Cambia la fecha o agrega un beneficio desde su ficha.</p>';
  if(offer&&!rows.includes(offer))$('planChoices').insertAdjacentHTML('afterbegin','<p>El beneficio elegido no está disponible en esta fecha.</p>');
 }
 $('planDate').onchange=()=>{
  for(const box of document.querySelectorAll('#planChoices input'))box.checked?ids.add(box.value):ids.delete(box.value);
  occasion='';list();
 };
 list();
}
function share(title,text){
 dialog(title,`<label>Resumen para compartir<textarea class="field" rows="8" readonly id="ahText">${E(text)}</textarea></label>
 <div class="ahRow">${navigator.share?btn('native','Compartir'):''}${btn('copy','Copiar texto')}</div><p id="ahStatus" role="status"></p>`);
}
function report(o){
 dialog('Reportar cambio',`<form data-ah-form="report" data-ref="${E(o.id)}" class="formgrid"><strong>${E(o.name)} · ${E(o.bank)}</strong>
 <label>¿Qué cambió?<select id="ahReason" class="field">${options(reasons)}</select></label>
 <label>Comentario opcional<textarea class="field" id="ahNote" maxlength="400" placeholder="Evita incluir datos personales"></textarea></label>
 <small>Se guardará en Mi ahorro. Para enviarlo, comparte el resumen con el equipo de SaleGo.</small>
 <button class="btn primary">Guardar y preparar reporte</button><span role="alert"></span></form>`);
}
function showReport(r){
 share('Reporte local de SaleGo',[r.name+' · '+r.bank,r.reason,r.note,'Bases revisadas el '+(r.checked||'día no informado'),r.url].filter(Boolean).join('\n'));
}
function actions(o){
 return `<div class="ah"><div class="ahRow">${btn('simulate','Simular',o.id,'primary')}${btn('use','Marcar como usado',o.id)}${btn('add','Agregar a plan',o.id)}</div>
 <div class="ahRow small"><span>Última revisión de bases · ${validDate(o.checked)?E(o.checked):'Sin fecha'}</span>${btn('report','Reportar cambio',o.id)}</div></div>`;
}
function result(el,r,o,category='',suffix=''){
 if(!r||r.reason||!money(r.final)||!money(r.totalSaving??r.saving))return;
 const b=document.createElement('button');
 b.type='button';b.className='btn';b.textContent='Marcar como usado'+suffix;
 b.onclick=()=>dialog('Marcar como usado',entryForm(o,{paid:r.final,estimate:r.totalSaving??r.saving,category}));
 el.append(document.createElement('br'),b);
}
function focusSim(){
 $('smartDiscount69Form').scrollIntoView({block:'start'});
}
function simulate(o){
 $('detail').close();
 if(o.reviewed69){
  openSimulation69(o,state.page==='calendar'?state.selected:today());
  if($('smartDiscount69Form')?.dataset.linked)focusSim();
  return;
 }
 if(/^\$[\d.]+$/.test(o.discount)&&!o.manual696&&!o.reviewed59&&!o.reviewed_58){
  selectCalc(o.id);go('savings');$('simpleTool').open=true;$('calcOffer').scrollIntoView();return;
 }
 go('savings');
 $('smartDiscount69Form').dataset.linked=o.id;
 $('sd69rate').value=percent(o)??'';
 if(money(o.minimum_clp))$('sd69minimum').value=o.minimum_clp+(o.minimum_operator==='gt'?1:0);
 if(money(o.cap_clp)&&o.cap_clp>0){
  $('sd69scope').value=o.cap_scope||'';
  $('sd69period').value=o.cap_period||'';
  if(o.cap_period==='purchase')$('sd69cap').value=o.cap_clp;
  else $('sd69cap').placeholder='Máximo '+clp(o.cap_clp)+' · indica saldo';
 }
 $('sd69result').textContent=o.name+' · '+o.discount+' · '+(lifecycle696.capLabel(o)||'Confirma el tope')+'. '+o.terms;
 focusSim();
}
function refresh(message){
 $('detail').close();render();toast(message);
}
// The amount paid is already net of discounts. Never add savings to cash flow.
function financialMonth(db,legacy,period){
 const purchases=summarize(db,legacy,period);
 const incomes=live(db.incomes||[]).filter(x=>typeof x.date==='string'&&monthOf(x.date)===period&&money(x.amount)&&x.amount>0)
  .sort((a,b)=>b.date.localeCompare(a.date));
 const income=incomes.reduce((sum,x)=>sum+x.amount,0);
 return {...purchases,period,incomes,income,balance:income-purchases.paid};
}
function shiftMonth(period,delta){
 const d=date(period+'-01');
 d.setUTCMonth(d.getUTCMonth()+delta);
 return monthOf(iso(d));
}
const monthName=m=>fmt(m+'-01',{month:'long',year:'numeric'});
const series=[['income','Ingresos'],['paid','Gastos'],['saved','Ahorros']];
function trend(months){
 const max=Math.max(1,...months.flatMap(m=>series.map(([k])=>m[k])));
 return `<h3>Últimos 6 meses</h3>
 <div class="finLegend">${series.map(([k,label])=>`<span><i class="fin-${k}"></i>${label}</span>`).join('')}</div>
 <div class="finPlot">${months.map(m=>{
  const label=series.map(([k,l])=>l+' '+clp(m[k])).join(', ');
  return `<button type="button" data-ah="finMonth" data-ref="${m.period}" aria-label="${monthName(m.period)}. ${label}" title="${label}">
   <span class="finBars">${series.map(([k])=>`<i class="fin-${k}" style="height:${100*m[k]/max}%;min-height:${m[k]?2:0}px"></i>`).join('')}</span>
   ${fmt(m.period+'-01',{month:'short'}).slice(0,3)}</button>`;
 }).join('')}</div>
 <small class="muted">${max===1&&!months.some(m=>m.paid||m.saved||m.income)?'Aún no hay movimientos registrados.':'Toca un mes para ver sus montos.'}</small>`;
}
function breakdown(t){
 const rows=t.groups.filter(g=>g.saved||g.paid).sort((a,b)=>b.paid-a.paid||b.saved-a.saved);
 if(!rows.length)return '<p class="muted">Sin compras registradas este mes.</p>';
 const max=Math.max(...rows.flatMap(g=>[g.paid,g.saved]));
 return rows.map(g=>`<div class="finGroup"><strong>${E(g.category)}</strong>
 ${series.slice(1).map(([k,label])=>k==='paid'&&g.category==='Sin categoría'?'<small>Gasto sin informar</small>':`<div class="finLine"><span>${label}</span><span class="finTrack"><i class="fin-${k}" style="width:${100*g[k]/max}%"></i></span><b>${clp(g[k])}</b></div>`).join('')}</div>`).join('');
}
function financeContent(period){
 const db=read();
 if(!db)return '<p role="alert">No se pudieron leer los datos de este navegador.</p>';
 const months=Array.from({length:6},(_,i)=>financialMonth(db,ledger,shiftMonth(period,i-5)));
 const t=months[5];
 return `<div class="ah finBody" data-period-fin="${period}">
 <div class="finMonth"><button class="btn" data-ah="finMonth" data-ref="${shiftMonth(period,-1)}" aria-label="Mes anterior">‹</button>
 <strong aria-live="polite">${monthName(period)}</strong>
 <button class="btn" data-ah="finMonth" data-ref="${shiftMonth(period,1)}" aria-label="Mes siguiente" ${period>=monthOf(today())?'disabled':''}>›</button></div>
 <div class="finHero">Saldo del mes<strong>${clp(t.balance)}</strong>
 <small>Ingresos menos gastos registrados</small></div>
 <div class="finTotals">${series.map(([k,label])=>`<div><span><i class="fin-${k}"></i>${label}</span><b>${clp(t[k])}</b></div>`).join('')}</div>
 <small class="muted">Ahorros por descuentos ya incluidos en el pago. ${t.missing?'Los registros antiguos sin monto pagado solo suman al ahorro.':''}</small>
 <div class="finActions">${btn('income','+ Ingreso','','primary')}${btn('expense','+ Gasto')}</div>
 ${btn('statement','Importar cartola')}
 ${statementBatches(t)}${opportunities(t)}
 ${trend(months)}
 <h3>Gastos y ahorros por rubro</h3>${breakdown(t)}
 <details><summary>Ingresos registrados (${t.incomes.length})</summary>
 ${t.incomes.map(x=>`<div class="ahRow ahItem"><div><b>${E(x.name)}</b><br>${E(x.date)} · ${clp(x.amount)}</div>${btn('removeIncome','Eliminar',x.id)}</div>`).join('')||'Agrega un ingreso para empezar.'}</details>
 <button class="btn" data-ah="purchases">Ver compras en Mi ahorro</button>
 <small class="muted">Datos locales de este perfil. Agrega solo gastos que aún no registraste en Mi ahorro.</small></div>`;
}
function account(){
 return `<details id="finSummary" class="panel"><summary><strong>Resumen financiero</strong><span class="small muted">Ingresos, gastos y ahorros</span></summary><div id="finData"></div></details>`;
}
function showMonth(period,focus=false){
 const container=$('finData');
 if(!container)return;
 container.innerHTML=financeContent(period);
 if(focus){
  const head=$('finSummary').querySelector('summary');
  head.focus({preventScroll:true});head.scrollIntoView({block:'start'});
 }
}
function statementStart(){
 dialog('Importar cartola',`<form id="statementUpload" class="formgrid">
 <p>Elige la cartola de una cuenta en pesos chilenos. Revisarás los movimientos antes de guardarlos.</p>
 <label>Archivo de hasta 5 MB<input id="statementFile" class="field" type="file" required accept=".csv,.txt,.tsv,.xlsx,.pdf"></label>
 <small>CSV, Excel XLSX (primera hoja) o PDF con texto y columnas. Usa fechas con año, descripción y monto con signo, o cargos y abonos separados. Máximo 500 movimientos.</small>
 <button type="button" class="btn" id="statementSample">Descargar ejemplo CSV</button>
 <div id="statementPassBox" hidden><label>Clave del PDF<input id="statementPass" autocomplete="off" type="password" class="field"></label><small>Solo para abrir el documento en tu dispositivo. Nunca ingreses la clave de tu banca en línea.</small></div>
 <label class="ahChoice"><input type="checkbox" required>Confirmo que los montos son en CLP.</label>
 <button class="btn primary">Revisar movimientos</button><span role="status" id="statementStatus"></span>
 <small class="muted">SaleGo no envía el archivo ni guarda su clave. Solo se conservan los movimientos que confirmes en este navegador. No hay conexión automática al banco.</small></form>`);
 const form=$('statementUpload'),d=$('detail'),status=$('statementStatus'),button=form.querySelector('button.primary');
 const owner=accountKey60(key);
 $('statementSample').onclick=()=>{
  const sample=['Fecha;Descripción;Cargos;Abonos',today()+';Sueldo de ejemplo;;500000',today()+';Supermercado de ejemplo;25000;',today()+';Transferencia propia;10000;'];
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+sample.join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='SaleGo-ejemplo-cartola.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 d.addEventListener('close',()=>{if(form.isConnected)form.remove()},{once:true});
 $('statementFile').onchange=()=>{$('statementPassBox').hidden=true;$('statementPass').value='';status.textContent=''};
 form.onsubmit=async e=>{
  e.preventDefault();
  const file=$('statementFile').files[0],pass=$('statementPass').value;
  $('statementPass').value='';button.disabled=true;$('statementFile').disabled=true;
  status.textContent='Leyendo en este dispositivo…';
  try{
   const result=await Cartola.extract(file,pass,today());
   if(form.isConnected&&d.open&&accountKey60(key)===owner)statementReview(result,owner);
  }catch(err){
   if(!form.isConnected||!d.open)return;
   if(err.name==='PasswordException'){
    $('statementPassBox').hidden=false;status.textContent='El PDF requiere su clave de apertura. Compruébala e intenta de nuevo.';
   }else status.textContent=/^(El |La |Los totales |Se necesitan |No |Máximo|Demasiad|PDF |Archivo |Convierte |Elige |Se necesita |Libro )/.test(err.message)?err.message:'No se pudo leer la cartola. Prueba con un CSV de movimientos.';
  }finally{button.disabled=false;const input=form.querySelector('input[type=file]');if(input)input.disabled=false}
 };
}
function statementReview({items,skipped,pdf,mercadoPago},owner){
 const db=read();
 if(!db)return toast('No se pudo leer el historial.');
 const rows=Cartola.review(items,db,pdf&&!mercadoPago?.verified);
 dialog('Revisar cartola',`<div id="statementReview">
 ${mercadoPago?`<strong>Mercado Pago · ${rows.length} movimientos</strong>
 <p>${mercadoPago.verified?'Totales verificados con la cartola':'Sin resumen verificable'}<br>Abonos ${clp(mercadoPago.credit)} · Cargos ${clp(mercadoPago.debit)}</p>
 <small>Los totales de abajo incluyen solo tu selección. Revisa las devoluciones, recargas y transferencias antes de sumarlas.</small>`:`<p>${rows.length} movimientos · ${skipped} filas omitidas (incluye totales o datos incompletos).</p>`}
 <p class="small">Comprueba fechas, montos y categorías. Desmarca las transferencias entre tus cuentas. Por precaución se excluyen coincidencias de fecha, monto y tipo, posibles transferencias y lecturas dudosas.${pdf&&!mercadoPago?.verified?' En PDF selecciona cada movimiento revisado.':''}</p>
 <div class="ahRow">${btn('none','Desmarcar todos')}${btn('safe','Solo sugeridos')}${mercadoPago?.verified?btn('allMP','Incluir todos salvo duplicados'):''}</div>
 <div id="statementRows">${rows.map((x,i)=>`<div class="stmtRow">
 <label class="ahChoice"><input type="checkbox" ${x.include?'checked':''}><span>${E(x.name)}<br><small>${E(x.date)} · <b>${clp(x.amount)}</b></small></span></label>
 ${x.reason?`<small class="stmtWarn">${x.reason}</small>`:''}
 <div class="finActions"><select class="field" aria-label="Tipo del movimiento ${i+1}"><option value="expense">Gasto</option><option value="income" ${x.kind==='income'?'selected':''}>Ingreso</option><option value="transfer">Traspaso propio</option></select>
 <select class="field" aria-label="Rubro del movimiento ${i+1}" ${x.kind==='expense'?'':'disabled'}>${options(categories,x.category)}</select></div></div>`).join('')}</div>
 <div class="stmtFooter"><div id="statementTotals" aria-live="polite"></div>
 <button id="statementCommit" class="btn primary">Confirmar importación</button><div role="alert"></div></div></div>`);
 const host=$('statementReview'),saveButton=$('statementCommit');
 $('detail').addEventListener('close',()=>host.remove(),{once:true});
 const controls=[...host.querySelectorAll('.stmtRow')].map((node,i)=>{
  const check=node.querySelector('input'),[kind,category]=node.querySelectorAll('select');
  kind.onchange=()=>{
   check.disabled=kind.value==='transfer';
   if(check.disabled)check.checked=false;
   category.disabled=kind.value!=='expense';
  };
  return {check,kind,category,item:rows[i]};
 });
 function chosen(){
  return controls.filter(c=>c.check.checked&&!c.check.disabled).map(c=>({...c.item,kind:c.kind.value,category:c.category.value}));
 }
 function update(){
  const list=chosen();
  const sum=k=>list.reduce((v,x)=>v+(x.kind===k?x.amount:0),0);
  $('statementTotals').textContent=list.length+' seleccionados · Ingresos '+clp(sum('income'))+' · Gastos '+clp(sum('expense'));
  saveButton.disabled=!list.length;
 }
 host.onchange=update;
 const all=host.querySelector('[data-ah="allMP"]');
 if(all)all.onclick=()=>{
  for(const c of controls)c.check.checked=!c.item.duplicate&&!c.check.disabled;
  update();
 };
 for(const action of ['none','safe'])host.querySelector('[data-ah="'+action+'"]').onclick=()=>{
  for(const c of controls)c.check.checked=action==='safe'&&c.item.include&&!c.check.disabled&&c.kind.value===c.item.kind;
  update();
 };
 update();
 saveButton.onclick=()=>{
  const current=read(),list=chosen();
  const fail=msg=>host.querySelector('[role=alert]').textContent=msg;
  if(!current||accountKey60(key)!==owner||!list.length)return fail('Vuelve a abrir la cartola en este perfil.');
  const repeated=Cartola.review(list,current).filter(x=>x.duplicate).length;
  if(repeated&&!confirm('Hay '+repeated+' posibles duplicados seleccionados. ¿Importarlos de todas formas?'))return;
  const stamped=Cartola.append(current,list,crypto.randomUUID(),new Date().toISOString(),()=>crypto.randomUUID());
  if(!save(key,stamped))return fail('No hay espacio para la importación. No se guardó ningún movimiento.');
  saveButton.disabled=true;
  finishMovement(monthOf(list.map(x=>x.date).sort().at(-1)),list.length+' movimientos importados.');
 };
}
function statementBatches(t){
 const batches=new Map();
 for(const x of [...t.incomes,...t.groups.flatMap(g=>g.rows)])if(x.batchId)batches.set(x.batchId,x.createdAt);
 if(!batches.size)return '';
 return `<details><summary>Cartolas importadas (${batches.size})</summary>${[...batches].map(([id,at])=>`<div class="ahRow ahItem">Importada el ${E(new Date(at).toLocaleString('es-CL',{timeZone:'America/Santiago'}))}${btn('undoStatement','Deshacer importación',id)}</div>`).join('')}</details>`;
}
function opportunities(t){
 const expenses=t.groups.flatMap(g=>g.rows).filter(x=>x.batchId&&x.paid);
 if(!expenses.length)return '';
 const catalog=offers.filter(o=>eligible(o)&&!disputed693(o)&&!o.day_unknown59&&o.checked<=today()&&o.checked>=add(today(),-7))
  .map(o=>({o,key:Cartola.normalize(o.name)})).filter(x=>x.key.length>=4);
 const matches=[];
 for(const x of expenses){
  const name=' '+Cartola.normalize(x.name)+' ';
  const found=catalog.filter(({o,key})=>name.includes(' '+key+' ')&&applies(o,x.date));
  if(!found.length)continue;
  const candidates=found.map(({o})=>{
   const simple=!o.reviewed_58&&!o.manual696&&!o.reviewed69&&!o.reviewed59&&!o.hours?.length&&!o.minimum_clp&&!o.coupon_group&&!o.reviewed_precision&&percent(o)>0&&(!o.cap_period||o.cap_period==='purchase');
   const r=simple?compareEstimate(o,x.paid):null;
   return {o,amount:r?.saving||0};
  }).sort((a,b)=>b.amount-a.amount);
  const {o,amount}=candidates[0];
  matches.push(`<div class="ahItem"><strong>${E(o.name)} · ${E(o.bank)}</strong><p>${E(x.date)} · Pago ${clp(x.paid)}</p>
  <p>${amount?'Estimación orientativa '+clp(amount):'Revisa las condiciones para simular'}</p>
  <button class="btn" data-detail="${E(o.id)}">Ver beneficio</button></div>`);
 }
 return `<details><summary>Lo que pudiste ahorrar (${matches.length})</summary>
 <small>Coincidencias de comercio y fecha del catálogo disponible. Se usa el pago como base y una oferta por compra. No sabemos si ya recibiste el descuento ni si cumplías los requisitos. Estas estimaciones no se suman al ahorro real.</small>
 ${matches.join('')||'<p>Sin coincidencias para este mes.</p>'}</details>`;
}
function movement(income,period){
 const day=period===monthOf(today())?today():last(period+'-01');
 if(income){
  dialog('Agregar ingreso',`<form class="formgrid" data-ah-form="income">
  <label>Descripción<input class="field" id="finName" maxlength="80" required placeholder="Ej. Sueldo"></label>
  ${numeric('finAmount','Ingreso','',1)}
  <label>Fecha<span class="date696"><input class="field" type="date" id="finDate" max="${today()}" value="${day}" required></span></label>
  <button class="btn primary">Guardar ingreso</button><span role="alert"></span></form>`);
 }else{
  dialog('Agregar gasto','<p>También aparecerá en Mi ahorro. Si ya lo registraste allí, no lo agregues de nuevo.</p>'+entryForm());
  $('ahDate').value=day;$('ahAmount').value=0;
 }
}
function finishMovement(period,message){
 $('detail').close();showMonth(period,true);toast(message);
}
function submit(e){
 const f=e.target,kind=f.dataset.ahForm;
 if(!kind)return;
 e.preventDefault();
 const id=f.dataset.ref;
 const fail=(msg='No se pudo guardar en este navegador.')=>f.querySelector('[role=alert]').textContent=msg;
 if(kind==='income'){
  const name=$('finName').value.trim(),date=$('finDate').value,amount=Number($('finAmount').value);
  if(!name||!validDate(date)||date>today()||!money(amount)||!amount)return fail('Revisa la descripción, la fecha y el monto.');
  if(live(read()?.incomes||[]).some(x=>x.date===date&&x.amount===amount&&x.name===name)&&!confirm('Ya hay un ingreso igual ese día. ¿Guardar otro?'))return;
  if(!write('incomes',{name,date,amount}))return fail();
  finishMovement(monthOf(date),'Ingreso guardado.');
 }else if(kind==='entry'){
  const get=s=>$(f.id.replace('Form','')+s).value;
  const name=get('Name').trim(),category=get('Category'),paid=Number(get('Paid')),amount=Number(get('Amount')),date=get('Date');
  const estimate=f.dataset.estimate===''?null:Number(f.dataset.estimate);
  if(!name||!validDate(date)||date>today()||!money(paid)||!money(amount)||!(paid+amount)||!categories.includes(category))return fail('Revisa los montos, el comercio y la fecha.');
  const duplicate=live(read()?.entries||[]).some(x=>x.name===name&&x.paid===paid&&x.amount===amount&&x.date===date);
  if(duplicate&&!confirm('Ya registraste una compra igual ese día. ¿Guardar otra?'))return;
  if(!write('entries',{name,category,paid,amount,date,offerId:id||null,estimate,source:estimate!==null?'simulation':id?'offer':'manual'}))return fail();
  if($('finSummary')?.open)return finishMovement(monthOf(date),'Gasto guardado.');
  f.reset();selected=monthOf(date);refresh('Compra guardada en Mi ahorro.');
  $('ahPanel')?.scrollIntoView();
 }else if(kind==='budget'){
  const category=$('ahBucket').value,limit=Number($('ahLimit').value);
  const old=live(read()?.budgets||[]).find(b=>b.month===month()&&b.category===category);
  if(!money(limit)||!limit||!write('budgets',{month:month(),category,limit},old?.id))return fail();
  refresh('Límite guardado.');
 }else if(kind==='plan'){
  const date=$('planDate').value,name=$('planName').value.trim();
  const offerIds=new FormData(f).getAll('choice');
  if(!name||!validDate(date)||date<today()||!offerIds.length||available({offerIds,date}).length!==offerIds.length)return fail('Indica un nombre y elige beneficios disponibles para esa fecha.');
  if(!write('plans',{name,date,offerIds},id))return fail();
  refresh('Plan guardado en Favoritos.');
 }else if(kind==='report'){
  const o=offers.find(o=>o.id===id);
  if(!o)return fail('Beneficio no disponible.');
  const row={offerId:id,name:o.name,bank:o.bank,checked:o.checked,url:o.url,reason:$('ahReason').value,note:$('ahNote').value.trim()};
  if(!write('reports',row))return fail();
  render();showReport(row);
 }
}
async function click(e){
 const b=e.target.closest('[data-ah]');
 if(!b)return;
 const {ah,ref}=b.dataset;
 const o=offers.find(o=>o.id===ref);
 const p=find('plans',ref);
 const period=document.querySelector('#finData .finBody')?.dataset.periodFin;
 switch(ah){
  case 'statement':statementStart();break;
  case 'undoStatement':{
   const db=read();
   if(db&&confirm('¿Eliminar todos los movimientos de esta importación, incluidos los de otros meses?')){
    const ok=save(key,Cartola.undo(db,ref,new Date().toISOString()));
    finishMovement(period,ok?'Importación deshecha.':'No se pudo deshacer.');
   }
   break;
  }
  case 'finMonth':showMonth(ref,true);break;
  case 'income':case 'expense':movement(ah==='income',period);break;
  case 'purchases':selected=period;go('savings');break;
  case 'removeIncome':
   if(confirm('¿Eliminar este ingreso?'))finishMovement(period,write('incomes',{},ref,true)?'Ingreso eliminado.':'No se pudo eliminar.');
   break;
  case 'prev':case 'next':{
   const firstDay=month()+'-01';
   selected=monthOf(ah==='prev'?add(firstDay,-1):add(last(firstDay),1));
   $('ahPanel').outerHTML=panel();break;
  }
  case 'budget':budget(ref);break;
  case 'clear':{
   const old=live(read()?.budgets||[]).find(b=>b.month===month()&&b.category===$('ahBucket').value);
   if(old&&write('budgets',{},old.id,true))refresh('Límite eliminado.');
   else $('ahLimit').form.querySelector('[role=alert]').textContent='No hay un límite que se pueda quitar.';
   break;
  }
  case 'remove':case 'deletePlan':case 'deleteReport':{
   const table={remove:'entries',deletePlan:'plans',deleteReport:'reports'}[ah];
   if(confirm('¿Eliminar este registro?'))refresh(write(table,{},ref,true)?'Registro eliminado.':'No se pudo eliminar.');
   break;
  }
  case 'use':case 'manual':dialog('Registrar compra',entryForm(o));break;
  case 'sim':focusSim();break;
  case 'simulate':if(o)simulate(o);break;
  case 'report':if(o)report(o);break;
  case 'reportText':showReport(find('reports',ref));break;
  case 'occasion':planEditor(null,null,b.textContent);break;
  case 'plan':case 'edit':planEditor(p);break;
  case 'add':{
   const rows=live(read()?.plans||[]);
   if(!rows.length){planEditor(null,o);break}
   dialog('Agregar a plan',`<div class="formgrid">${btn('join','Nuevo plan',ref)}${rows.map(x=>btn('join',x.name,ref)).join('')}</div>`);
   document.querySelectorAll('[data-ah="join"]').forEach((item,i)=>item.onclick=()=>planEditor(rows[i-1],o));
   break;
  }
  case 'sharePlan':{
   const rows=available(p);
   if(!rows.length)return refresh('Ya no hay beneficios disponibles.');
   share('Plan de SaleGo',[p.name+' · '+p.date,...rows.map(o=>o.name+' · '+o.discount+' · '+o.bank+'\n'+o.url),'Confirma condiciones, topes y disponibilidad en la fuente oficial.'].join('\n\n'));break;
  }
  case 'copy':case 'native':{
   const area=$('ahText'),status=$('ahStatus');
   try{
    if(ah==='native')await navigator.share({title:$('offerTitle').textContent,text:area.value});
    else {await navigator.clipboard.writeText(area.value);status.textContent='Texto copiado.'}
   }catch(err){
    if(err.name!=='AbortError'){area.select();status.textContent='Copia el texto seleccionado para compartirlo.'}
   }
  }
 }
}
if(typeof document!=='undefined'){
 document.addEventListener('toggle',e=>{
  if(e.target.id==='finSummary'&&e.target.open)showMonth(monthOf(today()));
 },true);
 document.addEventListener('click',click);
 document.addEventListener('submit',submit);
}
return {account,financialMonth,panel,entryForm,actions,plans,result,summarize,empty,reset(){selected=''},current:()=>totals(monthOf(today())).saved};
})();
if(typeof module!=='undefined')module.exports=Ahorro;
