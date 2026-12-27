'use strict';
const core=require('./core');
const screen=require('./screens-core');
const personal=require('./personal-core');

// Gogo is a local companion, never a spending incentive or a financial prediction.
const unlocks = [
 {id:'explorer',label:'Explorador',description:'Guarda 3 beneficios distintos.',target:3},
 {id:'planner',label:'Organizador',description:'Programa un artículo de tu lista.',target:1},
 {id:'star',label:'Estrella',description:'Define una meta de ahorro.',target:1},
];
// No price, spending, streak penalty, premium entitlement or limited-time sale.
const basicLooks=[
 {id:'theme',label:'Por apariencia',description:'Acompaña el tema de tu app.'},
 {id:'classic',label:'Clásico',description:'La silueta original.'},
];
const seasonalLooks=[
 {id:'valentine',label:'San Valentín',description:'Antenas de corazón y una carta.'},
 {id:'school',label:'Vuelta a clases',description:'Jockey, mochila y lápiz gigante.'},
 {id:'easter',label:'Pascua',description:'Orejas de conejo y canasto de huevitos.'},
 {id:'mother',label:'Día de la Madre',description:'Corona de flores y un ramo.'},
 {id:'father',label:'Día del Padre',description:'Casco de taller, corbata y llave.'},
 {id:'winter',label:'Invierno',description:'Gorro de lana, bufanda y chocolate.'},
 {id:'kids',label:'Día del Niño',description:'Sombrero de papel y crayón gigante.'},
 {id:'retro',label:'Videojuego retro',description:'Lentes de píxeles, antenas y control.'},
 {id:'summer',label:'Verano',description:'Sombrero playero y limonada.'},
 {id:'patrias',label:'Fiestas Patrias',description:'Chupalla, pañuelo y bandera.'},
 {id:'halloween',label:'Halloween',description:'Sombrero y calabaza.'},
 {id:'christmas-look',label:'Navidad',description:'Gorro, bufanda y regalo.'},
 {id:'new-year-look',label:'Año Nuevo',description:'Sombrero, corbatín y varita.'},
];
const weekRewards=[
 {id:'constant',label:'Constante',description:'Medalla y pulsera.',target:1},
 {id:'traveler',label:'Viajero',description:'Mochila y brújula.',target:2},
 {id:'champion',label:'Capitán',description:'Capa y escudo.',target:3},
];
const weeklyMissions=[
 {id:'list',label:'Organiza tu lista',description:'Abre tu lista de compras y revisa qué necesitas.',action:'Ver lista'},
 {id:'conditions',label:'Compra con información',description:'Abre un descuento vigente y revisa sus condiciones.',action:'Ver beneficios'},
 {id:'weekly',label:'Revisa tu semana',description:'Abre tu resumen semanal, incluso si no registraste compras.',action:'Ver resumen'},
];
const legacyKnown=new Set(unlocks.map(x=>x.id));
const known=new Set([...unlocks,...weekRewards].map(x=>x.id));
const free=new Set([...basicLooks,...seasonalLooks].map(x=>x.id));
const missionIds=new Set(weeklyMissions.map(x=>x.id));
const validWeek=day=>screen.validDate(day)&&personal.weekBounds(day)?.start===day;
function cleanMissions(raw){
 const x=raw&&typeof raw==='object'?raw:{};
 const week=validWeek(x.week)?x.week:'';
 let done=week?[...new Set((Array.isArray(x.done)?x.done:[]).filter(id=>missionIds.has(id)))]:[];
 // Keep unique Chile-calendar Monday keys. Completion is a property of
 // the whole week, not money or transactions; missing a week costs nothing.
 const weeks=[...new Set((Array.isArray(x.weeks)?x.weeks:[]).filter(validWeek))].sort().slice(-260);
 if(week&&weeks.includes(week))done=weeklyMissions.map(m=>m.id);
 if(week&&done.length===weeklyMissions.length&&!weeks.includes(week))weeks.push(week);
 return {week,done,weeks:weeks.sort().slice(-260)};
}
function missionsFor(value,today){
 const x=clean(value),bounds=personal.weekBounds(today);
 const done=bounds?.start===x.missions.week?x.missions.done:bounds&&x.missions.weeks.includes(bounds.start)?weeklyMissions.map(m=>m.id):[];
 const completedWeeks=x.missions.weeks.length;
 const rewards=weekRewards.map(r=>({...r,current:Math.min(completedWeeks,r.target),achieved:x.unlocked.includes(r.id)}));
 return {start:bounds?.start||'',end:bounds?.end||'',items:weeklyMissions.map(m=>({...m,done:done.includes(m.id)})),complete:done.length,total:weeklyMissions.length,completedWeeks,rewards};
}
function recordMission(value,action,today){
 const x=clean(value),bounds=personal.weekBounds(today);
 if(!bounds||!missionIds.has(action)||x.missions.week>bounds.start||x.missions.weeks.includes(bounds.start))return x;
 const done=x.missions.week===bounds.start?x.missions.done:[];
 if(done.includes(action))return x;
 return clean({...x,missions:{week:bounds.start,done:[...done,action],weeks:x.missions.weeks}});
}
const countIds=(items)=>new Set((Array.isArray(items)?items:[]).filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim())).size;
const positive=v=>Number.isSafeInteger(v)&&v>0&&v<=1e9;
const count=v=>Number.isSafeInteger(v)&&v>0?v:0;
// Horizontal position is always one of the two safe edges; fractional height survives resizing.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const unit=n=>typeof n==='number'&&Number.isFinite(n)?clamp(n,0,1):1;
// Migrate free-floating MX-41 positions to the nearest edge. Exact ties go right.
const side=n=>unit(n)<.5?0:1;
const cleanPosition=value=>({x:side(value?.x),y:unit(value?.y)});
const FLOAT_SIZE=56, VISUAL_SIZE=54, TIP_DELAY=5000, TIP_DURATION=16000, IDLE_DELAY=30000, NAP_DELAY=60000, PEEK_HIDDEN=.36, PEEK_LEAN=48;
const metric=n=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,n):0;
function floatBounds({width,height,left=0,right=0,top=0,bottom=0,size=64}={}){
 const minX=metric(left),minY=metric(top),maxX=metric(width)-metric(right)-metric(size),maxY=metric(height)-metric(bottom)-metric(size);
 return maxX>=minX&&maxY>=minY?{minX,maxX,minY,maxY}:null;
}
function floatPoint(position,bounds){
 const p=cleanPosition(position);
 return {x:bounds.minX+(bounds.maxX-bounds.minX)*p.x,y:bounds.minY+(bounds.maxY-bounds.minY)*p.y};
}
function clampPoint(point,bounds){
 return {x:clamp(Number.isFinite(point?.x)?point.x:bounds.maxX,bounds.minX,bounds.maxX),y:clamp(Number.isFinite(point?.y)?point.y:bounds.maxY,bounds.minY,bounds.maxY)};
}
function floatPosition(point,bounds){
 const p=clampPoint(point,bounds);
 return cleanPosition({x:bounds.maxX===bounds.minX?1:(p.x-bounds.minX)/(bounds.maxX-bounds.minX),y:bounds.maxY===bounds.minY?1:(p.y-bounds.minY)/(bounds.maxY-bounds.minY)});
}
// Do not cover search input, maps, bank statements, account/auth, or the assistant itself.
const floatScreens=new Set(['Inicio','Billetera','Favoritos','Mi ahorro','Mis beneficios','Agenda','Para ti','Comparador','Resumen semanal','Siguiendo']);
function showFloating({screen,enabled,ready,blocked}={}){return enabled===true&&ready===true&&!blocked&&floatScreens.has(screen)}

