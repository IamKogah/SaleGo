'use strict';
// Conexión con el servidor beta de comercios. Solo HTTPS a un origen fijo; sin cobros.
const {validDate}=require('./screens-core');
const {VERSION}=require('./legal-core');
const ORIGIN='https://salego-empresas-beta.matiasmonza-m21.workers.dev';
const MESSAGES={
 OFFLINE:'No se pudo conectar. Revisa tu internet e inténtalo de nuevo.',
 UNAVAILABLE:'La publicación desde la app todavía no está disponible en el servidor. Tu borrador sigue guardado en este teléfono.',
 UNCONFIRMED:'No pudimos confirmar el envío. Actualiza el estado antes de repetir.'
};
function fail(code,message){const e=new Error(message||MESSAGES[code]);e.code=code;throw e;}
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
// El servidor publica porcentajes exactos y 2x1: «hasta 30%» no se convierte.
function percent(offer){
 const m=/^\s*(\d{1,3})\s*%\s*(?:(?:de\s+)?(?:descuento|dcto\.?|dto\.?|off))?\s*$/i.exec(typeof offer==='string'?offer:'');
 const n=m?Number(m[1]):0;
 return n>=1&&n<=100?n:0;
}
const isPair=offer=>/^\s*2\s*x\s*1\s*$/i.test(typeof offer==='string'?offer:'');
// Un 2x1 viaja como 50 con su tipo; nunca se muestra como «50%».
const offerLabel=v=>v?.kind==='2x1'?'2x1':(v?.discount||0)+'%';
// Traduce un borrador local al envío. El título viaja como primera línea de las condiciones.
function payload(draft,commune,today){
 const pair=isPair(draft?.offer),discount=pair?50:percent(draft?.offer);
 if(!discount)return {error:'Se publican descuentos en porcentaje o 2x1. Edita la oferta y escribe, por ejemplo, «20% de descuento» o «2x1».'};
 const terms=text(draft.title,80)+'\n'+text(draft.terms,650),place=text(commune,150);
 if(terms.length>600)return {error:'Acorta las condiciones: el nombre y las condiciones suman '+terms.length+' de 600 caracteres.'};
 if(place.length<2)return {error:'Completa la comuna en tu perfil comercial.'};
 if(!validDate(draft.start)||!validDate(draft.end)||draft.end<draft.start||draft.end<today)return {error:'Actualiza las fechas antes de enviar.'};
 return {body:{action:'submit',draft:draft.id,discount,...(pair?{kind:'2x1'}:{}),terms,place,starts:draft.start,ends:draft.end}};
}
function split(value){
 const all=text(value,700),cut=all.indexOf('\n');
 return cut>0&&cut<=80?{title:all.slice(0,cut).trim(),terms:all.slice(cut+1).trim()}:{title:'',terms:all};
}
function cleanPromo(v){
 if(!v||typeof v!=='object'||typeof v.id!=='string'||!v.id||v.id.length>100||!Number.isInteger(v.discount)||v.discount<1||v.discount>100||!validDate(v.starts)||!validDate(v.ends)||v.ends<v.starts)return null;
 return {id:v.id,discount:v.discount,...(v.kind==='2x1'?{kind:'2x1'}:{}),place:text(v.place,150),...split(v.terms),start:v.starts,end:v.ends};
}
function cleanFeed(value,today){
 const seen=new Set();
 return (Array.isArray(value?.promotions)?value.promotions:[]).slice(0,50).map(v=>{
  const promo=cleanPromo(v),merchant=text(v?.merchant,70);
  return promo&&merchant&&!seen.has(promo.id)&&promo.start<=today&&promo.end>=today?(seen.add(promo.id),{...promo,merchant}):null;
 }).filter(Boolean);
}
const REASONS=[{id:'Vigencia',label:'Ya no está vigente'},{id:'Tope',label:'El tope o descuento no coincide'},{id:'Condiciones',label:'No respetaron las condiciones'},{id:'Falsa',label:'Es falsa o engañosa'},{id:'Ofensiva',label:'Es ofensiva o ilegal'},{id:'Otro',label:'Otro problema'}];
const STATES=['pending','published','rejected','withdrawn'];
const prettyCode=v=>typeof v==='string'&&v.length===10?v.slice(0,5)+' '+v.slice(5):'';
const cleanCode=v=>String(v||'').replace(/[^a-f0-9]/gi,'').slice(0,10).toUpperCase();
function codeView(v,now){
 if(v?.status==='used')return {status:'used'};
 return v?.status==='active'&&/^[A-F0-9]{10}$/.test(v.code)&&Number.isFinite(v.expires)&&v.expires>now?{status:'active',code:v.code,expires:v.expires}:{status:'none'};
}
const timeLeft=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function cleanState(v){
 if(!v||typeof v!=='object'||!Array.isArray(v.promotions))fail('UNAVAILABLE');
 const p=v.profile;
 return {
  company:p&&typeof p==='object'?{name:text(p.name,70),rut:text(p.rut,12),address:text(p.address,160),contact:text(p.contact,80),email:text(p.email,150),phone:text(p.phone,22),updated:count(p.updated)}:null,
  suspended:v.suspended===true,used:count(v.used),limit:count(v.limit)||3,founderSlots:count(v.founderSlots),
  plan:v.plan?{founder:v.plan.founder===true,approved:v.plan.approved===true,active:v.plan.active===true,until:count(v.plan.until)}:null,
  promotions:v.promotions.slice(0,30).map(x=>{const c=cleanPromo(x);return c&&STATES.includes(x.state)?{...c,state:x.state,note:text(x.note,300),redeemed:count(x.redeemed)}:null}).filter(Boolean)
 };
}
function stateLabel(item,today){
 if(['pending','published'].includes(item.state)&&item.end<today)return 'Vencida';
 if(item.state==='published')return item.start>today?'Aprobada · empieza pronto':'Publicada';
 return {pending:'En revisión',rejected:item.note?'Necesita corrección':'No aprobada',withdrawn:'Retirada'}[item.state];
}
// Estadísticas de la propia empresa: solo totales.
function cleanStats(v){
 if(!v||typeof v!=='object'||!('company' in v))fail('UNAVAILABLE');
 if(!v.company)return {company:null};
 if(!validDate(v.since)||!validDate(v.until)||!Array.isArray(v.days)||!Array.isArray(v.promotions))fail('UNAVAILABLE');
 const totals=x=>({views:count(x?.views),codes:count(x?.codes),redeemed:count(x?.redeemed)});
 return {company:text(v.company,70),since:v.since,until:v.until,totals:totals(v.totals),
  days:v.days.slice(0,31).filter(d=>validDate(d?.day)).map(d=>({day:d.day,views:count(d.views),redeemed:count(d.redeemed)})),
  promotions:v.promotions.slice(0,30).map(x=>{const c=cleanPromo(x);return c&&STATES.includes(x.state)?{...c,state:x.state,note:'',...totals(x)}:null}).filter(Boolean)};
}
async function call(fetcher,path,{token,body,timeoutMs=12000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  let res;
  try{res=await fetcher(ORIGIN+path,{method:body?'POST':'GET',credentials:'omit',signal:controller.signal,
   headers:{Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})}
  catch{fail(body?'UNCONFIRMED':'OFFLINE')}
  // Un servidor sin esta función rechaza la ruta con texto; una caída es distinta y no se confunde.
  if(!(res.headers.get('content-type')||'').includes('application/json'))fail([401,403,404,405].includes(res.status)?'UNAVAILABLE':body?'UNCONFIRMED':'OFFLINE');
  let data;try{data=await res.json()}catch{fail(body?'UNCONFIRMED':'OFFLINE')}
  if(!res.ok)fail(res.status===401?'SESSION':'REFUSED',text(data?.error,300)||MESSAGES.UNCONFIRMED);
  return data;
 }finally{clearTimeout(timer)}
}
function createRemote({fetcher,token}){
 const codes=async(query,body)=>call(fetcher,'/mobile/v1/codes'+query,{token:await token(),body});
 const business=async body=>call(fetcher,'/mobile/v1/business',{token:await token(),body});
 return {
  feed:async today=>cleanFeed(await call(fetcher,'/mobile/v1/promotions'),today),
  code:async id=>codeView(await codes('?promo='+encodeURIComponent(id)),Date.now()),
  issue:async id=>codeView(await codes('',{action:'issue',id}),Date.now()),
  redeem:async value=>{const v=await codes('',{action:'redeem',code:cleanCode(value)});return {discount:count(v.discount),...(v.kind==='2x1'?{kind:'2x1'}:{}),title:split(v.terms).title}},
  // Sin sesión ni identidad: solo la promoción y el motivo.
  report:(id,reason)=>call(fetcher,'/mobile/v1/promotions',{body:{action:'report',id,reason}}),
  state:async()=>cleanState(await business()),
  stats:async()=>cleanStats(await call(fetcher,'/mobile/v1/stats',{token:await token()})),
  register:company=>business({action:'register',...company,adult:true,terms:VERSION}),
  submit:body=>business(body),
  withdraw:id=>business({action:'withdraw',id})
 };
}
// Al eliminar la cuenta: si el servidor aún no tiene esta función, no hay nada que borrar allí.
const eraser=fetcher=>async idToken=>{
 try{await call(fetcher,'/mobile/v1/business',{token:idToken,body:{action:'erase'}})}
 catch(e){if(e.code!=='UNAVAILABLE')throw e}
};
module.exports={ORIGIN,REASONS,prettyCode,cleanCode,codeView,timeLeft,percent,offerLabel,payload,cleanFeed,cleanState,cleanStats,stateLabel,createRemote,eraser};
