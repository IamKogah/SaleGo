'use strict';
const core=require('./core');
const wallet=require('./wallet-core');
const life=require('./generated/lifecycle696');
// A personalized directory, not a proof of eligibility. Never merge membership
// records into the banking catalog or the savings ledger.
function myBenefits(bankOffers,programs,campaigns,convenios,banks,cards,selected,day,filters={}){
 const bankIds=[...new Set((Array.isArray(banks)?banks:[]).filter(b=>typeof b==='string'&&b))];
 const cleanedCards=wallet.cleanCards(cards,bankIds);
 const saved= ['municipal','telefonia'].flatMap(kind=>wallet.programDeck(programs,selected,kind).saved);
 const raw=[],seen=new Set(),emptyPrograms=[];
 const add=(kind,item,section,program=null)=>{
  const key=JSON.stringify([kind,program?.id||'',item.id]);
  if(seen.has(key))return;
  seen.add(key);raw.push({kind,item,section,program});
 };
 if(life.valid(day)){
  for(const item of Array.isArray(bankOffers)?bankOffers:[]){
   if(item&&typeof item.id==='string'&&core.eligible(item,day)&&wallet.matchesWallet(item,bankIds,cleanedCards))add('bank',item,'bank');
  }
  for(const p of saved){
   const view=wallet.programBenefitView(campaigns,convenios,day,p.id);
   if(!view.total)emptyPrograms.push(p);
   for(const section of ['dated','undated','datedServices','services'])for(const item of view[section])add(p.kind,item,section,p);
  }
 }
 const counts={bank:0,municipal:0,telefonia:0};
 for(const row of raw)counts[row.kind]++;
 const scope=raw.filter(row=>!filters.kind||filters.kind==='all'||row.kind===filters.kind);
 const categories=[...new Set(scope.map(row=>row.item.category))].sort((a,b)=>a.localeCompare(b,'es'));
 const query=core.norm(filters.query||'').split(/\s+/).filter(Boolean);
 const result=scope.filter(({item,program})=>{
   if(filters.category&&item.category!==filters.category)return false;
   const haystack=core.norm([item.name,item.category,item.bank,item.card,item.discount,item.offerLabel,item.requirement,program?.name,program?.program,program?.region].join(' '));
   return query.every(token=>haystack.includes(token));
 });
 const member=section=>result.filter(row=>row.section===section).map(({program,item})=>({program,item}));
 return {bankRows:result.filter(row=>row.kind==='bank').map(row=>row.item),dated:member('dated'),undated:member('undated'),datedServices:member('datedServices'),services:member('services'),counts,categories,total:raw.length,count:result.length,bankCount:bankIds.length,programCount:saved.length,emptyPrograms:emptyPrograms.filter(p=>!filters.kind||filters.kind==='all'||p.kind===filters.kind)};
}
module.exports={myBenefits};
