'use strict';
// Renovación de fichas ya revisadas: solo si la página oficial sigue mostrando la misma promoción.
// No cambia descuento, condiciones ni fecha de término; solo la fecha de revisión y su calendario de 7 días.
const life=require('./generated/lifecycle696');
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
const weekday=d=>new Date(d+'T12:00:00Z').getUTCDay();
const DAYS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const HOLIDAYS=new Set(['2026-12-25','2027-01-01','2027-03-26','2027-03-27','2027-05-01','2027-05-21','2027-06-21','2027-06-28','2027-07-16','2027-08-15','2027-09-18','2027-09-19','2027-10-11','2027-10-31','2027-11-01','2027-12-08','2027-12-25']);
// Identifica la ficha revisada. Si algo cambia en el catálogo, la renovación deja de aplicar.
const signature=o=>[o.id,o.bank,o.name,o.discount,o.card,o.end,(o.days||[]).join(''),o.url].map(norm).join('|');
function calendar(o,checked){
 const out=[];
 for(let i=0;i<=7;i++){const d=add(checked,i);if(d>=o.start&&d<=o.end&&!HOLIDAYS.has(d)&&!o.excluded_dates?.includes(d)&&(!o.days?.length||o.days.includes(weekday(d))))out.push(d)}
 return out;
}
function apply(o,today,entries){
 const r=entries?.[o.id];
 if(!r||!life.valid(today)||!life.valid(r.checked)||!life.valid(o.checked)||r.checked>today||r.checked<=o.checked||r.checked>o.end||r.signature!==signature(o))return o;
 // Sin inicio informado por el banco, «start» es la fecha de observación y avanza con cada revisión.
 const seen=o.commercial_start===null&&o.start===o.checked?{start:r.checked}:{};
 if(!Array.isArray(o.dates))return {...o,...seen,checked:r.checked};
 const dates=calendar(o,r.checked);
 return dates.length?{...o,...seen,dates,checked:r.checked}:o;
}
const entities={amp:'&',nbsp:' ',quot:'"',aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',lt:'<',gt:'>'};
function pageText(html){
 const meta=[...html.matchAll(/<meta\b[^>]*\bcontent=(?:"([^"]*)"|'([^']*)')[^>]*>/gi)].map(m=>m[1]??m[2]);
 return norm([html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1\s*>/gi,' ').replace(/<[^>]+>/g,' '),...meta].join(' ').replace(/&#(\d+);/g,(_,n)=>Number(n)<0x10ffff?String.fromCodePoint(Number(n)):' ').replace(/&([a-z]+);/gi,(m,n)=>entities[n.toLowerCase()]??m));
}
function endDates(text){
 const out=new Set(),put=(y,m,d)=>{const v=[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');if(life.valid(v))out.add(v)};
 for(const m of text.matchAll(/(\d{1,2})\s*(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s*(?:del?\s+)?(20\d\d)/g))put(m[3],(m[2]==='setiembre'?8:MONTHS.indexOf(m[2]))+1,m[1]);
 for(const m of text.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d)\b/g))put(m[3],m[2],m[1]);
 return out;
}
// Devuelve {ok,level|reason}. Ante cualquier duda, no renueva.
function verify(html,o){
 const text=pageText(String(html||'')),no=reason=>({ok:false,reason});
 if(text.length<200)return no('La página no entregó contenido suficiente');
 if(/(promocion|beneficio|campana)( ya)? (finalizad[ao]|terminad[ao]|expirad[ao]|no disponible|no vigente)|pagina no encontrada|no encontramos (la|esta) pagina/.test(text))return no('La página indica que terminó o no existe');
 const words=norm(o.name.split(/ — | – /)[0]).replace(/[^a-z0-9 ]/g,' ').split(' ').filter(w=>w.length>2);
 const plain=text.replace(/[^a-z0-9 ]/g,' ');
 if(words.length&&!words.every(w=>plain.includes(w)))return no('No aparece el nombre del comercio');
 const ends=endDates(text);
 if(!ends.has(o.end))return no(ends.size?'La fecha de término cambió o no coincide':'La página no muestra la fecha de término');
 const ours=Number(String(o.discount).match(/^\s*(?:hasta\s+)?(\d{1,3})\s*%/i)?.[1]);
 if(!ours)return no('Requiere revisión manual: no es un porcentaje');
 const shown=[...text.matchAll(/(\d{1,3})\s*%/g)].map(m=>Number(m[1]));
 if(shown.length&&!shown.includes(ours))return no('El porcentaje es distinto');
 const named=DAYS.map((d,i)=>[i,new RegExp('\\b'+d+'s?\\b').test(text)]).filter(x=>x[1]).map(x=>x[0]);
 if(o.days?.length&&o.days.length<7&&named.length&&!o.days.some(d=>named.includes(d)))return no('El día es distinto');
 return {ok:true,level:shown.length?'completa':'vigencia'};
}
// La beta abierta la ve cualquiera: solo lleva lo comprobado contra la página oficial, no lo confirmado a mano.
const publishable=(entries,open)=>open?Object.fromEntries(Object.entries(entries||{}).filter(([,r])=>r?.level!=='manual')):entries;
module.exports={publishable,signature,calendar,apply,pageText,endDates,verify,HOLIDAYS};
