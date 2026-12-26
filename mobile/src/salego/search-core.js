'use strict';
const core=require('./core');
const screen=require('./screens-core');
const wallet=require('./wallet-core');
const experience=require('./experience-core');
const tokens=q=>core.norm(q).split(/\s+/).filter(Boolean);
const match=(words,fields)=>{const haystack=core.norm(fields.filter(Boolean).join(' '));return words.every(w=>haystack.includes(w))};
function searchCatalog({rows,programs,campaigns,convenios,banks,cards,selected,today,query,mine=false}){
 const empty={bank:[],municipal:[],telefonia:[],programs:[],conditional:[]},words=tokens(query);
 if(!screen.validDate(today)||!words.length)return empty;
 const cleaned=wallet.cleanCards(cards,banks),saved=new Set(wallet.cleanProgramIds(programs,selected));
 const seenBank=new Set();
 const bank=rows.filter(o=>{
  if(!core.eligible(o,today)||seenBank.has(o.id)||(mine&&!wallet.matchesWallet(o,banks,cleaned)))return false;
  if(!match(words,[o.name,o.bank,o.category,screen.bucket(o.category),o.discount,o.card]))return false;
  seenBank.add(o.id);return true;
 }).sort((a,b)=>Number(core.availability(b,today).today)-Number(core.availability(a,today).today)||Number(wallet.matchesWallet(b,banks,cleaned))-Number(wallet.matchesWallet(a,banks,cleaned))||a.name.localeCompare(b.name,'es'));
 const out={...empty,bank};
 const allPrograms=['municipal','telefonia'].flatMap(kind=>{const deck=wallet.programDeck(programs,selected,kind);return mine?deck.saved:[...deck.saved,...deck.available]});
 for(const program of allPrograms){
  const labels=[program.name,program.program,program.region,program.kind==='municipal'?'comuna municipio tarjeta vecinal vecino':'telefonia telecomunicaciones compañía',program.region==='Región Metropolitana'?'Santiago RM':''];
  const isSaved=saved.has(program.id);
  if(match(words,labels))out.programs.push({program,saved:isSaved});
  const view=wallet.programBenefitView(campaigns,convenios,today,program.id);
  const seen=new Set();
  for(const item of [...view.dated,...view.undated,...view.datedServices,...view.services]){
   if(seen.has(item.id)||!match(words,[...labels,item.name,item.provider,item.category,screen.bucket(item.category),item.discount,item.offerLabel,item.requirement]))continue;
   seen.add(item.id);
   out[program.kind].push({program,item,saved:isSaved,key:experience.memberKey(program.id,item.id)});
  }
 }
 // Campaigns without a membership are neither ordinary bank benefits nor
 // confirmed eligibility for a user's wallet. Display in a separate section.
 if(!mine)out.conditional=wallet.campaignNotices(campaigns,today).filter(x=>match(words,[x.name,x.provider,x.category,x.discount,x.requirement]));
 return out;
}
const MAX_QUERIES=6,MAX_VIEWS=8;
function validQuery(value){
 if(typeof value!=='string')return '';
 const v=value.trim().replace(/\s+/g,' ');
 if(!v||v.length>60||/@|https?:|www\.|\d[\s.\-]*\d[\s.\-]*\d[\s.\-]*\d[\s.\-]*\d[\s.\-]*\d/i.test(v)||!/[a-záéíóúñü]/i.test(v))return '';
 return v;
}
function cleanHistory(value,rows){
 if(!value||value.enabled!==true)return {enabled:false,queries:[],views:[]};
 const ids=new Set(rows.map(o=>o.id)),queries=[],seen=new Set();
 for(const q of Array.isArray(value.queries)?value.queries:[]){
  const v=validQuery(q);if(!v||seen.has(core.norm(v)))continue;
  seen.add(core.norm(v));queries.push(v);if(queries.length===MAX_QUERIES)break;
 }
 return {enabled:true,queries,views:[...new Set((Array.isArray(value.views)?value.views:[]).filter(x=>typeof x==='string'&&ids.has(x)))].slice(0,MAX_VIEWS)};
}
function setHistory(history,enabled){return enabled?{...history,enabled:true}:{enabled:false,queries:[],views:[]}}
function rememberQuery(history,value){
 const q=validQuery(value);
 if(!history.enabled||!q)return history;
 return {...history,queries:[q,...history.queries.filter(x=>core.norm(x)!==core.norm(q))].slice(0,MAX_QUERIES)};
}
function rememberView(history,offer,today){
 if(!history.enabled||!core.eligible(offer,today))return history;
 return {...history,views:[offer.id,...history.views.filter(x=>x!==offer.id)].slice(0,MAX_VIEWS)};
}
function recentViews(history,rows,today){
 if(!history.enabled)return [];
 return history.views.map(id=>rows.find(o=>o.id===id)).filter(o=>o&&core.eligible(o,today));
}
// Share only the same reviewed public information displayed to the user.
function bankMessage(offer,today){
 if(!core.eligible(offer,today))return null;
 const restrictions=[core.capLabel(offer)?'Tope informado: '+core.capLabel(offer):'',screen.money(offer.minimum_clp)?'Compra mínima informada: '+core.money(offer.minimum_clp):''].filter(Boolean);
 return ['SaleGo · '+offer.name.trim(),offer.discount+' · '+offer.bank,'Tarjeta / pago: '+offer.card,(offer.commercial_start===null?'Inicio comercial no informado · revisión desde '+offer.start+' · fin publicado '+offer.end:'Vigencia informada: '+offer.start+' al '+offer.end),'Revisado: '+offer.checked,'Calendario: '+core.availability(offer,today).label,...restrictions,'Consulta días, condiciones, cupos y elegibilidad en la fuente oficial:',offer.url].join('\n');
}
function memberMessage(item,program,today){
 const dated=item&&Object.prototype.hasOwnProperty.call(item,'discount');
 if(!item||!screen.validDate(today))return null;
 const valid=dated?wallet.campaignNotices([item],today,program?.id||''):program?wallet.programConvenios([item],today,program.id):[];
 if(!valid.length)return null;
 const type=item.offerKind==='paid-addon'?'Suscripción adicional de pago':item.offerKind==='included'?'Según plan contratado':item.offerKind==='referral'?'Referidos':item.offerKind==='service'?'Ventaja de servicio':'Convenio con requisitos';
 return ['SaleGo · '+item.name,(program?.name||item.provider||'Convenio')+' · '+(dated?item.discount:item.offerLabel),type,'Requisito: '+item.requirement,dated?(item.status==='announcement'?'Anuncio · fecha publicada: ':'Fecha publicada: ')+item.start+' al '+item.end:'Sin fecha final publicada; confirma vigencia.','Revisado: '+item.checked,'No confirma elegibilidad, disponibilidad ni cupos. Consulta la fuente oficial:',item.url].join('\n');
}
module.exports={searchCatalog,cleanHistory,setHistory,rememberQuery,rememberView,recentViews,bankMessage,memberMessage};
