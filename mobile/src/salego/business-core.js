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
 return {id:value.id,title,offer,terms,start:value.start,end:value.end,status:'draft',...(['ready','archived'].includes(value.localStage)?{localStage:value.localStage}:{})};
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
 // Saving any edit explicitly resets preparation, never inherits a ready status.
 const {localStage,...editable}=draft;
 const drafts=current.drafts.slice();
 if(index<0)drafts.unshift(editable);else drafts[index]=editable;
 return {...current,drafts};
}
function removeDraft(workspace,id){
 const current=cleanWorkspace(workspace);
 return {...current,drafts:current.drafts.filter(d=>d.id!==id)};
}
// Effective stage is a local workflow label only. An expired ready draft needs edits.
function stage(item,day){
 if(item.localStage==='archived')return 'archived';
 return item.localStage==='ready'&&validDate(day)&&item.end>=day?'ready':'draft';
}
function windowState(item,day){
 if(!validDate(day))return 'unknown';
 return item.end<day?'expired':item.start>day?'upcoming':'current';
}
function setStage(workspace,id,next,day){
 const current=cleanWorkspace(workspace);
 if(!['draft','ready','archived'].includes(next))return current;
 return {...current,drafts:current.drafts.map(item=>{
  if(item.id!==id)return item;
  if(next==='ready'&&(!validDate(day)||item.end<day||item.localStage==='archived'))return item;
  const {localStage,...rest}=item;
  return next==='draft'?rest:{...rest,localStage:next};
 })};
}
function selectDrafts(workspace,day,filter='all',query=''){
 const normalized=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const q=normalized(query);
 return cleanWorkspace(workspace).drafts.filter(item=>(filter==='all'||stage(item,day)===filter)&&normalized([item.title,item.offer,item.terms].join(' ')).includes(q));
}
function overview(workspace,day){
 const drafts=cleanWorkspace(workspace).drafts,active=drafts.filter(item=>stage(item,day)!=='archived');
 const soon=validDate(day)?new Date(Date.parse(day+'T00:00:00Z')+7*86400000).toISOString().slice(0,10):'';
 const dates=active.filter(item=>windowState(item,day)!=='expired'&&soon&&item.end<=soon).sort((a,b)=>a.end.localeCompare(b.end)||a.title.localeCompare(b.title));
 return {total:drafts.length,draft:active.filter(item=>stage(item,day)==='draft').length,ready:active.filter(item=>stage(item,day)==='ready').length,archived:drafts.length-active.length,
  upcoming:active.filter(item=>windowState(item,day)==='upcoming').length,current:active.filter(item=>windowState(item,day)==='current').length,expired:active.filter(item=>windowState(item,day)==='expired').length,expiring:dates};
}
module.exports={LIMIT,cleanProfile,cleanDraft,cleanWorkspace,saveProfile,saveDraft,removeDraft,stage,windowState,setStage,selectDrafts,overview};
