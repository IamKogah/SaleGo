'use strict';
// Device-local UI preferences only. Never an account role or entitlement.
function clean(value){
 const v=value&&typeof value==='object'?value:{};
 return {status:['pending','completed','skipped'].includes(v.status)?v.status:'pending',audience:v.audience==='negocios'?'negocios':'personas'};
}
function mergeIds(existing,added,allowed){
 const valid=new Set(allowed);
 return [...new Set([...(Array.isArray(existing)?existing:[]),...(Array.isArray(added)?added:[])].filter(id=>typeof id==='string'&&valid.has(id)))];
}
function finish(current,audience){
 return {...clean(current),status:'completed',audience:audience==='negocios'?'negocios':'personas'};
}
function skip(current){
 const v=clean(current);
 return v.status==='completed'?v:{...v,status:'skipped'};
}
function matches(label,query){
 const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 return normalize(label).includes(normalize(query));
}
// La bienvenida se muestra sola una vez y solo si la app está vacía.
function shouldWelcome(current,lists){return clean(current).status==='pending'&&(Array.isArray(lists)?lists:[]).every(list=>!Array.isArray(list)||!list.length)}
module.exports={shouldWelcome,clean,mergeIds,finish,skip,matches};
