'use strict';
// Textos visibles de MX-29. Solo formatea datos existentes; nunca inventa topes ni fechas.
const core=require('./core');
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DAYS=['dom','lun','mar','mié','jue','vie','sáb'];
const isDate=value=>/^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(value||'');
// 26 dic. El año aparece solo si es distinto al de hoy.
const date=(value,today=core.day())=>isDate(value)?Number(value.slice(8))+' '+MONTHS[Number(value.slice(5,7))-1].slice(0,3)+(value.slice(0,4)===today.slice(0,4)?'':' '+value.slice(0,4)):'';
const longDate=(value,today=core.day())=>isDate(value)?(value===today?'Hoy, ':DAYS[new Date(value+'T12:00:00Z').getUTCDay()]+' ')+date(value,today):'';
const monthName=value=>MONTHS[Number(value.slice(5,7))-1]+' '+value.slice(0,4);
// Semanas de lunes a domingo; '' en los espacios vacíos.
function monthGrid(month){
 const first=new Date(month+'-01T12:00:00Z'),lead=(first.getUTCDay()+6)%7,total=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
 const cells=[...Array(lead).fill(''),...Array.from({length:total},(_,i)=>month+'-'+String(i+1).padStart(2,'0'))];
 while(cells.length%7)cells.push('');
 return Array.from({length:cells.length/7},(_,i)=>cells.slice(i*7,i*7+7));
}
// 1500000 -> 1.500.000 mientras se escribe.
const groupDigits=value=>String(value||'').replace(/\D/g,'').replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+$)/g,'.');
const todayCount=n=>n>0?plural(n,'descuento para hoy','descuentos para hoy'):'Sin descuentos confirmados para hoy';
const mineCount=n=>n>0?plural(n,'es de tus bancos.','son de tus bancos.'):'Hoy no hay descuentos confirmados de tus bancos.';
function limits(offer){
 const cap=core.capText(offer),end=date(offer.end);
 const minimum=Number.isSafeInteger(offer.minimum_clp)&&offer.minimum_clp>0?'Compra mínima '+core.money(offer.minimum_clp):'';
 return [cap?(cap==='Sin tope'?cap:'Tope '+cap):'Tope no informado',minimum,end?'Hasta el '+end:''].filter(Boolean).join(' · ');
}
// El tipo ya aparece arriba cuando la tarjeta no tiene categoría.
const cardFooter=card=>[card.tier?card.type:'',card.plan].filter(Boolean).join(' · ');
// Aviso cuando el catálogo está casi vacío, por ejemplo al cambiar el mes. No promete fechas ni cantidades.
const catalogNotice=total=>total>=60?null:{title:total?'Estamos actualizando los descuentos':'Los descuentos se están renovando',text:'Muchas promociones terminaron. Las nuevas aparecen aquí apenas las confirmamos en la página oficial de cada banco.'};
const MOODS=[{id:'bien',label:'Me gustó'},{id:'regular',label:'Más o menos'},{id:'perdido',label:'Me perdí'}];
const opinion=(mood,note)=>['Mi opinión de la beta de SaleGo',MOODS.find(m=>m.id===mood)?.label,String(note||'').trim()].filter(Boolean).join('\n');
const opinionMail=(address,mood,note)=>'mailto:'+address+'?subject='+encodeURIComponent('Opinión de la beta de SaleGo')+'&body='+encodeURIComponent(opinion(mood,note));
// Aviso de un descuento que no se pudo usar. Solo lleva los datos públicos de la ficha y el motivo elegido.
const PROBLEMS=[{id:'rechazado',label:'No me lo aplicaron'},{id:'terminado',label:'Ya terminó'},{id:'distinto',label:'Era distinto'}];
const problem=(offer,reason,today)=>['Un descuento de SaleGo no funcionó','Comercio: '+String(offer.name).trim(),'Banco: '+offer.bank,'Descuento: '+offer.discount,'Tarjeta que pedía: '+offer.card,'Fecha del aviso: '+today,'Ficha: '+offer.id,'Fuente: '+offer.url,'Motivo: '+(PROBLEMS.find(x=>x.id===reason)?.label||''),'¿Qué te dijeron? '].join('\n');
const problemMail=(address,offer,reason,today)=>'mailto:'+address+'?subject='+encodeURIComponent('No funcionó: '+String(offer.name).trim()+' con '+offer.bank)+'&body='+encodeURIComponent(problem(offer,reason,today));
// Qué campo falta o está mal, en palabras de la persona.
const amount=v=>/^\d{1,10}$/.test(String(v??'').trim());
const dateProblem=(value,today)=>!isDate(value)?'Elige una fecha.':value>today?'La fecha no puede ser futura.':'';
const clean=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v));
const purchaseProblems=(input,today)=>clean({name:String(input.name||'').trim()?'':'Escribe dónde compraste.',date:dateProblem(input.date,today),paid:amount(input.paid)?'':'Escribe cuánto pagaste.',saved:amount(input.saved)?'':'Escribe cuánto ahorraste. Si no ahorraste, pon 0.'});
const incomeProblems=(input,today)=>clean({name:String(input.name||'').trim()?'':'Escribe de dónde viene, por ejemplo Sueldo.',amount:amount(input.amount)&&Number(input.amount)>0?'':'Escribe un monto mayor que cero.',date:dateProblem(input.date,today)});
module.exports={PROBLEMS,problem,problemMail,purchaseProblems,incomeProblems,opinionMail,catalogNotice,MOODS,opinion,date,longDate,monthName,monthGrid,groupDigits,plural,todayCount,mineCount,limits,cardFooter};
