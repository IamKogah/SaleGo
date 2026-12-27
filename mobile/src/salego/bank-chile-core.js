'use strict';
// Convierte la lista pública de beneficios de Banco de Chile en fichas de SaleGo.
// Solo porcentajes con fecha de término escrita por el banco. Lo que no está claro se dice o se descarta; nunca se supone.
const renewal=require('./renewal-core');
const API='https://sitiospublicos.bancochile.cl/api/content/spaces/personas/types/beneficios/entries';
const PAGE='https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/';
const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DAYS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const entities={amp:'&',nbsp:' ',quot:'"',lt:'<',gt:'>',aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',Aacute:'Á',Eacute:'É',Iacute:'Í',Oacute:'Ó',Uacute:'Ú',Ntilde:'Ñ'};
const plain=h=>String(h??'').replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(m,n)=>Number(n)<0x10ffff?String.fromCodePoint(Number(n)):' ').replace(/&([a-z]+);/gi,(m,n)=>entities[n]??' ').replace(/\s+/g,' ').trim();
const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
function dates(text){
 const out=[];
 for(const m of norm(text).matchAll(/(\d{1,2})\s*(?:de )?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s*(?:del? )?(?:ano )?(20\d\d)/g)){
  const d=m[3]+'-'+String(MONTHS.indexOf(m[2])+1).padStart(2,'0')+'-'+m[1].padStart(2,'0');if(valid(d))out.push(d);
 }
 return [...new Set(out)];
}
// «lunes a jueves», «martes y sábado», «todos los días». Con excepciones u ocasiones sueltas no decide.
function days(text){
 const t=norm(text);
 if(/excepto|salvo|menos|primer|ultimo|cada mes|quincena|\d+ de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/.test(t))return null;
 if(/todos los dias/.test(t))return [0,1,2,3,4,5,6];
 const name='(domingo|lunes|martes|miercoles|jueves|viernes|sabado)s?',out=new Set();
 const rest=t.replace(new RegExp(name+' a '+name,'g'),(m,a,b)=>{for(let i=DAYS.indexOf(a),n=0;n<7;i=(i+1)%7,n++){out.add(i);if(i===DAYS.indexOf(b))break}return ' '});
 for(const m of rest.matchAll(new RegExp('\\b'+name+'\\b','g')))out.add(DAYS.indexOf(m[1]));
 return out.size?[...out].sort((a,b)=>a-b):null;
}
const CATEGORIES={'restaurantes-y-bares':'Gastronomía','sabores-gourmet':'Gastronomía',cafeterias:'Gastronomía','comida-rapida':'Gastronomía','40-de-descuento-visa':'Gastronomía','50-de-descuento-visa-infinite':'Gastronomía',Delivery:'Delivery',Salud:'Salud',Belleza:'Belleza y bienestar',Deportes:'Deportes',Mascotas:'Mascotas',Viajes:'Viajes',Cine:'Panoramas','Entretención':'Panoramas','Música':'Panoramas'};
const small=new Set(['de','del','la','las','los','el','y','e','en','a']);
const title=v=>{const s=v.replace(/\s+/g,' ').trim();return s.length>4&&s===s.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]{4}/.test(s)?s.toLowerCase().split(' ').map((w,i)=>i&&small.has(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' '):s};
const sentence=v=>{const s=v.replace(/\s+/g,' ').replace(/[\s.]+$/,'').trim();return s?s.charAt(0).toUpperCase()+s.slice(1)+'.':''};
function places(html){
 const list=String(html??'').split(/<\/li>/i).map(plain).filter(Boolean),out=[];
 for(const row of list){const c=(row.split(';')[3]||'').replace(/[.]+$/,'').trim();if(/^[A-Za-zÁÉÍÓÚÑÜáéíóúñü' ]{3,30}$/.test(c)&&!/^vacio$/i.test(c)&&!/^regi[oó]n/i.test(c)){const n=title(c);if(!out.some(x=>norm(x)===norm(n)))out.push(n)}}
 return {count:list.length,names:out};
}
function convert(entry,today){
 const f=entry?.fields,m=entry?.meta,no=reason=>({ok:false,reason});
 if(!f||!m||typeof m.slug!=='string'||!/^[a-z0-9][a-z0-9-]{1,120}$/.test(m.slug))return no('sin dirección');
 if(m.private===true)return no('privada');
 const name=title(plain(f.Titulo));if(name.length<2||name.length>100)return no('sin nombre');
 const plans=Array.isArray(f.Planes)?f.Planes:Array.isArray(f.Planes?.fields)?f.Planes.fields:[],plan=plans.find(p=>p.Plan==='transversal');
 if(plans.length&&!plan)return no('solo para un plan');
 const main=norm(f['Tipo Beneficio']).replace(/;/g,' '),extract=plain(plan?.Condiciones||f.Extracto),terms=plain(f['Condiciones Comerciales']),body=plain(f.Descripcion),all=body+' '+terms;
 const pct=main.match(/^(hasta )?\s*(\d{1,2})\s*%/);
 if(!pct||!/dto|descuento/.test(main)||/dolares|abono|cashback|devoluc|puntos/.test(main))return no('no es un porcentaje directo');
 if(plan?.Valor&&!norm(plan.Valor).includes(pct[2]+'%'))return no('porcentaje contradictorio');
 const found=dates(f.Vigencia),written=found.length?found:dates(terms);
 if(!written.length)return no('sin fecha de término');
 const end=written.sort().at(-1);if(end<today)return no('terminada');
 const tail=dates(terms);if(found.length&&tail.length&&!tail.includes(end))return no('fechas contradictorias');
 // Inicio: solo si el banco lo escribe, por ejemplo «del 01 al 31 de enero de 2027» o «desde el 2 de enero de 2027».
 let start=today;const range=norm(f.Vigencia+' '+terms).match(/\bdel? (?:el )?(\d{1,2})(?: de (\w+))?(?: de (20\d\d))? (?:al|hasta el) (\d{1,2}) de (\w+)(?: del? (20\d\d))?/);
 if(range){const mo=MONTHS.indexOf(range[2]||range[5]),d=(range[3]||end.slice(0,4))+'-'+String(mo+1).padStart(2,'0')+'-'+range[1].padStart(2,'0');if(mo>=0&&valid(d)&&d>today&&d<=end)start=d}
 const allowed=Array.isArray(f['Tarjetas Permitidas'])?f['Tarjetas Permitidas']:[],q=norm(terms);
 if(!allowed.length)return no('sin tarjetas');
 const debit=allowed.some(x=>/debito|cuenta-fan/.test(x))&&!(/tarjetas? de credito/.test(q)&&!/debito/.test(q)),credit=allowed.some(x=>/-credito/.test(x));
 const visa=allowed.every(x=>/^visa/.test(x)||x==='All')||(/visa/.test(q)&&!/mastercard/.test(q)),infinite=allowed.every(x=>/infinite/.test(x));
 const card=(credit&&debit?'Crédito y débito':credit?'Crédito':'Débito')+(infinite?' Visa Infinite':visa?' Visa':'')+' de Banco de Chile y Banco Edwards';
 const text=norm(extract+' '+terms.slice(0,600)),online=/online|en linea|\.cl\b|pagina web/.test(norm(extract))||/compra online|forma online|y online/.test(q),store=/presencial/.test(text);
 const where=places(f.Sucursales),cap=norm(all).match(/tope[^$.]{0,50}(?:\.\s*)?\$ ?([\d.]{4,12})/),code=all.match(/(?:c[oó]digo|cup[oó]n(?: de (?:descuento|dto\.?))?)\s+([A-Z][A-Z0-9]{3,20})\b/)||all.match(/ingresando(?: el)?(?: c[oó]digo)?\s+([A-Z][A-Z0-9]{3,20})\b/);
 const digits=/6 primeros digitos/.test(norm(all)),uses=norm(all).match(/(\d{1,2}) usos? (mensual(?:es)?|semanal(?:es)?|diarios?) por cliente/),min=norm(all).match(/compras? (?:sobre|desde|superiores a|minima de) \$ ?([\d.]{4,12})/);
 const info=[
  sentence(extract),
  where.names.length?'En '+where.names.slice(0,5).join(', ')+(where.names.length>5?' y otras comunas':'')+'.':'',
  /presencial|online/.test(norm(extract))?'':online&&store?'Presencial y online.':online?'Online.':store?'Presencial.':'',
  cap?'Tope $'+cap[1].replace(/\.$/,'')+(/por mesa/.test(norm(all))?' por mesa':'')+'.':'Tope no informado en la ficha.',
  code?'Código '+code[1]+'.':digits?'En la compra online, el código son los 6 primeros dígitos de tu tarjeta.':/c[oó]digo|cup[oó]n/i.test(all)?'Puede pedir un código: revísalo en la ficha oficial.':'',
  min?'Compra mínima $'+min[1].replace(/\.$/,'')+'.':'',
  uses?uses[1]+' usos '+uses[2]+' por cliente.':'',
  /no acumulable/.test(norm(all))?'No acumulable.':'',
  /no incluye|excluye|excluid|no aplica/.test(norm(all))?'Tiene exclusiones: revísalas en la ficha oficial.':''
 ].filter(Boolean).join(' ');
 const extra=/adicional/.test(main+' '+norm(plan?.Bajada))?' adicional':/(2da|segunda) unidad/.test(norm(extract))?' en la segunda unidad':'';
 const week=days(extract),keywords=norm(f.Keywords)+' '+norm(name);
 const category=CATEGORIES[m.category_name]||(/ropa|vestuario|calzado|zapat|moda|joya/.test(keywords)?'Vestuario':/hogar|mueble|decora|cama/.test(keywords)?'Hogar':/auto|lubricentro|neumatic/.test(keywords)?'Automotriz':/farmacia/.test(keywords)?'Farmacias':'Compras');
 const offer={id:'bch-'+m.slug,name,bank:'Banco de Chile',category:/farmacia/.test(norm(name))?'Farmacias':category,discount:(pct[1]?'Hasta ':'')+pct[2]+'%'+extra,card,terms:info,url:PAGE+m.slug,start,end,checked:today,...(week?{days:week}:{day_unknown59:true}),...(code?{coupon_code:code[1]}:{}),...(online||store?{channels:[...(store?['presencial']:[]),...(online?['online']:[])]}:{}),reward_kind:'direct',manual696:true,...(start>today?{commercial_start:start}:{})};
 const near=week?renewal.calendar(offer,today):[];
 return {ok:true,offer:near.length?{...offer,dates:near,...(start>today?{}:{commercial_start:null})}:offer};
}
function build(entries,today){
 const rows=[],skipped={},ids=new Set();
 for(const e of entries){const r=convert(e,today);if(!r.ok)skipped[r.reason]=(skipped[r.reason]||0)+1;else if(!ids.has(r.offer.id)){ids.add(r.offer.id);rows.push(r.offer)}}
 return {rows,skipped};
}
const link=o=>o.url.replace(/\/$/,'');
// Une la lista leída con lo revisado a mano. Una ficha vigente revisada a mano siempre tiene prioridad.
function attach(data,file,core,today=core.day()){
 if(!file||!Array.isArray(file.entries)||!file.entries.length||!valid(file.reviewedOn))return data;
 const live=core.merged(data,today).filter(o=>o.bank==='Banco de Chile'&&core.eligible(o,today)),urls=new Set(live.map(link)),names=new Set(live.map(o=>norm(o.name)+'|'+norm(o.discount))),ids=new Set(data.base.map(o=>o.id));
 const extra=file.entries.filter(o=>o&&/^bch-[a-z0-9-]+$/.test(o.id)&&o.bank==='Banco de Chile'&&o.url===PAGE+o.id.slice(4)&&o.checked===file.reviewedOn&&valid(o.end)&&/^(Hasta )?\d{1,2}%/.test(o.discount)&&core.eligible(o,o.checked)&&!ids.has(o.id)&&!urls.has(link(o))&&!names.has(norm(o.name)+'|'+norm(o.discount)));
 return extra.length?{...data,base:[...data.base,...extra]}:data;
}
module.exports={API,PAGE,attach,norm,plain,dates,days,places,convert,build};
