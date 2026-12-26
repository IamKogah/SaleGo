/* Voluntary local beta. No SDK, cookies, network transport or account identifiers in exports. */
(function(){
'use strict';
const DAY=86400000;
const stamp=s=>Date.parse(s+'T00:00:00Z');
const iso=n=>new Date(n).toISOString().slice(0,10);
const dayOK=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(stamp(s))&&iso(stamp(s))===s;
const fields=['v','kind','key','start','cut','days','counts'];
const singles=['empty','out','source','favorite','remove','share','plus'];
const exact=(obj,keys)=>obj&&Object.getPrototypeOf(obj)===Object.prototype&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function check(r,day){
 if(!exact(r,fields)||r.v!==1||!['test','beta'].includes(r.kind)||typeof r.key!=='string'||!/^[a-f0-9]{32}$/.test(r.key))return false;
 if(!dayOK(r.start)||!dayOK(r.cut)||r.start>r.cut||r.cut>day||stamp(day)-stamp(r.start)>=90*DAY)return false;
 if(!Array.isArray(r.days)||r.days.length>90||r.days.some((d,i)=>!dayOK(d)||d<r.start||d>r.cut||(i&&d<=r.days[i-1])))return false;
 if(!r.counts||Object.getPrototypeOf(r.counts)!==Object.prototype||Object.keys(r.counts).length>1000)return false;
 return Object.entries(r.counts).every(([k,n])=>(singles.includes(k)||/^(bank|category|offer):[a-z0-9_-]{1,80}$/i.test(k))&&Number.isSafeInteger(n)&&n>0&&n<=1000000&&r.days.length);
}
function aggregate(records,kind,day){
 const latest=new Map();
 for(const r of records){
  if(!check(r,day)||r.kind!==kind)throw Error('invalid');
  const old=latest.get(r.key);
  if(old){
   const [a,b]=old.cut<=r.cut?[old,r]:[r,old];
   const covers=(x,y)=>x.start===y.start&&y.days.every((d,i)=>x.days[i]===d)&&Object.entries(y.counts).every(([k,v])=>x.counts[k]>=v);
   if(covers(b,a))latest.set(r.key,b);
   else if(a.cut===b.cut&&covers(a,b))latest.set(r.key,a);
   else throw Error('conflict');
  }else latest.set(r.key,r);
 }
 const rows=[...latest.values()].filter(r=>r.days.length);
 const since=n=>iso(stamp(day)-(n-1)*DAY);
 const active=n=>rows.filter(r=>r.days.at(-1)>=since(n)).length;
 const counts=new Map();
 for(const r of rows)for(const [k,n] of Object.entries(r.counts))counts.set(k,(counts.get(k)||0)+n);
 const retention=[1,7,30].map(n=>{
  let eligible=0,returned=0;
  for(const r of rows){
   const target=iso(stamp(r.days[0])+n*DAY);
   // Exclude unfinished days, including the day of export.
   if(target>=r.cut)continue;
   eligible++;
   if(r.days.includes(target))returned++;
  }
  return {n,eligible,returned};
 });
 const trend=Array.from({length:14},(_,i)=>since(14-i)).map(d=>[d,rows.filter(r=>r.days.includes(d)).length]);
 // Count each consenting profile once. No new events or identifiers.
 const activated=rows.filter(r=>Object.keys(r.counts).some(k=>k.startsWith('offer:'))).length;
 return {unique:rows.length,activated,active:[1,7,30].map(active),newToday:rows.filter(r=>r.days[0]===day).length,
  plus:rows.filter(r=>r.counts.plus).length,current:rows.filter(r=>r.cut===day).length,trend,counts,retention};
}
if(typeof module!=='undefined'&&module.exports){module.exports={check,aggregate};return}

const storeKey='beta694';
const liveHost=location.origin==='https://iamkogah.github.io'&&location.pathname.startsWith('/SaleGo/')&&!navigator.webdriver;
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function read(){
 const r=load(storeKey,null);
 if(!r||(!liveHost&&r.kind==='beta'))return null;
 if(!check(r,today())){
  try{localStorage.removeItem(accountKey60(storeKey))}catch{}
  return null;
 }
 return r;
}
function record(event,expected){
 const r=read(),d=today();
 if(!r||r.cut>d||(expected&&r.key!==expected)||state.page==='admin64'||document.hidden)return;
 if(!event&&r.days.at(-1)===d)return;
 r.cut=d;
 if(r.days.at(-1)!==d)r.days.push(d);
 if(event)r.counts[event]=(r.counts[event]||0)+1;
 if(check(r,d))save(storeKey,r);
}
function preferences(){
 const r=read();
 return `<section class="panel"><h2>Analítica voluntaria</h2>
 <p>Usa SaleGo sin participar. Si aceptas, este perfil del navegador guarda hasta 90 días de actividad, bancos elegidos, categorías, fichas vistas y recuentos de acciones con un código aleatorio. Las fichas pueden revelar intereses. No guardamos consultas, tarjetas ni correo en el informe.</p>
 <p>No se envía automáticamente. Solo comparte el archivo por un canal privado si deseas aportar a la beta. Borrar aquí no elimina copias ya entregadas.</p>
 ${r?`<strong>${r.kind==='test'?'PRUEBA':'Participación en la beta'} · desde ${r.start}</strong><div class="inline"><button class="btn" data-analytics="export">Descargar mi resumen</button><button class="btn" data-analytics="erase">Desactivar y borrar</button></div>
 <p>SaleGo Plus · precio propuesto $1.990 CLP al mes. Expresar interés no contrata ni genera cobros.</p>
 <button class="btn" data-analytics="plus" ${r.counts.plus?'disabled':''}>${r.counts.plus?'Interés registrado localmente':'Me interesa SaleGo Plus'}</button>`:
 `<div class="inline">${liveHost?'<button class="btn" data-analytics="beta">Acepto participar en la beta</button>':''}<button class="btn" data-analytics="test">Activar solo para pruebas</button></div>`}
 </section>`;
}
const authorized=()=>state.page==='admin64'&&adminOK65()&&account60.auth?.currentUser?.emailVerified===true;
function panel(){
 if(!authorized())return '';
 return `<section class="panel" id="metrics694"><div class="overline">SMART ADMIN · PRIVADO</div><h2>Uso de SaleGo</h2>
 <p>Resúmenes voluntarios de hasta 90 días. Selecciona el lote completo en cada consulta. Se procesa en memoria y se descarta al salir.</p>
 <label>Muestra <select class="field" id="kind694"><option value="beta">Beta · participantes</option><option value="test">PRUEBAS · excluir de métricas reales</option></select></label>
 <label>Resúmenes JSON <input class="field" type="file" id="files694" multiple accept=".json"></label>
 <button class="btn" data-analytics="clear">Vaciar panel</button>
 <div id="report694" role="status">Sin mediciones importadas.</div></section>`;
}
function bars(title,pairs){
 const max=Math.max(1,...pairs.map(x=>x[1]));
 return '<h3>'+E(title)+'</h3>'+(pairs.map(([k,n])=>`<div style="margin:10px 0"><span>${E(k)} · ${n}</span><div aria-hidden="true" style="background:#36363B;height:9px;border-radius:6px;overflow:hidden"><div style="background:#E9BD70;height:100%;width:${100*n/max}%"></div></div></div>`).join('')||'<p>Sin eventos registrados.</p>');
}
function report(a,kind,day){
 const names=new Map(offers.map(o=>[o.id,o.name+' · '+o.bank+' · '+o.discount]));
 const labels=new Map([...banks,...offers.flatMap(o=>[o.bank,o.category])].map(x=>[slug(x),x]));
 const rank=prefix=>[...a.counts].filter(([k])=>k.startsWith(prefix+':')).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([k,v])=>{
  const id=k.split(':')[1];
  return [(prefix==='offer'?names:labels).get(id)||id,v];
 });
 const labelsActions=['Búsquedas sin resultados','Clics a comercios','Clics a fuentes bancarias','Favoritos añadidos','Favoritos retirados','Compartidos'];
 return `<h3>${kind==='test'?'PRUEBAS · DATOS SIMULADOS':'BETA · MUESTRA VOLUNTARIA'} · ${day}</h3>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:10px;margin:16px 0">
 ${[['Únicos estimados',a.unique],['Perfiles que abrieron una ficha',a.activated],['Nuevos hoy',a.newToday],['Interés en Plus',a.plus],['Informes de hoy',a.current]].map(([label,n])=>`<div style="padding:12px;border-radius:14px;background:#171719;color:#FAF6EE"><span class="small">${label}</span><strong style="display:block;color:#E9BD70;font-size:28px">${n}</strong></div>`).join('')}
 </div>
 <p>Los días sin informes completos pueden estar subestimados. Los eventos son acumulados del lote.</p>`+
 bars('Actividad por ventana',['Hoy','7 días','30 días'].map((s,i)=>[s,a.active[i]]))+
 '<h3>Retención exacta</h3>'+a.retention.map(({n,returned,eligible})=>`<p>Día ${n} · ${eligible?Math.round(100*returned/eligible)+' % ('+returned+'/'+eligible+')':'Sin cohorte evaluable'}</p>`).join('')+
 bars('Perfiles activos por día',a.trend)+bars('Acciones',labelsActions.map((l,i)=>[l,a.counts.get(singles[i])||0]))+
 bars('Bancos seleccionados',rank('bank'))+bars('Categorías consultadas',rank('category'))+bars('Fichas más vistas',rank('offer'));
}
let generation=0;
async function importBatch(input){
 if(!authorized())return;
 const token=++generation,kind=$('kind694').value,output=$('report694'),seq=admin64.seq;
 const files=[...input.files];input.value='';
 output.textContent='Leyendo resúmenes…';
 try{
  if(!files.length||files.length>200||files.some(f=>f.size>100000)||files.reduce((n,f)=>n+f.size,0)>5000000)throw Error();
  const rows=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
  if(token!==generation||!authorized()||seq!==admin64.seq||!output.isConnected)return;
  const d=today();
  const a=aggregate(rows,kind,d);
  output.innerHTML=a.unique?report(a,kind,d):'<p>Sin perfiles con actividad en este lote.</p>';
 }catch{if(token===generation&&output.isConnected)output.textContent='Lote rechazado. Verifica la muestra, el formato, la antigüedad y los duplicados.'}
}
function reset(){
 generation++;
 const out=$('report694');
 if(out)out.textContent='Sin mediciones importadas.';
}
function manage(action){
 if(action==='clear'){reset();return}
 if(action==='erase'){
  try{localStorage.removeItem(accountKey60(storeKey))}catch{toast('No se pudo borrar.');return}
 }else if(['beta','test'].includes(action)){
  if(read()||action==='beta'&&!liveHost)return;
  const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  if(!save(storeKey,{v:1,kind:action,key,start:today(),cut:today(),days:[],counts:{}})){toast('No se pudo guardar.');return}
 }else if(action==='export'){
  const r=read();if(!r)return;
  r.cut=today();
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:'application/json'}));
  a.download='salego-'+r.kind+'-'+r.cut+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return;
 }else if(action==='plus'){if(!read()?.counts.plus)record('plus')}
 render();
}
async function share(id){
 const o=offers.find(o=>o.id===id);
 if(!o||!planEligible692(o)||stored!==null||!navigator.share)return;
 const key=read()?.key;
 try{
  await navigator.share({title:'SaleGo',text:o.name+' · '+o.bank+' · '+o.discount+' · Revisa vigencia y condiciones.',url:o.url});
  if(key)record('share',key);
 }catch(e){if(e.name!=='AbortError')toast('No se pudo compartir.')}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button');if(!el)return;
 if(el.dataset.analytics){manage(el.dataset.analytics);return}
 if(el.dataset.share694){share(el.dataset.share694);return}
 if(!e.isTrusted||state.page==='settings'||state.page==='admin64'||state.page==='account')return;
 if(el.matches('a[rel~="sponsored"]'))record('out');
 else if(el.matches('a[data-source694]')&&stored===null)record('source');
 else record();
},true);
document.addEventListener('change',e=>{
 if(e.target.id==='files694')importBatch(e.target);
 if(e.target.id==='kind694')reset();
});
window.addEventListener('pagehide',reset);
window.metrics694={preferences,panel,reset,record,view(o){
 if(stored===null&&/^[a-z0-9_-]{1,80}$/i.test(o.id))record('offer:'+o.id);
},category(value){
 if(stored===null&&value&&offers.some(o=>o.category===value))record('category:'+slug(value));
},bank(value){if(banks.includes(value))record('bank:'+slug(value))}};
read();
})();
