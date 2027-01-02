'use strict';
// Recorrido de pantallas para el botón atrás. Volver a la pantalla previa retrocede; lo demás avanza.
const START='Inicio';
const same=(a,b)=>!!a&&!!b&&a.tab===b.tab&&(a.sheet||null)===(b.sheet||null);
function move(trail,now){
 const top=trail[trail.length-1];
 if(same(top,now))return {trail,step:0};
 // Cerrar una ventana vuelve a la pantalla que estaba debajo.
 if(top?.sheet&&!now.sheet&&trail.length>1&&same(trail[trail.length-2],now))return {trail:trail.slice(0,-1),step:-1};
 // Pasar de una ventana a otra pantalla reemplaza la ventana: atrás no la vuelve a abrir.
 if(top?.sheet)return {trail:[...trail.slice(0,-1),now],step:0,replace:true};
 return {trail:[...trail,now].slice(-30),step:1};
}
// Al retroceder se muestra la pantalla, nunca una ventana ya cerrada.
const back=trail=>{const next=trail.length>1?trail.slice(0,-1):[{tab:START,sheet:null}],top=next[next.length-1];return top.sheet?[...next.slice(0,-1),{tab:top.tab,sheet:null}]:next};
module.exports={START,same,move,back};
