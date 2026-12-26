'use strict';
const core=require('./core');
const screen=require('./screens-core');
const wallet=require('./wallet-core');
const MAX_FOLLOWS=50,MAX_IDS=10000;
const defaults={paused:false,followed:true,interests:false,mine:false,today:true,ending:true,new:true,favorites:true,plans:true};
const EVENTS=['new','ending','today'];
const add=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
// Explicit em-dash separates the catalog's published merchant name from the
// campaign description. No fuzzy aliases or unverified corporate grouping.
function merchantName(offer){
 const value=typeof offer?.name==='string'?offer.name.split(' — ')[0].trim().replace(/\s+/g,' '):'';
 return value&&value.length<=150?value:'';
}
const merchantKey=offer=>core.norm(merchantName(offer));
const cleanIds=value=>[...new Set((Array.isArray(value)?value:[]).filter(x=>typeof x==='string'&&x.length>0&&x.length<=200))].slice(0,MAX_IDS);
function clean(value){
 const v=value&&typeof value==='object'?value:{},follows=[],seen=new Set();
 for(const item of Array.isArray(v.follows)?v.follows:[]){
  const label=typeof item?.label==='string'?item.label.trim().replace(/\s+/g,' '):'';
  const key=core.norm(label);
  if(!label||label.length>150||key!==item.key||seen.has(key))continue;
  follows.push({key,label});seen.add(key);if(follows.length===MAX_FOLLOWS)break;
 }
 const prefs=Object.fromEntries(Object.entries(defaults).map(([key,def])=>[key,typeof v.prefs?.[key]==='boolean'?v.prefs[key]:def]));
 return {follows,prefs,known:cleanIds(v.known),newDay:screen.validDate(v.newDay)?v.newDay:'',added:cleanIds(v.added)};
}
function observe(state,rows,today){
 if(!screen.validDate(today))return state;
 const known=cleanIds(rows.map(x=>x.id)),present=new Set(known),before=new Set(state.known);
 // A brand-new install/migration or invalid/oversize observation is only a baseline.
 const safe=state.known.length>0&&state.known.length<MAX_IDS&&known.length<MAX_IDS;
 const added=safe?cleanIds([...(state.newDay===today?state.added:[]),...known.filter(id=>!before.has(id))]).filter(id=>present.has(id)):[];
 return {...state,known,newDay:today,added};
}
function toggle(state,key,rows,today){
 if(state.follows.some(x=>x.key===key))return {state:{...state,follows:state.follows.filter(x=>x.key!==key)},status:'removed'};
 const match=rows.find(o=>merchantKey(o)===key&&core.eligible(o,today));
 if(!key||!match)return {state,status:'unavailable'};
 if(state.follows.length>=MAX_FOLLOWS)return {state,status:'full'};
 return {state:{...state,follows:[...state.follows,{key,label:merchantName(match)}]},status:'added'};
}
function directory(rows,state,today){
 const groups=new Map(),following=new Set(state.follows.map(x=>x.key));
 for(const f of state.follows)groups.set(f.key,{...f,followed:true,rows:[]});
 const seen=new Set();
 for(const o of rows){
  const key=merchantKey(o);if(!key||seen.has(o.id)||!core.eligible(o,today))continue;
  seen.add(o.id);
  if(!groups.has(key))groups.set(key,{key,label:merchantName(o),followed:following.has(key),rows:[]});
  groups.get(key).rows.push(o);
 }
 return [...groups.values()].sort((a,b)=>Number(b.followed)-Number(a.followed)||a.label.localeCompare(b.label,'es'));
}
function personalized({rows,state,today,banks,cards,interests,saved}){
 const buckets={new:[],ending:[],today:[]};
 if(!screen.validDate(today)||state.prefs.paused)return buckets;
 const prefs=state.prefs,following=new Set(state.follows.map(x=>x.key)),rubros=new Set(interests.filter(x=>screen.CATEGORIES.includes(x))),favoriteIds=new Set(saved);
 const added=new Set(state.newDay===today?state.added:[]),seen=new Set(),ending=add(today,3);
 for(const o of rows){
  if(seen.has(o.id)||!core.eligible(o,today)||prefs.mine&&!wallet.matchesWallet(o,banks,cards))continue;
  const shop=prefs.followed&&following.has(merchantKey(o)),interest=prefs.interests&&rubros.has(screen.bucket(o.category));
  if(!shop&&!interest)continue;
  seen.add(o.id);
  const entry={offer:o,reasons:[...(shop?['Comercio seguido']:[]),...(interest?['Rubro de interés']:[])]};
  // Prefer new over ending over calendar for this notice feed. Existing favorite
  // calendar/expiry notices already cover their respective events.
  if(prefs.new&&added.has(o.id)){buckets.new.push(entry);continue}
  const due=screen.validDate(o.end)&&o.end>=today&&o.end<=ending;
  const isToday=core.availability(o,today).today;
  // Avoid duplicating an already enabled favorite calendar or expiry notice.
  if(prefs.favorites&&favoriteIds.has(o.id)&&(due||isToday))continue;
  if(prefs.ending&&due)buckets.ending.push(entry);
  else if(prefs.today&&isToday)buckets.today.push(entry);
 }
 for(const event of EVENTS)buckets[event].sort((a,b)=>event==='ending'?a.offer.end.localeCompare(b.offer.end)||a.offer.name.localeCompare(b.offer.name,'es'):a.offer.name.localeCompare(b.offer.name,'es'));
 return buckets;
}
const eventTitle={new:'Fichas nuevas en tu catálogo',ending:'Beneficios próximos a vencer',today:'Beneficios con calendario de hoy'};
const descriptions={new:'Detectados al cargar otra versión del catálogo local, no confirma fecha de lanzamiento.',ending:'Vigencia publicada hasta hoy o los próximos tres días. Revisa el calendario.',today:'Según días publicados, no confirma cupos ni elegibilidad.'};
function signature(items){
 // Stable short signature lets a changed set of results become unread again
 // while retaining the existing daily read model.
 let hash=2166136261;
 for(const ch of JSON.stringify(items.map(x=>x.offer.id).sort())){hash=Math.imul(hash^ch.charCodeAt(0),16777619)}
 return (hash>>>0).toString(36);
}
function notices(buckets,today){
 return EVENTS.filter(e=>buckets[e].length).map(e=>({id:'watch:'+e+':'+today+':'+signature(buckets[e]),kind:'watch',watchEvent:e,title:eventTitle[e],description:buckets[e].length+' '+(buckets[e].length===1?'ficha':'fichas')+' · '+descriptions[e]}));
}
function combine(base,buckets,state,today){
 if(state.prefs.paused)return [];
 return [...notices(buckets,today),...base.filter(n=>n.kind==='plans'?state.prefs.plans:state.prefs.favorites)];
}
module.exports={MAX_FOLLOWS,EVENTS,eventTitle,merchantKey,merchantName,clean,observe,toggle,directory,personalized,notices,combine};
