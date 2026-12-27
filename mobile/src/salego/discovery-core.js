'use strict';
const core=require('./core');
const screen=require('./screens-core');
const wallet=require('./wallet-core');

// A calendar match is not proof of personal eligibility. All projected days
// must be supported by the existing freshness/explicit-calendar gates.
function buildWeek(rows,today,banks=[],cards=[],saved=[],interests=[]){
 if(!screen.validDate(today))return [];
 const bankIds=[...new Set(banks)],cleaned=wallet.cleanCards(cards,bankIds);
 const favorite=new Set(saved),preferred=new Set(interests);
 const seen=new Set();
 const candidates=rows.filter(o=>{
  if(!core.eligible(o,today)||seen.has(o.id))return false;
  seen.add(o.id);return true;
 }).map(offer=>({offer,wallet:wallet.matchesWallet(offer,bankIds,cleaned),favorite:favorite.has(offer.id),interest:preferred.has(screen.bucket(offer.category))}));
 // Do not compare cashback, fixed price, variable rates or non-direct offers as percentages.
 const order=(a,b)=>Number(b.wallet)-Number(a.wallet)||Number(b.interest)-Number(a.interest)||
  Number(core.percent(b.offer)!==null)-Number(core.percent(a.offer)!==null)||
  (core.percent(b.offer)??0)-(core.percent(a.offer)??0)||
  b.offer.checked.localeCompare(a.offer.checked)||a.offer.name.localeCompare(b.offer.name,'es')||a.offer.id.localeCompare(b.offer.id);
 return Array.from({length:7},(_,i)=>{
  const date=new Date(Date.parse(today)+i*86400000).toISOString().slice(0,10);
  return {date,items:candidates.filter(({offer})=>core.availability(offer,date).today).sort(order)};
 });
}
function scopeItems(items,scope){
 return scope==='wallet'?items.filter(x=>x.wallet):scope==='favorites'?items.filter(x=>x.favorite):items;
}
// Prefer the exact selected day if it is still supported; otherwise the next
// confirmed day from this same conservative seven-day window.
function planDate(week,offerId,preferred){
 const matching=week.filter(day=>day.items.some(row=>row.offer.id===offerId));
 return matching.find(day=>day.date===preferred)?.date||matching[0]?.date||null;
}
// Los descuentos de salud suelen aplicarse sobre un arancel, no sobre un precio conocido:
// siguen en todas las listas, pero no se destacan como lo mejor del día. Farmacias sí puede destacarse.
const HEALTH=/\b(dental|odonto\w*|ortodonc\w*|clinica|centro medico|oftalm\w*|optica)\b/;
function isHealth(offer){return core.norm(offer.category)==='salud'||HEALTH.test(core.norm(offer.name));}
function highlight(items){return items.find(x=>!isHealth(x.offer))||null;}
module.exports={buildWeek,scopeItems,planDate,isHealth,highlight};