function clean(value){
 const x=value&&typeof value==='object'?value:{};
 const missions=cleanMissions(x.missions);
 const earned=weekRewards.filter(r=>missions.weeks.length>=r.target).map(r=>r.id);
 const unlocked=[...new Set([...(Array.isArray(x.unlocked)?x.unlocked:[]).filter(id=>known.has(id)),...earned])];
 return {outfit:free.has(x.outfit)||unlocked.includes(x.outfit)?x.outfit:'theme',unlocked,motion:x.motion!==false,floating:x.floating!==false,position:cleanPosition(x.position),smartTips:x.smartTips!==false,discreet:x.discreet!==false,tipDay:screen.validDate(x.tipDay)?x.tipDay:'',tipKeys:[...new Set((Array.isArray(x.tipKeys)?x.tipKeys:[]).filter(k=>typeof k==='string'&&k.length>0&&k.length<=240))].slice(-24),missions};
}
function achievements(input={}){
 const uniqueSchedule=countIds((Array.isArray(input.schedule)?input.schedule:[]).map(x=>x?.itemId));
 const current=[countIds(input.saved),uniqueSchedule,positive(input.goal)?1:0];
 return unlocks.map((x,i)=>({...x,current:Math.min(x.target,current[i]),achieved:current[i]>=x.target}));
}
function reconcile(value,progress){
 const x=clean(value);
 const unlocked=[...new Set([...x.unlocked,...(Array.isArray(progress)?progress:[]).filter(a=>a&&a.achieved===true&&legacyKnown.has(a.id)).map(a=>a.id)])];
 return unlocked.length===x.unlocked.length?x:{...x,unlocked};
}
function choose(value,outfit){
 const x=clean(value);
 return free.has(outfit)||x.unlocked.includes(outfit)?{...x,outfit}:x;
}
function message({pending,opportunities,goal,actual}={}){
 if(positive(goal)&&Number.isSafeInteger(actual)&&actual>=goal)return {mood:'celebrate',message:'¡Alcanzaste tu meta con el ahorro que registraste! Sigue cuidando tu presupuesto.',action:'savings'};
 if(count(pending))return {mood:'think',message:pending===1?'Tienes un artículo programado pendiente. Revisa tu plan antes de comprar.':'Tienes '+pending+' artículos programados pendientes. Revisa tu plan antes de comprar.',action:'list'};
 if(count(opportunities))return {mood:'discover',message:'Hay '+opportunities+' '+(opportunities===1?'descuento para ti hoy':'descuentos para ti hoy')+'. Revisa las condiciones antes de usar un beneficio.',action:'benefits'};
 return {mood:'wave',message:'¡Hola! Organiza lo que necesitas, revisa las condiciones y evita comprar solo porque hay un descuento.',action:'list'};
}

