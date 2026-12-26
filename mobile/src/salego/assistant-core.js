'use strict';
const core=require('./core');
const screen=require('./screens-core');
const add=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
function cleanSchedule(value,items){
 const known=new Set(items.map(x=>x.id)),seen=new Set(),result=[];
 for(const row of Array.isArray(value)?value:[]){
  if(!row||!known.has(row.itemId)||!screen.validDate(row.date)||seen.has(row.itemId))continue;
  seen.add(row.itemId);result.push({itemId:row.itemId,date:row.date});
 }
 return result;
}
function scheduleFor(value,items,itemId,date,today){
 const current=cleanSchedule(value,items);
 if(!screen.validDate(today)||!screen.validDate(date)||date<today||date>add(today,6)||!items.some(x=>x.id===itemId&&!x.done))return null;
 return [...current.filter(x=>x.itemId!==itemId),{itemId,date}];
}
// Habit signals are based only on completed purchase records, in at least
// two separate calendar days during the last 28 days. No predicted savings.
function habits(entries,today){
 if(!screen.validDate(today))return [];
 const start=add(today,-27),groups=new Map();
 for(const x of entries){
  if(!x||!screen.validDate(x.date)||x.date<start||x.date>today||!screen.money(x.amount))continue;
  const category=screen.bucket(x.category),g=groups.get(category)||{category,count:0,saved:0,dates:new Set()};
  g.count++;g.saved+=x.amount;g.dates.add(x.date);groups.set(category,g);
 }
 return [...groups.values()].filter(g=>g.dates.size>=2).map(g=>({category:g.category,count:g.count,saved:g.saved,days:g.dates.size})).sort((a,b)=>b.days-a.days||b.count-a.count||a.category.localeCompare(b.category,'es'));
}
// Preserve explicit days and freshness gates for the consulted date.
// Habits may add a category signal, not eligibility or a guaranteed discount.
function calendar(week,today,shopping,history){
 if(!screen.validDate(today))return [];
 const pending=new Set(shopping.filter(x=>!x.done).map(x=>x.category)),habit=new Set(history.map(x=>x.category));
 return Array.from({length:7},(_,i)=>{
  const date=add(today,i),day=week.find(d=>d.date===date),items=[],seen=new Set();
  for(const x of day?.items||[]){
   const offer=x.offer;
   if(seen.has(offer.id)||!core.eligible(offer,today)||!core.availability(offer,date).today)continue;
   const category=screen.bucket(offer.category),reasons=[];
   if(x.wallet)reasons.push('wallet');
   if(pending.has(category))reasons.push('list');
   if(x.favorite)reasons.push('favorite');
   if(x.interest)reasons.push('interest');
   if(habit.has(category))reasons.push('habit');
   if(!reasons.length)continue;
   seen.add(offer.id);
   items.push({offer,date,reasons,score:Number(!!x.wallet)*4+Number(pending.has(category))*3+Number(!!x.favorite)*2+Number(!!x.interest)*2+Number(habit.has(category))*2});
  }
  items.sort((a,b)=>b.score-a.score||a.offer.name.localeCompare(b.offer.name,'es')||a.offer.id.localeCompare(b.offer.id));
  return {date,items};
 });
}
function recurring(days){
 const grouped=new Map();
 for(const day of days)for(const item of day.items){
  const group=grouped.get(item.offer.id)||{offer:item.offer,dates:[],reasons:item.reasons,score:item.score};
  if(!group.dates.includes(day.date))group.dates.push(day.date);
  grouped.set(item.offer.id,group);
 }
 return [...grouped.values()].filter(g=>g.dates.length>=2).map(g=>({...g,dates:g.dates.sort()})).sort((a,b)=>a.dates[0].localeCompare(b.dates[0])||b.score-a.score||b.dates.length-a.dates.length||a.offer.name.localeCompare(b.offer.name,'es'));
}
function bounds(today,mode,offset){
 if(!screen.validDate(today)||!['month','year'].includes(mode)||!Number.isInteger(offset)||offset>0||offset<-(mode==='month'?120:10))return null;
 const month=mode==='month'?screen.monthShift(today.slice(0,7),offset):String(Number(today.slice(0,4))+offset)+'-01';
 const start=month+'-01',end=add(screen.monthShift(month,mode==='year'?12:1)+'-01',-1);
 if(!screen.validDate(start)||!screen.validDate(end))return null;
 return {start,end,through:end<today?end:today};
}
function statistics(entries,today,mode,offset=0){
 const dates=bounds(today,mode,offset);
 if(!dates)return null;
 const {start,end,through}=dates,groups=new Map(),bins=[];
 if(mode==='year'){
  for(let i=0;i<12;i++){
   const month=screen.monthShift(start.slice(0,7),i),first=month+'-01',last=add(screen.monthShift(month,1)+'-01',-1);
   bins.push({start:first,end:last,saved:first>through?null:0});
  }
 }else{
  for(let first=start;first<=end;first=add(first,7)){
   const last=add(first,6);bins.push({start:first,end:last>end?end:last,saved:first>through?null:0});
  }
 }
 let saved=0,paid=0,count=0,missing=0;
 for(const x of entries){
  if(!x||!screen.validDate(x.date)||x.date<start||x.date>through||!screen.money(x.amount))continue;
  saved+=x.amount;count++;
  const category=screen.bucket(x.category),g=groups.get(category)||{category,saved:0,count:0};
  g.saved+=x.amount;g.count++;groups.set(category,g);
  if(screen.money(x.paid))paid+=x.paid;else missing++;
  const bin=bins.find(b=>x.date>=b.start&&x.date<=b.end);
  if(bin&&bin.saved!==null)bin.saved+=x.amount;
 }
 return {...dates,saved,paid,count,missing,bins,groups:[...groups.values()].sort((a,b)=>b.saved-a.saved||a.category.localeCompare(b.category,'es'))};
}
module.exports={cleanSchedule,scheduleFor,habits,calendar,recurring,bounds,statistics};
