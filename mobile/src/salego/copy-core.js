'use strict';
// Textos visibles de MX-29. Solo formatea datos existentes; nunca inventa topes ni fechas.
const core=require('./core');
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const dateLabel=value=>/^\d{4}-\d\d-\d\d$/.test(value||'')?value.split('-').reverse().join('/'):'';
const todayCount=n=>n>0?plural(n,'descuento para hoy','descuentos para hoy'):'Sin descuentos confirmados para hoy';
const mineCount=n=>n>0?plural(n,'es de tus bancos.','son de tus bancos.'):'Hoy no hay descuentos confirmados de tus bancos.';
function limits(offer){
 const cap=core.capLabel(offer).replace(' · período sin confirmar',''),end=dateLabel(offer.end);
 const minimum=Number.isSafeInteger(offer.minimum_clp)&&offer.minimum_clp>0?'Compra mínima '+core.money(offer.minimum_clp):'';
 return [cap?'Tope '+cap:'Tope: revisa las condiciones',minimum,end?'Hasta el '+end:''].filter(Boolean).join(' · ');
}
// El tipo ya aparece arriba cuando la tarjeta no tiene categoría.
const cardFooter=card=>[card.tier?card.type:'',card.plan].filter(Boolean).join(' · ');
module.exports={plural,todayCount,mineCount,limits,cardFooter};