// Only explicit, current catalog matches or locally recorded facts become a tip.
// Never infer price, card eligibility, eligibility for a future day or savings.
function smartTips({today,schedule=[],items=[],offers=[],saved=[],recommendations=[],goal,actual}={}){
 if(!screen.validDate(today))return [];
 const result=[];
 const pending=new Set(items.filter(x=>x&&x.done===false).map(x=>x.id));
 const due=countIds(schedule.filter(x=>x&&pending.has(x.itemId)&&screen.validDate(x.date)&&x.date<=today).map(x=>x.itemId));
 if(due)result.push({key:'list:'+today,mood:'think',title:'Tu lista de compras',message:due===1?'Tienes una compra programada pendiente. Revisa tu lista.':'Tienes '+due+' compras programadas pendientes. Revisa tu lista.',action:'list',label:'Ver lista'});
 if(positive(goal)&&Number.isSafeInteger(actual)&&actual>=goal)result.push({key:'goal:'+today.slice(0,7),mood:'celebrate',title:'¡Meta alcanzada!',message:'Tu ahorro registrado alcanzó la meta del mes.',action:'savings',label:'Ver mi ahorro'});
 const current=offers.filter(o=>core.eligible(o,today)&&core.availability(o,today).today);
 const favorite=new Set(saved);
 const addOffer=(o,title,message)=>{
  const key='offer:'+o.id+':'+o.end;
  if(!result.some(t=>t.key===key)&&key.length<=240)result.push({key,mood:'discover',title,message,action:'offer',offerId:o.id,label:'Ver condiciones'});
 };
 // Only send expiry reminders for saved offers that really apply today.
 const soon=current.filter(o=>favorite.has(o.id)&&screen.validDate(o.end)&&Date.parse(o.end)-Date.parse(today)<=3*86400000).sort((a,b)=>a.end.localeCompare(b.end)||a.id.localeCompare(b.id));
 soon.forEach(o=>addOffer(o,'Un favorito por vencer',o.name+' · '+(o.end===today?'vence hoy.':'vence el '+o.end.slice(8)+'/'+o.end.slice(5,7)+'.')+' Revisa las condiciones.'));
 const byId=new Map(current.map(o=>[o.id,o]));
 // Relevance is a category match to an outstanding purchase plus a saved bank.
 // A match is not proof that a specific card qualifies.
 for(const r of recommendations){
  if(!r||r.date!==today||!Array.isArray(r.reasons)||!r.reasons.includes('wallet')||!r.reasons.includes('list'))continue;
  const o=byId.get(r.offer?.id);
  if(!o||!items.some(i=>i&&i.done===false&&i.category===screen.bucket(o.category)))continue;
  addOffer(o,'Una opción para tu lista',o.name+' · Un descuento de tu billetera coincide con tu lista. Revisa las condiciones.');
 }
 return result;
}
function nextTip(state,tips,today){
 const x=clean(state);
 if(!x.smartTips||!x.floating||!screen.validDate(today)||x.tipDay===today)return null;
 return tips.find(t=>!x.tipKeys.includes(t.key))||null;
}
function markTip(state,tip,today){
 const x=clean(state);
 if(!tip||typeof tip.key!=='string'||!tip.key||tip.key.length>240||!screen.validDate(today)||!x.smartTips||!x.floating||x.tipDay===today)return x;
 return {...x,tipDay:today,tipKeys:[...new Set([...x.tipKeys,tip.key])].slice(-24)};
}
// Bubble stays on the inward side of the dock, away from the navigation.
// Skip it if there is not enough horizontal/vertical room.
function tipPlacement(bounds,position,height=148){
 if(!bounds)return null;
 const width=Math.min(232,bounds.maxX-bounds.minX-8);
 const maxHeight=bounds.maxY-bounds.minY+FLOAT_SIZE;
 if(width<180||maxHeight<Math.max(148,height))return null;
 const base=floatPoint(position,bounds),left=cleanPosition(position).x===0;
 const y=clamp(base.y+(FLOAT_SIZE-height)/2,bounds.minY,bounds.maxY+FLOAT_SIZE-height);
 return {x:left?base.x+FLOAT_SIZE+8:base.x-width-8,y,width};
}

module.exports={basicLooks,seasonalLooks,weeklyMissions,weekRewards,cleanMissions,missionsFor,recordMission,FLOAT_SIZE,VISUAL_SIZE,TIP_DELAY,TIP_DURATION,IDLE_DELAY,NAP_DELAY,PEEK_HIDDEN,PEEK_LEAN,smartTips,nextTip,markTip,tipPlacement,unlocks,clean,achievements,reconcile,choose,message,cleanPosition,floatBounds,floatPoint,clampPoint,floatPosition,showFloating};
