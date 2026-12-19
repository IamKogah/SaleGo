/* Campaign windows use calendar dates in Santiago. */
(function(root){
'use strict';
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'});
function today(now=new Date()){
 const p=Object.fromEntries(formatter.formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function valid(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
// The purchase calendar alone controls visibility. Other events can restrict a
// simulation but never extend that calendar.
const roles={purchase:'Compra',stay:'Estadía',enrollment:'Inscripción',redemption:'Canje',cashback:'Abono',contract:'Contratación',issue:'Emisión'};
const scopes={account:'cuenta',card:'tarjeta',holder:'titular',mesa:'mesa',viaje:'viaje',transaction:'transacción'};
const periods={purchase:'por compra',daily:'diario',weekly:'semanal',monthly:'mensual',campaign:'por campaña'};
function capLabel(o){
 if(!Number.isSafeInteger(o.cap_clp)||o.cap_clp<=0)return '';
 const scope=Object.hasOwn(scopes,o.cap_scope)?' por '+scopes[o.cap_scope]:'';
 const period=Object.hasOwn(periods,o.cap_period)?periods[o.cap_period]:'período sin confirmar';
 return '$'+o.cap_clp.toLocaleString('es-CL')+scope+' · '+period;
}
function eventLabels(o){
 return Object.entries(o.windows||{}).filter(([key])=>Object.hasOwn(roles,key))
  .map(([key,w])=>roles[key]+' · '+(w?.note||(Array.isArray(w?.days)?
   w.days.map(d=>['domingo','lunes','martes','miércoles','jueves','viernes','sábado'][d]).join(', '):
   (w?.start||'inicio no informado')+' a '+(w?.end||'fin no informado'))));
}
function rateFor(o,product,channel){
 if(!product||!channel||!Array.isArray(o.rates))return null;
 const matches=o.rates.filter(v=>v?.product===product&&v.channel===channel);
 if(matches.length!==1)return null;
 const rate=matches[0].percent;
 return Number.isFinite(rate)&&rate>0&&rate<=100?rate:null;
}
function rewardKind(o){
 return o.reward_kind??(o.kind59==='cashback'?'cashback':'direct');
}
function reviewQueue(offers,day=today()){
 if(!valid(day))throw Error('Fecha de revisión inválida');
 return offers.map(o=>{
  const checked=valid(o.checked)&&o.checked<=day;
  const end=valid(o.end)?o.end:'';
  const freshness=checked?new Date(Date.parse(o.checked)+7*86400000).toISOString().slice(0,10):'';
  const due=end<freshness?end:freshness;
  const priority=due<=day||classify(o,day)==='quarantine'?1:Date.parse(due)-Date.parse(day)<=2*86400000?2:3;
  const reason=end&&end<day?'Vencida':classify(o,day)==='quarantine'?'En revisión':
   end&&end<=freshness?'Vencimiento':freshness<=day?'Revalidar hoy':
   priority===2?'Próxima a perder frescura':'Control de frescura';
  return {bank:o.bank,id:o.id,name:o.name,end,due,priority,reason};
 }).sort((a,b)=>a.bank.localeCompare(b.bank,'es')||a.priority-b.priority||
   a.due.localeCompare(b.due)||a.end.localeCompare(b.end)||a.id.localeCompare(b.id));
}
// Separate restaurant counts. Legacy pooled records cannot be attributed safely.
function couponState(o,day,records){
 if(!valid(day)||!o?.coupon_group||!o.bank||o.usage_scope!=='customer_restaurant'||!o.coupon_restaurant||o.usage_period!=='monthly'||
    !Number.isSafeInteger(o.usage_limit)||o.usage_limit<1||o.usage_limit>20)return null;
 const key=JSON.stringify([o.bank,o.coupon_group,o.coupon_restaurant]),month=day.slice(0,7);
 const value=records?.[key];
 const used=value?.month===month&&Number.isSafeInteger(value.used)&&value.used>=0&&value.used<=o.usage_limit?value.used:null;
 return {key,month,used,limit:o.usage_limit,exhausted:used===o.usage_limit};
}
function recordCoupon(o,day,records,used){
 const state=couponState(o,day,records);
 if(!state||!inWindow(o,day)||used!==null&&(!Number.isSafeInteger(used)||used<0||used>state.limit))return null;
 const next={...records};
 if(used===null)delete next[state.key];
 else next[state.key]={month:state.month,used};
 return next;
}
function block(o){
 if(o.coupon_group)return 'Cupón Justo. Confirma usos y tope con el banco.';
 if(o.manual696)return 'Confirma productos, medio de pago y condiciones del banco. Sin cálculo automático.';
 if(rewardKind(o)!=='direct')return 'Recompensa fuera del cálculo directo';
 if(o.conflict===true||['pending','contradictory'].includes(o.status))return 'Condiciones en revisión';
 if(o.rates||o.discount_kind==='variable_percent')return 'Confirma producto, canal y porcentaje exacto';
 if(o.windows&&Object.keys(o.windows).some(k=>k!=='purchase'))return 'Verifica las fechas y los requisitos adicionales';
 if(!o.cap_period&&/\bsin tope (?:confirmado|informado|definido|conocido)|\btope (?:desconocido|no confirmado|no informado)/i.test(o.terms||''))return 'Tope no confirmado';
 if(!o.cap_period&&/\b(?:por (?:cuenta|tarjeta|titular|cliente|mesa|rut|semana|mes|d[ií]a)|mensual|acumulado)\b/i.test(o.terms||''))return 'Verifica el alcance y la periodicidad del tope';
 if(o.cap_scope&&!Object.hasOwn(scopes,o.cap_scope))return 'Alcance del tope sin confirmar';
 if(o.cap_scope==='mesa'||o.cap_scope==='viaje')return 'Verifica el monto elegible por '+scopes[o.cap_scope];
 if(o.cap_period==='monthly'&&(!o.reviewed_58||!['account','card','holder'].includes(o.cap_scope)))return 'Confirma el saldo y el alcance del tope mensual';
 if(o.cap_period&&!['purchase','monthly'].includes(o.cap_period))return 'Confirma el saldo disponible del período';
 if((o.cap_clp!=null||o.cap_scope)&&!o.cap_period)return 'Período del tope desconocido';
 if(o.cap_period&&(!Number.isSafeInteger(o.cap_clp)||o.cap_clp<=0))return 'Tope no confirmado';
 return '';
}
function classify(o,day){
 const reviewedCashback=o?.reward_kind==='cashback'&&/^(?:reg70|fin70)-[a-f0-9]{14}$/.test(o.id)&&o.manual696===true&&o.reviewed_cashback===true;
 if(o?.reward_kind!=null&&o.reward_kind!=='direct'&&!reviewedCashback)return 'quarantine';
 if(o?.windows&&(!o.windows.purchase||o.windows.purchase.start!==o.start||o.windows.purchase.end!==o.end))return 'quarantine';
 if(!valid(day)||!o||!valid(o.start)||!valid(o.end)||o.start>o.end||o.conflict===true||o.status==='contradictory'||o.status==='pending')return 'quarantine';
 if(day>o.end)return 'expired';
 if(o.manual696&&(!valid(o.checked)||day<o.checked||Date.parse(day)-Date.parse(o.checked)>7*86400000))return 'quarantine';
 if(o.commercial_start===null&&(!valid(o.checked)||o.start!==o.checked||!Array.isArray(o.dates)||
    !o.dates.length||Date.parse(day)-Date.parse(o.checked)>7*86400000))return 'quarantine';
 if(day<o.start)return 'future';
 return (Date.parse(o.end)-Date.parse(day))/86400000<=7?'expiring':'active';
}
function inWindow(o,day){
 const state=classify(o,day);
 return state==='active'||state==='expiring';
}
const api=Object.freeze({couponState,recordCoupon,reviewQueue,rewardKind,today,valid,classify,inWindow,rateFor,capLabel,eventLabels,block});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.lifecycle696=api;
})(globalThis);
