'use strict';
// This workspace belongs to the device, not a verified merchant or Firebase UID.
// It contains private draft content only: never emit it into the discovery catalog.
const {validDate}=require('./screens-core');
const LIMIT=30;
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
function cleanProfile(value){
 if(!value||typeof value!=='object')return null;
 const name=text(value.name,80),category=text(value.category,60),commune=text(value.commune,80);
 if(!name||!category||!commune)return null;
 return {name,category,commune};
}
function cleanDraft(value){
 if(!value||typeof value!=='object'||typeof value.id!=='string'||!/^[a-z0-9-]{1,64}$/i.test(value.id))return null;
 const title=text(value.title,80),offer=text(value.offer,80),terms=text(value.terms,650);
 if(!title||!offer||!terms||!validDate(value.start)||!validDate(value.end)||value.end<value.start)return null;
 return {id:value.id,title,offer,terms,start:value.start,end:value.end,status:'draft'};
}
function cleanWorkspace(value){
 const profile=cleanProfile(value?.profile);
 const drafts=[],seen=new Set();
 if(profile&&Array.isArray(value?.drafts)){
  for(const raw of value.drafts.slice(0,100)){
   const draft=cleanDraft(raw);
   if(draft&&!seen.has(draft.id)){drafts.push(draft);seen.add(draft.id);}
   if(drafts.length===LIMIT)break;
  }
 }
 return {profile,drafts};
}
function saveProfile(workspace,raw){
 const current=cleanWorkspace(workspace),profile=cleanProfile(raw);
 return profile?{...current,profile}:current;
}
function saveDraft(workspace,raw){
 const current=cleanWorkspace(workspace),draft=cleanDraft(raw);
 if(!current.profile||!draft)return current;
 const index=current.drafts.findIndex(d=>d.id===draft.id);
 if(index<0&&current.drafts.length>=LIMIT)return current;
 const drafts=current.drafts.slice();
 if(index<0)drafts.unshift(draft);else drafts[index]=draft;
 return {...current,drafts};
}
function removeDraft(workspace,id){
 const current=cleanWorkspace(workspace);
 return {...current,drafts:current.drafts.filter(d=>d.id!==id)};
}
module.exports={LIMIT,cleanProfile,cleanDraft,cleanWorkspace,saveProfile,saveDraft,removeDraft};
