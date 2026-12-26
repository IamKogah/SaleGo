'use strict';
const core=require('./core');
const screen=require('./screens-core');
const experience=require('./experience-core');
const MAX_ITEMS=100;
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const goalValue=v=>screen.money(v)&&v>0?v:null;
function item(raw){
 if(!raw||typeof raw!=='object')return null;
 const id=str(raw.id,100),name=str(raw.name,100);
 if(!id||!name||!screen.CATEGORIES.includes(raw.category))return null;
 return {id,name,category:raw.category,quantity:str(raw.quantity,30),done:raw.done===true};
}
function clean(value){
 const v=value&&typeof value==='object'?value:{};
 const items=[],ids=new Set();
 for(const raw of Array.isArray(v.items)?v.items:[]){
  const x=item(raw);if(!x||ids.has(x.id))continue;
  items.push(x);ids.add(x.id);if(items.length===MAX_ITEMS)break;
 }
 const readDay=screen.validDate(v.readDay)?v.readDay:'';
 const readIds=readDay&&Array.isArray(v.readIds)?[...new Set(v.readIds.filter(x=>typeof x==='string'&&x.length<=300))].slice(0,5000):[];
 return {items,goal:goalValue(v.goal),readDay,readIds};
}
function upsert(items,input,id){
 const previous=items.find(x=>x.id===id);
 const next=item({...input,id,done:previous?.done===true});
 if(!next||(!previous&&items.length>=MAX_ITEMS))return null;
 return previous?items.map(x=>x.id===id?next:x):[...items,next];
}
function toggle(items,id){return items.map(x=>x.id===id?{...x,done:!x.done}:x)}
function reuse(items){return items.map(x=>({...x,done:false}))}
function goalProgress(goal,actual){
 const target=goalValue(goal),saved=Number.isSafeInteger(actual)&&actual>=0?actual:0;
 return {target,saved,remaining:target?Math.max(0,target-saved):0,percent:target?Math.min(100,Math.floor(saved/target*100)):0,reached:!!target&&saved>=target};
}
const add=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const fmt=d=>d.slice(8)+'/'+d.slice(5,7);
function notices(rows,saved,plans,memberSaved,programs,campaigns,convenios,today){
 if(!screen.validDate(today))return [];
 const result=[],tomorrow=add(today,1),end=add(today,3);
 const favorites=rows.filter(o=>saved.includes(o.id)&&core.eligible(o,today));
 const count=favorites.filter(o=>core.availability(o,today).today).length;
 if(count)result.push({id:'favorites-today:'+today,kind:'agenda',title:count+' '+(count===1?'favorito con calendario de hoy':'favoritos con calendario de hoy'),description:'Consulta los días y condiciones publicados.'});
 for(const plan of plans.filter(p=>p.date===today||p.date===tomorrow).sort((a,b)=>a.date.localeCompare(b.date))){
  const confirmed=screen.planChoices(rows,plan.offerIds,plan.date,today).length;
  result.push({id:'plan:'+plan.id+':'+plan.date,kind:'plans',title:(plan.date===today?'Hoy · ':'Mañana · ')+plan.name,description:confirmed+' de '+plan.offerIds.length+' beneficios con calendario confirmado. Revisa tu plan.'});
 }
 for(const o of favorites.filter(o=>screen.validDate(o.end)&&o.end>=today&&o.end<=end).sort((a,b)=>a.end.localeCompare(b.end))){
  result.push({id:'bank:'+o.id+':'+o.end,kind:'offer',offerId:o.id,title:o.name,description:o.bank+' · Vigencia informada hasta '+fmt(o.end)+'. Consulta sus condiciones.'});
 }
 const members=experience.memberFavorites(memberSaved,programs,campaigns,convenios,today);
 for(const {program,item:x} of members.live){
  if(!screen.validDate(x.end)||!screen.validDate(x.start)||x.start>today||x.end<today||x.end>end)continue;
  result.push({id:'member:'+experience.memberKey(program.id,x.id)+':'+x.end,kind:program.kind,title:x.name,description:program.name+' · Campaña con requisitos hasta '+fmt(x.end)+'. No confirma acceso ni cupos.'});
 }
 return result;
}
function read(state,ids,today){
 if(!screen.validDate(today))return state;
 return {...state,readDay:today,readIds:[...new Set([...(state.readDay===today?state.readIds:[]),...ids])].slice(0,5000)};
}
const unread=(state,alerts,today)=>alerts.filter(x=>state.readDay!==today||!state.readIds.includes(x.id));
module.exports={MAX_ITEMS,clean,upsert,toggle,reuse,goalProgress,notices,read,unread};
