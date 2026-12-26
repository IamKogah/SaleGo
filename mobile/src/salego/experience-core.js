'use strict';
const core=require('./core');
const screens=require('./screens-core');
const wallet=require('./wallet-core');
const life=require('./generated/lifecycle696');
// A calendar match is not a statement of eligibility, stock or remaining quota.
function favoriteView(rows,period,day){
 if(!life.valid(day))return [];
 const add=n=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
 const monthEnd=new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).toISOString().slice(0,10);
 const n=period==='today'?0:period==='week'?6:period==='month'?Math.round((Date.parse(monthEnd)-Date.parse(day))/86400000):7;
 const matches=o=>{
  if(period==='all'||!period)return true;
  if(period==='archived')return !core.eligible(o,day);
  if(!core.eligible(o,day)||!['today','week','month','next'].includes(period))return false;
  for(let i=period==='next'?1:0;i<=n;i++)if(core.availability(o,add(i)).today)return true;
  return false;
 };
 const order=o=>!core.eligible(o,day)?2:core.availability(o,day).today?0:1;
 return rows.filter(matches).sort((a,b)=>order(a)-order(b)||a.name.localeCompare(b.name,'es'));
}
// Explicit preferences change order, not eligibility. Ranking remains independent.
function orderDiscovery(rows,interests,day){
 const selected=new Set(Array.isArray(interests)?interests:[]);
 const score=o=>Number(selected.has(screens.bucket(o.category)));
 return [...rows].sort((a,b)=>Number(core.availability(b,day).today)-Number(core.availability(a,day).today)||score(b)-score(a));
}
function offerContext(offer,day,mode){
 if(!offer||typeof offer.id!=='string'||typeof offer.name!=='string'||!offer.name.trim()||!['purchase','simulate'].includes(mode))return null;
 const percent=core.eligible(offer,day)?core.percent(offer):null;
 if(mode==='simulate'&&percent===null)return null;
 return {offerId:offer.id,name:offer.name.trim(),bank:offer.bank,category:screens.bucket(offer.category),discount:offer.discount,mode,rate:percent===null?'':String(percent)};
}
// Official membership offers stay separate from bank offers and savings.
const memberKey=(programId,id)=>programId+':'+id;
function cleanMemberFavorites(value,programs,campaigns,convenios){
 const known=new Set([...campaigns,...convenios].filter(x=>x.programId&&programs.some(p=>p.id===x.programId)).map(x=>memberKey(x.programId,x.id)));
 return [...new Set((Array.isArray(value)?value:[]).filter(key=>typeof key==='string'&&known.has(key)))];
}
function memberFavorites(value,programs,campaigns,convenios,day){
 const saved=cleanMemberFavorites(value,programs,campaigns,convenios);
 const live=[],archived=[];
 for(const p of programs){
  const view=wallet.programBenefitView(campaigns,convenios,day,p.id);
  const recent=[...view.dated,...view.undated,...view.datedServices,...view.services];
  for(const item of [...campaigns,...convenios].filter(x=>x.programId===p.id&&saved.includes(memberKey(p.id,x.id)))){
   const fresh=recent.find(x=>x.id===item.id);
   if(fresh)live.push({program:p,item:fresh});
   else archived.push({key:memberKey(p.id,item.id),name:item.name,provider:p.name,kind:p.kind});
  }
 }
 return {live,archived};
}
module.exports={favoriteView,orderDiscovery,offerContext,memberKey,cleanMemberFavorites,memberFavorites};
