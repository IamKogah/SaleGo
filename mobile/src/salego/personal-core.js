'use strict';
const core=require('./core');
const screen=require('./screens-core');
const MAX_COMPARE=3;
const add=(date,days)=>new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10);
function recommendations(week,today,shopping=[]){
 if(!screen.validDate(today))return [];
 const pending=new Set(shopping.filter(x=>x&&!x.done&&screen.CATEGORIES.includes(x.category)).map(x=>x.category));
 const found=new Map();
 for(const day of week){
  if(!screen.validDate(day.date)||day.date<today||day.date>add(today,6))continue;
  for(const x of day.items){
   const o=x.offer;
   if(!core.eligible(o,today)||!core.availability(o,day.date).today)continue;
   const list=pending.has(screen.bucket(o.category)),reasons=[];
   if(x.wallet)reasons.push('wallet');
   if(list)reasons.push('list');
   if(x.favorite)reasons.push('favorite');
   if(x.interest)reasons.push('interest');
   if(!reasons.length)continue;
   const previous=found.get(o.id);
   if(previous&&previous.date<=day.date)continue;
   found.set(o.id,{offer:o,date:day.date,reasons,score:Number(!!x.wallet)*4+Number(list)*3+Number(!!x.favorite)*2+Number(!!x.interest)*2});
  }
 }
 return [...found.values()].sort((a,b)=>a.date.localeCompare(b.date)||b.score-a.score||a.offer.name.localeCompare(b.offer.name,'es')||a.offer.id.localeCompare(b.offer.id));
}
// Keep comparisons by ID, not by offer name, and use current catalog
// evidence. Selections may become stale; the UI distinguishes that state.
function cleanCompare(value,rows){
 const ids=new Set(rows.map(o=>o.id));
 return [...new Set((Array.isArray(value)?value:[]).filter(id=>typeof id==='string'&&ids.has(id)))].slice(0,MAX_COMPARE);
}
function toggleCompare(value,id,rows,today){
 const ids=cleanCompare(value,rows);
 if(ids.includes(id))return {ids:ids.filter(x=>x!==id),status:'removed'};
 const o=rows.find(x=>x.id===id);
 if(!o||!core.eligible(o,today))return {ids,status:'unavailable'};
 if(ids.length>=MAX_COMPARE)return {ids,status:'full'};
 return {ids:[...ids,id],status:'added'};
}
function comparison(rows,ids,today){
 return cleanCompare(ids,rows).map(id=>{
  const offer=rows.find(o=>o.id===id),fresh=core.eligible(offer,today);
  return {offer,fresh,status:fresh?core.availability(offer,today).label:'Por verificar',
   cap:core.capLabel(offer)||'No precisado en la ficha',
   minimum:screen.money(offer.minimum_clp)?core.money(offer.minimum_clp):'No precisado en la ficha',
   directPercent:fresh?core.percent(offer):null};
 });
}
// Mon–Sun in the Chilean calendar provided by core.day(). UTC arithmetic
// operates on date-only values, independently of DST or device timezone.
function weekBounds(today,offset=0){
 if(!screen.validDate(today)||![0,-1,-2].includes(offset))return null;
 const day=new Date(today+'T12:00:00Z').getUTCDay(),start=add(today,-((day+6)%7)+offset*7),end=add(start,6);
 return {start,end,through:end<today?end:today};
}
function totals(entries,start,through){
 const groups=new Map(),byDate=new Map();
 let saved=0,paid=0,count=0,missing=0;
 for(const e of entries){
  if(!e||!screen.validDate(e.date)||e.date<start||e.date>through||!screen.money(e.amount))continue;
  saved+=e.amount;count++;
  const category=screen.bucket(e.category),group=groups.get(category)||{category,saved:0,count:0};
  group.saved+=e.amount;group.count++;groups.set(category,group);
  byDate.set(e.date,(byDate.get(e.date)||0)+e.amount);
  if(screen.money(e.paid))paid+=e.paid;else missing++;
 }
 return {saved,paid,count,missing,groups:[...groups.values()].sort((a,b)=>b.saved-a.saved||a.category.localeCompare(b.category,'es')),byDate};
}
function weekly(entries,today,offset=0){
 const dates=weekBounds(today,offset);
 if(!dates)return null;
 const {start,end,through}=dates,now=totals(entries,start,through);
 const prev=totals(entries,add(start,-7),add(through,-7));
 return {start,end,through,saved:now.saved,paid:now.paid,count:now.count,missing:now.missing,groups:now.groups,
  days:Array.from({length:7},(_,i)=>{const date=add(start,i);return {date,saved:date<=through?(now.byDate.get(date)||0):null}}),
  previous:{start:add(start,-7),through:add(through,-7),saved:prev.saved,count:prev.count},
  delta:now.count&&prev.count?now.saved-prev.saved:null};
}
module.exports={MAX_COMPARE,recommendations,cleanCompare,toggleCompare,comparison,weekBounds,weekly};
