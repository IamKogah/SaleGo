'use strict';
// Revisa las páginas oficiales de las fichas que siguen vigentes y renueva solo las que coinciden.
// Uso: node scripts/renovar-descuentos.cjs            revisa y guarda
//      node scripts/renovar-descuentos.cjs resumen    muestra cuántos se verán hoy y en siete días, sin cambiar nada
//      node scripts/renovar-descuentos.cjs confirmar Santander   confirmación a mano, comparando con la página
const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../src/salego'),file=path.join(src,'renewals.json'),triedFile=path.resolve(__dirname,'../.renovacion.json');
const HOSTS={'Cencosud':'www.tarjetacencosud.cl','Banco de Chile':'sitiospublicos.bancochile.cl','Itaú':'itaubeneficios.cl','Banco Falabella':'www.bancofalabella.cl','Banco Security':'personas.bancosecurity.cl','Banco BICE':'banco.bice.cl','Scotiabank':'www.scotiabankchile.cl','MACHBANK':'www.machbank.cl','Tenpo':'www.tenpo.cl'};
const UA='SaleGoBot/1.0',DELAY=2000,FRESH=2;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const allowed=(bank,url)=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.port&&u.hostname===HOSTS[bank]}catch{return false}};
// Reglas de robots.txt para "*" o para SaleGoBot; gana la ruta más larga.
function robots(text){
 const groups=[];let g=null,open=false;
 for(const line of String(text).split(/\r?\n/)){
  const m=line.replace(/#.*/,'').match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i);if(!m)continue;
  const k=m[1].toLowerCase();
  if(k==='user-agent'){if(!open){g={agents:[],rules:[]};groups.push(g);open=true}g.agents.push(m[2].toLowerCase())}
  else if(g){open=false;if(m[2])g.rules.push([k==='allow',m[2]])}
 }
 const own=groups.filter(x=>x.agents.includes('salegobot')),use=own.length?own:groups.filter(x=>x.agents.includes('*'));
 const rules=use.flatMap(x=>x.rules).map(([ok,p])=>[ok,p.length,new RegExp('^'+p.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\?\$$/,'$'))]);
 return url=>{const u=new URL(url),t=u.pathname+u.search,hit=rules.filter(r=>r[2].test(t)).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0];return hit?hit[0]:true};
}
function reader(request=fetch,wait=sleep){
 const last=new Map(),rules=new Map();
 const get=async(bank,url)=>{
  for(let hop=0;hop<4;hop++){
   if(!allowed(bank,url))throw Error('Redirige a otro sitio');
   const host=new URL(url).hostname,pause=DELAY-(Date.now()-(last.get(host)||0));if(pause>0)await wait(pause);last.set(host,Date.now());
   const r=await request(url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':UA,Accept:'text/html,application/json,text/plain'}});
   if(r.status>=300&&r.status<400&&r.headers.get('location')){url=new URL(r.headers.get('location'),url).href;continue}
   if(!r.ok)throw Object.assign(Error('El sitio respondió '+r.status),{status:r.status});
   const text=await r.text();if(text.length>4000000)throw Error('Página demasiado grande');return text;
  }
  throw Error('Demasiadas redirecciones');
 };
 return async(bank,url)=>{
  const host=new URL(url).hostname;
  if(!rules.has(host)){let text='';try{text=await get(bank,'https://'+host+'/robots.txt')}catch(e){if(e.status!==404)throw e}rules.set(host,robots(text))}
  if(!rules.get(host)(url))throw Error('El sitio no permite lectura automática');
  return get(bank,url);
 };
}
const load=()=>{try{const v=JSON.parse(fs.readFileSync(file,'utf8'));return v&&typeof v.entries==='object'?v:{entries:{}}}catch{return {entries:{}}}};
function save(entries,today){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify({reviewedOn:today,entries},null,1)+'\n');fs.renameSync(tmp,file)}
const candidates=(core,data,today)=>core.merged(data,today).filter(o=>o.bank!=='Bci'&&o.end>today&&!(o.required_plan||o.plan_required||o.paid_only===true||o.private===true));
const age=(o,today)=>(Date.parse(today)-Date.parse(o.checked))/86400000;
const plus=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
// Bci no se cuenta: la app lo descarga aparte cada día.
function summary(core,data,entries,today){
 const banks={},later=plus(today,7);
 for(const o of core.merged(data,today)){
  if(o.bank==='Bci'||!core.eligible(o,today))continue;
  const b=banks[o.bank]??={hoy:0,siguen:0,terminan:0,sin_revisar:0,a_mano:0};b.hoy++;
  if(core.eligible(o,later))b.siguen++;else if(o.end<later)b.terminan++;else b.sin_revisar++;
  if(entries[o.id]?.level==='manual')b.a_mano++;
 }
 return {later,banks};
}
async function main(args){
 const core=require('../src/salego/core'),renewal=require('../src/salego/renewal-core'),{dataset}=require('../src/salego/catalog-data');
 const today=core.day(),{entries}=load(),rows=candidates(core,dataset,today);
 if(args[0]==='resumen'){
  const {later,banks}=summary(core,dataset,entries,today),date=later.split('-').reverse().join('/'),list=Object.entries(banks).sort((a,b)=>b[1].hoy-a[1].hoy);
  console.log('\nRESUMEN DE DESCUENTOS (sin Bci, que se actualiza solo)');
  for(const [bank,b] of list)console.log('  '+bank+': '+b.hoy+' hoy, '+b.siguen+' seguirán el '+date+(b.terminan?', '+b.terminan+' terminan antes':'')+(b.sin_revisar?', '+b.sin_revisar+' sin revisar':'')+(b.a_mano?' ('+b.a_mano+' confirmados a mano)':''));
  if(!list.length)console.log('  No hay descuentos visibles de otros bancos.');
  return 0;
 }
 const put=(o,level)=>{entries[o.id]={checked:today,signature:renewal.signature(o),source:o.url,level}};
 if(args[0]==='confirmar'){
  const list=rows.filter(o=>!/^bch-/.test(o.id)&&core.norm(o.bank)===core.norm(args.slice(1).join(' ')));
  if(!list.length){console.log('No hay fichas vigentes de ese banco.');return 1}
  const groups=Map.groupBy(list,o=>o.url),ask=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
  let n=0;
  for(const [url,offers] of groups){
   console.log('\nAbre y compara: '+url);
   for(const o of offers)console.log(' - '+o.name.trim()+' | '+o.discount+' | '+(o.days?.length===7?'todos los días':(o.days||[]).map(d=>['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d]).join(', '))+' | hasta '+o.end.split('-').reverse().join('/'));
   if((await ask.question('¿Todo coincide con la página? Escribe SI: ')).trim().toUpperCase()==='SI'){for(const o of offers)put(o,'manual');n+=offers.length}
  }
  ask.close();save(entries,today);console.log('\nConfirmadas a mano: '+n+'.');return 0;
 }
 // Lo que no se pudo renovar hoy no se vuelve a pedir hasta mañana, salvo con --todo.
 let tried={};try{const v=JSON.parse(fs.readFileSync(triedFile,'utf8'));if(v.day===today&&!args.includes('--todo'))tried=v.ids||{}}catch{}
 const due=rows.filter(o=>!/^bch-/.test(o.id)&&o.bank!=='Cencosud'&&HOSTS[o.bank]&&age(o,today)>=FRESH&&!tried[o.id]&&/^\s*(hasta\s+)?\d{1,3}\s*%/i.test(o.discount)).sort((a,b)=>b.end.localeCompare(a.end));
 if(!due.length)console.log('Descuentos al día: no hay páginas nuevas que revisar hoy.');
 else console.log('Revisando '+due.length+' descuentos en sus páginas oficiales. Puede tardar unos '+Math.max(1,Math.ceil(Math.max(0,...[...Map.groupBy(due,o=>o.bank).values()].map(x=>x.length))*3/60))+' minutos.');
 const read=reader(),fails=new Map(),blocked=new Map(),sum={};let done=0;
 const review=async o=>{
  const s=sum[o.bank]??={renovados:0,sin_renovar:0};let result;
  if(blocked.has(o.bank))result={ok:false,reason:blocked.get(o.bank)};
  else if(!allowed(o.bank,o.url))result={ok:false,reason:'Dirección no autorizada'};
  else try{result=renewal.verify(await read(o.bank,o.url),o)}catch(e){
   result={ok:false,reason:e.status?e.message:e.name==='TimeoutError'?'El sitio no respondió a tiempo':e.message||'No se pudo leer'};
   if([401,403,429].includes(e.status)||e.message==='fetch failed')blocked.set(o.bank,result.reason);
  }
  if(result.ok){put(o,result.level);s.renovados++}else{tried[o.id]=1;s.sin_renovar++;const k=o.bank+' · '+result.reason;(fails.get(k)||fails.set(k,[]).get(k)).push(o.name.split(' — ')[0].trim())}
  if(++done%20===0)console.log('  '+done+' de '+due.length);
 };
 // Un banco a la vez por sitio, varios sitios en paralelo: cada sitio recibe una página cada 2 segundos.
 await Promise.all([...Map.groupBy(due,o=>o.bank).values()].map(async list=>{for(const o of list)await review(o)}));
 for(const [id,r] of Object.entries(entries))if(!rows.some(o=>o.id===id)||r.checked<new Date(Date.parse(today)-30*86400000).toISOString().slice(0,10))delete entries[id];
 save(entries,today);fs.writeFileSync(triedFile,JSON.stringify({day:today,ids:tried}));
 if(due.length)console.log('\nRESULTADO');for(const [b,s] of Object.entries(sum))console.log('  '+b+': '+s.renovados+' renovados, '+s.sin_renovar+' sin renovar');
 for(const [k,v] of fails)console.log('  - '+k+': '+v.slice(0,6).join(', ')+(v.length>6?' y '+(v.length-6)+' más':''));
 const manual=[...new Set(rows.filter(o=>!HOSTS[o.bank]&&age(o,today)>=FRESH&&o.end>new Date(Date.parse(today)+7*86400000).toISOString().slice(0,10)).map(o=>o.bank))];
 if(manual.length)console.log('  Para confirmar a mano: '+manual.join(', '));
 return 0;
}
module.exports={robots,reader,allowed,candidates,summary,load,save};
if(require.main===module)main(process.argv.slice(2)).then(c=>{process.exitCode=c},e=>{console.error('No se pudo completar la revisión: '+e.message);process.exitCode=1});
