'use strict';

// Gogo is a local companion, never a spending incentive or a financial prediction.
const unlocks = [
 {id:'explorer',label:'Explorador',description:'Guarda 3 beneficios distintos.',target:3},
 {id:'planner',label:'Organizador',description:'Programa un artículo de tu lista.',target:1},
 {id:'star',label:'Estrella',description:'Define una meta de ahorro.',target:1},
];
const known=new Set(unlocks.map(x=>x.id));
const countIds=(items)=>new Set((Array.isArray(items)?items:[]).filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim())).size;
const positive=v=>Number.isSafeInteger(v)&&v>0&&v<=1e9;
const count=v=>Number.isSafeInteger(v)&&v>0?v:0;
// Horizontal position is always one of the two safe edges; fractional height survives resizing.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const unit=n=>typeof n==='number'&&Number.isFinite(n)?clamp(n,0,1):1;
// Migrate free-floating MX-41 positions to the nearest edge. Exact ties go right.
const side=n=>unit(n)<.5?0:1;
const cleanPosition=value=>({x:side(value?.x),y:unit(value?.y)});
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
 const unlocked=[...new Set((Array.isArray(x.unlocked)?x.unlocked:[]).filter(id=>known.has(id)))];
 return {outfit:x.outfit==='classic'||x.outfit==='theme'||unlocked.includes(x.outfit)?x.outfit:'theme',unlocked,motion:x.motion!==false,floating:x.floating!==false,position:cleanPosition(x.position)};
}
function achievements(input={}){
 const uniqueSchedule=countIds((Array.isArray(input.schedule)?input.schedule:[]).map(x=>x?.itemId));
 const current=[countIds(input.saved),uniqueSchedule,positive(input.goal)?1:0];
 return unlocks.map((x,i)=>({...x,current:Math.min(x.target,current[i]),achieved:current[i]>=x.target}));
}
function reconcile(value,progress){
 const x=clean(value);
 const unlocked=[...new Set([...x.unlocked,...(Array.isArray(progress)?progress:[]).filter(a=>a&&a.achieved===true&&known.has(a.id)).map(a=>a.id)])];
 return unlocked.length===x.unlocked.length?x:{...x,unlocked};
}
function choose(value,outfit){
 const x=clean(value);
 return outfit==='theme'||outfit==='classic'||x.unlocked.includes(outfit)?{...x,outfit}:x;
}
function message({pending,opportunities,goal,actual}={}){
 if(positive(goal)&&Number.isSafeInteger(actual)&&actual>=goal)return {mood:'celebrate',message:'¡Alcanzaste tu meta con el ahorro que registraste! Sigue cuidando tu presupuesto.',action:'savings'};
 if(count(pending))return {mood:'think',message:pending===1?'Tienes un artículo programado pendiente. Revisa tu plan antes de comprar.':'Tienes '+pending+' artículos programados pendientes. Revisa tu plan antes de comprar.',action:'list'};
 if(count(opportunities))return {mood:'discover',message:'Hay '+opportunities+' '+(opportunities===1?'ficha de tu agenda personal para hoy':'fichas de tu agenda personal para hoy')+'. Revisa las condiciones antes de usar un beneficio.',action:'benefits'};
 return {mood:'wave',message:'¡Hola! Organiza lo que necesitas, revisa las condiciones y evita comprar solo porque hay un descuento.',action:'list'};
}
module.exports={unlocks,clean,achievements,reconcile,choose,message,cleanPosition,floatBounds,floatPoint,clampPoint,floatPosition,showFloating};
