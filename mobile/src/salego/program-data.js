'use strict';
// Une los convenios de comunas y telefonía con la revisión más reciente de sus portales oficiales.
const programs=require('./programs.json'),oldCampaigns=require('./program-campaigns.json'),oldConvenios=require('./program-convenios.json');
const review=require('./programs-2026-12-27.json');
const second=require('./programs-2026-12-27-b.json');
const again=new Set([...review.rechecked,...second.rechecked]);
const refresh=x=>({...x,...(again.has(x.id)?{checked:review.reviewedOn}:{}),...(review.corrected[x.id]||{})});
// El directorio lleva la fecha en que se leyó su portal.
const read=new Set(['san-pedro-de-la-paz','san-bernardo','renca','penalolen','puerto-montt','talagante','las-condes','providencia','nunoa','huechuraba','lo-barnechea','la-florida','la-reina','la-cisterna','puente-alto','coquimbo','osorno','mundo','gtd','telsur','claro','entel','wom','virgin-mobile']);
// La segunda lectura guarda cada fila compacta: clave, rubro, comercio, beneficio, condiciones, ruta y término propio.
const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
const rows=second.groups.flatMap(g=>g.items.map(([key,category,name,offer,terms,path,own])=>{
 const base={id:`${g.programId}-27b-${key.toLowerCase()}`,programId:g.programId,category,name,requirement:g.requirement,url:g.url.replace('%s',path||key).replace('%c',path||''),checked:second.reviewedOn};
 if(!g.end)return {...base,offerLabel:offer,terms:[terms,'Sin fecha de término publicada; confirma antes de ir.'].filter(Boolean).join(' '),status:'published',...(g.reviewDays===30?{reviewDays:30}:{})};
 const end=own||g.end;
 return {...base,provider:g.provider,discount:offer,start:second.reviewedOn,end,windowLabel:'Hasta '+end.split('-').reverse().join('/'),terms:[terms,g.tail].filter(Boolean).join(' ')||'Consulta el detalle en el portal oficial.',scope:'conditional',status:'verified',...(days(second.reviewedOn,end)>60?{reviewDays:30}:{})};
}));
module.exports={programs:programs.map(p=>read.has(p.id)?{...p,checked:review.reviewedOn}:p),campaigns:[...oldCampaigns.map(refresh),...review.campaigns,...rows.filter(x=>x.end)],convenios:[...oldConvenios.map(refresh),...review.convenios,...rows.filter(x=>!x.end)]};
