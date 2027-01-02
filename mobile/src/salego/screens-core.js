'use strict';
const core=require('./core');
const CATEGORIES=['Súper','Gastronomía','Farmacias','Combustible','Transporte','Delivery','Salud','Panoramas','Hogar','Compras','Viajes','Otros'];
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9;
const parseMoney=s=>typeof s==='string'&&/^\d{1,10}$/.test(s.trim())&&money(Number(s))?Number(s):null;
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
function monthShift(month,delta){const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);return d.toISOString().slice(0,7);}
function bucket(c){return CATEGORIES.includes(c)?c:['Alimentos','Supermercados','Supermercado'].includes(c)?'Súper':['Restaurantes','Cafetería'].includes(c)?'Gastronomía':['Entretenimiento','Deportes'].includes(c)?'Panoramas':['Turismo','Turismo / transporte'].includes(c)?'Viajes':['Moda','Vestuario','Tecnología','Belleza','Belleza y bienestar','Cuidado personal','Mascotas'].includes(c)?'Compras':c==='Energía / hogar'?'Hogar':c==='Automotriz'?'Transporte':'Otros';}
function summarize(entries,budgets,incomes,month){
 const groups=new Map(); const row=c=>{if(!groups.has(c))groups.set(c,{category:c,paid:0,saved:0,limit:null});return groups.get(c)};
 let paid=0,saved=0,estimate=0,paired=0,count=0,missing=0,income=0;
 for(const b of budgets)if(b.month===month&&CATEGORIES.includes(b.category)&&money(b.limit)&&b.limit>0)row(b.category).limit=b.limit;
 for(const x of entries){if(!validDate(x.date)||x.date.slice(0,7)!==month||!money(x.amount))continue;saved+=x.amount;
  if(!money(x.paid)){missing++;continue;}paid+=x.paid;const g=row(bucket(x.category));g.paid+=x.paid;g.saved+=x.amount;
  if(money(x.estimate)){count++;estimate+=x.estimate;paired+=x.amount;}
 }
 for(const x of incomes)if(validDate(x.date)&&x.date.slice(0,7)===month&&money(x.amount))income+=x.amount;
 return {paid,saved,estimate,paired,count,missing,income,balance:income-paid,groups:[...groups.values()]};
}
function planChoices(rows,ids,day,now){
 if(!validDate(day)||day<now)return [];
 return rows.filter(o=>ids.includes(o.id)&&core.eligible(o,now)&&day>=o.start&&day<=o.end&&core.availability(o,day).today);
}
function favoriteOrder(rows,period,now){
 const end=period==='today'?now:period==='week'?new Date(Date.parse(now)+6*86400000).toISOString().slice(0,10):period==='month'?new Date(Date.UTC(Number(now.slice(0,4)),Number(now.slice(5,7)),0)).toISOString().slice(0,10):'9999-12-31';
 const priority=o=>!core.eligible(o,now)?2:period==='today'?(core.availability(o,now).today?0:1):period==='next'?(o.start>now||!core.availability(o,now).today?0:1):(o.start<=end&&o.end>=now?0:1);
 return [...rows].sort((a,b)=>priority(a)-priority(b)||a.name.localeCompare(b.name,'es'));
}
function cleanExtra(value,now){
 const x=value&&typeof value==='object'?value:{};
 const arr=(k,max=500)=>Array.isArray(x[k])?x[k].slice(0,max):[];
 return {plans:arr('plans').filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&validDate(p.date)&&Array.isArray(p.offerIds)).map(p=>({id:p.id,name:p.name.slice(0,60),date:p.date,offerIds:[...new Set(p.offerIds.filter(v=>typeof v==='string'))]})),
 budgets:arr('budgets').filter(b=>b&&/^\d{4}-\d{2}$/.test(b.month)&&CATEGORIES.includes(b.category)&&money(b.limit)&&b.limit>0),
 incomes:arr('incomes',10000).filter(i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&validDate(i.date)&&money(i.amount)&&i.amount>0),
 name:typeof x.name==='string'?x.name.slice(0,60):'',feedback:typeof x.feedback==='string'?x.feedback.slice(0,800):'',interests:arr('interests').filter(i=>CATEGORIES.includes(i))};
}
// Preserve the original storage shape and optional metadata across versions.
// Estimates never populate the actual payment/savings fields.
function cleanEntries(value){
 if(!Array.isArray(value))return [];
 return value.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&money(x.amount)&&validDate(x.date)).map(x=>({id:x.id,name:x.name,amount:x.amount,date:x.date,...(money(x.paid)?{paid:x.paid}:{}),...(money(x.estimate)?{estimate:x.estimate}:{}),...(typeof x.category==='string'?{category:x.category}:{}),...(typeof x.offerId==='string'?{offerId:x.offerId}:{}),...(typeof x.batchId==='string'?{batchId:x.batchId}:{})}));
}
function purchaseEntry(input,id,today){
 if(!input||typeof id!=='string'||!id||typeof input.name!=='string'||!input.name.trim()||!validDate(input.date)||!validDate(today)||input.date>today)return null;
 const paid=parseMoney(input.paid),amount=parseMoney(input.saved);
 if(paid===null||amount===null||!CATEGORIES.includes(input.category))return null;
 return {id,name:input.name.trim().slice(0,100),amount,paid,category:input.category,date:input.date,...(money(input.estimate)?{estimate:input.estimate}:{}),...(typeof input.offerId==='string'&&input.offerId?{offerId:input.offerId}:{})};
}
// A correction is a replacement with the same identity and original provenance.
function revisePurchase(entry,input,today){
 if(!entry||!input||!money(entry.amount)||typeof entry.id!=='string'||!entry.id)return null;
 const next=purchaseEntry({...input,estimate:entry.estimate,offerId:entry.offerId},entry.id,today);
 return next&&typeof entry.batchId==='string'?{...next,batchId:entry.batchId}:next;
}
function smartDiscount69(x){
 const fail=reason=>({reason});
 const money=v=>typeof v==='string'&&/^\d{1,10}$/.test(v.trim())&&Number.isSafeInteger(Number(v))&&Number(v)<=1e9?Number(v):null;
 if(!x||!['direct','additional'].includes(x.kind))return fail('Tipo de descuento inválido.');
 if(x.confirm!==true)return fail('Confirma tarjeta, canal, vigencia, cupos y condiciones de la fuente oficial.');
 if(x.requiredPlan&&(!['Travel Platinum','Travel Black','Travel Infinite','Plan Océano'].includes(x.requiredPlan)||x.requiredPlan!==x.userPlan))return fail('El plan indicado no coincide con un plan requerido reconocido.');
 const amount=money(x.amount),prior=x.kind==='additional'?money(x.prior):0,minimum=money(x.minimum);
 const rate=typeof x.rate==='string'&&/^\d{1,3}(?:[.,]\d{1,2})?$/.test(x.rate.trim())?Number(x.rate.replace(',','.')):NaN;
 if(amount===null||amount<=0||prior===null||prior>amount||minimum===null||!Number.isFinite(rate)||rate<=0||rate>100)return fail('Revisa monto, descuento anterior, compra mínima y porcentaje.');
 const base=amount-prior;
 if(base<minimum)return fail('El subtotal elegible no alcanza la compra mínima indicada.');
 if(x.capMode!=='confirmed'&&x.capMode!=='unlimited')return fail('Tope desconocido: verifica la fuente antes de simular.');
 if(x.capMode==='confirmed'){
  if(!['transaction','account','card','holder','mesa'].includes(x.scope)||!['purchase','daily','weekly','monthly','campaign'].includes(x.period))return fail('Confirma a quién aplica el tope y su período.');
  if(['transaction','mesa'].includes(x.scope)&&x.period!=='purchase')return fail('Revisa la combinación de alcance y período.');
 }
 const cap=x.capMode==='unlimited'?base:money(x.cap);
 if(cap===null)return fail('Ingresa el tope o saldo restante confirmado.');
 const basisPoints=Math.round(rate*100);
 const saving=Math.min(base,cap,Math.floor(base*basisPoints/10000));
 return {base,prior,saving,totalSaving:prior+saving,final:base-saving};
}

module.exports={CATEGORIES,money,parseMoney,validDate,monthShift,bucket,summarize,planChoices,favoriteOrder,cleanExtra,cleanEntries,purchaseEntry,revisePurchase,smartDiscount69};
