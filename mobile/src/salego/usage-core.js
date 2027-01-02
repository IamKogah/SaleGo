'use strict';
// Contadores anónimos: qué sección se abrió y cuántas veces. Sin cuenta, sin identificador del equipo y sin historial.
const MAX_EVENTS=20,MAX_COUNT=50;
function createCounter(){
 let pending=new Map();
 return {
  add(k,t){const key=k+'\n'+t,n=pending.get(key)||0;if(n<MAX_COUNT&&(n||pending.size<200))pending.set(key,n+1)},
  // Entrega hasta 20 contadores y los descuenta. Si el envío falla, se pierden: nunca se reintenta.
  take(){
   const out=[...pending].slice(0,MAX_EVENTS);
   for(const [key] of out)pending.delete(key);
   return out.length?{events:out.map(([key,n])=>{const i=key.indexOf('\n');return {k:key.slice(0,i),t:key.slice(i+1),n}})}:null;
  }
 };
}
// Solo se recuerda en el equipo el último día contado, para no sumar dos veces la misma visita.
const visit=(last,today)=>last===today?null:last?'back':'new';
module.exports={createCounter,visit};
