'use strict';
const core=require('./core');
const life=require('./generated/lifecycle696');
const TYPES=['Crédito','Débito','Prepago'];
const NETWORKS=['','Visa','Mastercard','Otra'];
const TIERS=['','Classic','Gold','Platinum','Signature','Infinite','Black','Otra'];
const PLANS=['','Travel Platinum','Travel Black','Travel Infinite','Otro'];
const RULES=Object.freeze({
 'Crédito o débito Banco de Chile (incluye Banco Edwards)':{types:['Crédito','Débito']},
 'Crédito o débito Banco de Chile o Banco Edwards':{types:['Crédito','Débito']},
 'Crédito Banco de Chile':{types:['Crédito']},
 'Crédito o débito Visa Banco de Chile':{types:['Crédito','Débito'],network:'Visa'},
 'Crédito o débito Visa Infinite de Banco de Chile o Edwards':{types:['Crédito','Débito'],network:'Visa',tier:'Infinite'},
 'Crédito o débito Visa Infinite Banco de Chile':{types:['Crédito','Débito'],network:'Visa',tier:'Infinite'}
});
function key(c){return JSON.stringify([c.bank,c.type,c.network,c.tier,c.plan]);}
function cleanCards(rows,banks){
 const out=[],seen=new Set();
 if(!Array.isArray(rows))return out;
 for(const r of rows.slice(0,100)){
  if(!r||!banks.includes(r.bank)||!TYPES.includes(r.type))continue;
  if(!NETWORKS.includes(r.network)||!TIERS.includes(r.tier)||!PLANS.includes(r.plan))continue;
  if(r.bank!=='Banco de Chile'&&(r.network||r.tier||r.plan))continue;
  if(r.tier==='Infinite'&&r.network!=='Visa')continue;
  const c={bank:r.bank,type:r.type,network:r.network,tier:r.tier,plan:r.plan},id=key(c);
  if(seen.has(id)||out.length>=30)continue;
  seen.add(id);out.push(c);
 }
 return out;
}
function match(offer,card){
 if(offer.bank!==card.bank)return 'mismatch';
 if(!card.type)return 'unknown';
 if(offer.bank==='Banco de Chile'&&offer.reviewed69===true&&Object.prototype.hasOwnProperty.call(RULES,offer.card)){
  const r=RULES[offer.card];
  if(!r.types.includes(card.type)||r.network&&card.network&&card.network!=='Otra'&&r.network!==card.network||
     r.tier&&card.tier&&card.tier!=='Otra'&&r.tier!==card.tier)return 'mismatch';
  if(r.network&&(!card.network||card.network==='Otra')||r.tier&&(!card.tier||card.tier==='Otra'))return 'unknown';
  return 'match';
 }
 // Any unrecognized wording or restriction stays visible with the original conditions.
 const simple=core.norm(offer.card);
 if(/^(credito|debito|prepago)(?:(?: y | o |, |\/)(credito|debito|prepago))*$/.test(simple)){
  const words=simple.match(/credito|debito|prepago/g)||[];
  return words.includes(core.norm(card.type))?'unknown':'mismatch';
 }
 return 'unknown';
}
function matchesWallet(offer,banks,cards){
 if(!banks.includes(offer.bank))return false;
 const relevant=cards.filter(c=>c.bank===offer.bank);
 return !relevant.length||relevant.some(c=>match(offer,c)!=='mismatch');
}
function deck(cards,banks,star){
 const rows=[...cards,...banks.filter(b=>!cards.some(c=>c.bank===b)).map(bank=>({bank,type:'',network:'',tier:'',plan:''}))];
 if(star)rows.sort((a,b)=>Number(key(b)===star)-Number(key(a)===star));
 return rows;
}
function walletDeals(rows,c,today){
 return rows.filter(o=>core.eligible(o,today)&&core.availability(o,today).today&&match(o,c)!=='mismatch');
}
// Membership decks are directory entries, never inferred bank cards or proof of membership.
function programDeck(programs,selected,kind){
 const seen=new Set(), saved=[],available=[],ids=new Set(Array.isArray(selected)?selected:[]);
 for(const program of Array.isArray(programs)?programs:[]){
  if(!program||program.kind!==kind||typeof program.id!=='string'||!program.id.trim()||typeof program.name!=='string'||!program.name.trim()||typeof program.program!=='string'||!program.program.trim()||seen.has(program.id)||!core.safeURL(program.url)||
     !['portal','unconfirmed'].includes(program.status))continue;
  seen.add(program.id);
  (ids.has(program.id)?saved:available).push(program);
 }
 return {saved,available};
}
function cleanProgramIds(programs,selected){
 const valid=new Set(['municipal','telefonia'].flatMap(kind=>programDeck(programs,[],kind).available.map(p=>p.id)));
 return [...new Set((Array.isArray(selected)?selected:[]).filter(id=>valid.has(id)))];
}
function toggleProgram(programs,selected,id){
 const ids=cleanProgramIds(programs,selected);
 if(ids.includes(id))return ids.filter(value=>value!==id);
 return cleanProgramIds(programs,[...ids,id]);
}
function hasTokens(query,fields){
 const tokens=core.norm(query).split(/\s+/).filter(Boolean);
 const searchable=core.norm(fields.join(' '));
 return tokens.every(token=>searchable.includes(token));
}
// Municipal directories are grouped by explicit region, not inferred from names.
function programRegions(programs,query=''){
 const regions=['Región Metropolitana','Arica y Parinacota','Tarapacá','Antofagasta','Atacama','Coquimbo','Valparaíso','O’Higgins','Maule','Ñuble','Biobío','La Araucanía','Los Ríos','Los Lagos','Aysén','Magallanes'];
 const groups=new Map();
 for(const item of programDeck(programs,[],'municipal').available){
  if(!regions.includes(item.region))continue;
  if(!hasTokens(query,[item.name,item.region,item.program,item.region==='Región Metropolitana'?'Santiago RM':'Región']))continue;
  if(!groups.has(item.region))groups.set(item.region,[]);
  groups.get(item.region).push(item);
 }
 return regions.filter(region=>groups.has(region)).map(region=>({region,items:groups.get(region)}));
}
// The same filter drives both provider types; selected entries stay first.
function programDirectory(programs,selected,filters={}){
 const query=filters.query||'',kind=filters.kind||'all';
 const municipal=programDeck(programs,selected,'municipal');
 const telecom=programDeck(programs,selected,'telefonia');
 const rows=deck=>filters.onlySaved?deck.saved:[...deck.saved,...deck.available];
 const groups=kind==='all'||kind==='municipal'?programRegions(rows(municipal),query):[];
 const companies=kind==='all'||kind==='telefonia'?rows(telecom).filter(p=>hasTokens(query,[p.name,p.program,'telecomunicaciones telefonia'])):[];
 return {groups,companies,count:groups.reduce((sum,g)=>sum+g.items.length,0)+companies.length};
}
const OFFER_KINDS=['merchant','included','paid-addon','referral','service'];
const validOfferKind=item=>item.offerKind===undefined||OFFER_KINDS.includes(item.offerKind);
const isService=item=>item.offerKind!==undefined&&item.offerKind!=='merchant';
// These notices are intentionally not Benefit objects: no calendar-of-today,
// ranking, wallet compatibility, calculator or savings ledger integration.
// Todo se revisa cada 7 días, salvo los convenios de comunas y telefonía cuyo portal publica una
// fecha de término a más de dos meses de la revisión: esos admiten hasta 30 días. Los convenios
// municipales permanentes, sin término publicado, también admiten 30 días si la lectura lo indica.
const reviewWindow=item=>item.reviewDays===30&&item.programId&&Date.parse(item.end)-Date.parse(item.checked)>60*86400000?30:7;
function campaignNotices(items,date,programId=''){
 if(!life.valid(date))return [];
 const seen=new Set();
 return (Array.isArray(items)?items:[]).filter(item=>{
  if(!item||!validOfferKind(item)||item.scope!=='conditional'||!['announcement','verified'].includes(item.status)||typeof item.id!=='string'||seen.has(item.id)||
     (item.programId||'')!==programId||!core.safeURL(item.url)||!life.valid(item.start)||!life.valid(item.end)||!life.valid(item.checked)||
     item.start>item.end||item.checked>date||date>item.end||Date.parse(date)-Date.parse(item.checked)>reviewWindow(item)*86400000||
     Date.parse(item.start)-Date.parse(date)>7*86400000||
     !['name','provider','category','discount','windowLabel','requirement','terms'].every(k=>typeof item[k]==='string'&&item[k].trim()))return false;
  seen.add(item.id);return true;
 });
}
// Published directory entries without a documented ending date are not dated
// campaigns or Benefit objects; they cannot imply eligibility or current validity.
function programConvenios(items,date,programId){
 if(!life.valid(date)||typeof programId!=='string'||!programId.trim())return [];
 const seen=new Set();
 return (Array.isArray(items)?items:[]).filter(item=>{
  if(!item||!validOfferKind(item)||item.status!=='published'||item.programId!==programId||
     ['bank','card','discount','start','end','scope'].some(k=>Object.prototype.hasOwnProperty.call(item,k))||
     !['id','name','category','offerLabel','requirement','terms'].every(k=>typeof item[k]==='string'&&item[k].trim())||
     seen.has(item.id)||!core.safeURL(item.url)||!life.valid(item.checked)||
     item.checked>date||Date.parse(date)-Date.parse(item.checked)>(item.reviewDays===30?30:7)*86400000)return false;
  seen.add(item.id);return true;
 });
}
// Filter only validated records; commercial and service advantages remain separate.
function programBenefitView(campaigns,convenios,date,programId,category='',query=''){
 const dated=programId?campaignNotices(campaigns,date,programId):[];
 const published=programConvenios(convenios,date,programId);
 const all=[...dated,...published];
 const categories=[...new Set(all.map(item=>item.category))].sort((a,b)=>a.localeCompare(b,'es'));
 const matches=item=>(!category||category===item.category)&&hasTokens(query,[item.name,item.category,item.discount||item.offerLabel,item.requirement]);
 const d=dated.filter(matches),u=published.filter(matches);
 return {categories,total:all.length,count:d.length+u.length,dated:d.filter(item=>!isService(item)),undated:u.filter(item=>!isService(item)),datedServices:d.filter(isService),services:u.filter(isService)};
}
// Una sola línea para Inicio: la comuna o compañía guardada y cuántas fichas revisadas tiene.
function homeMembership(programs,selected,campaigns,convenios,date){
 const saved=['municipal','telefonia'].flatMap(kind=>programDeck(programs,selected,kind).saved);
 if(!saved.length)return {id:'',title:'Suma tu comuna',count:0};
 const count=saved.reduce((sum,p)=>sum+programBenefitView(campaigns,convenios,date,p.id).total,0);
 return {id:saved.length===1?saved[0].id:'',title:saved.length>2?'Tus tarjetas guardadas':saved.map(p=>p.name).join(' y '),count};
}
// Muestra corta de una tarjeta: un rubro distinto cada vez, primero lo que tiene fecha y sin repetir.
function programSample(view,limit){
 const groups=new Map();for(const x of [...view.dated,...view.undated,...view.datedServices,...view.services]){if(!groups.has(x.category))groups.set(x.category,[]);groups.get(x.category).push(x);}
 const out=[],lists=[...groups.values()];for(let i=0;out.length<limit&&lists.some(l=>i<l.length);i++)for(const l of lists)if(i<l.length&&out.length<limit)out.push(l[i]);
 return out;
}
module.exports={programSample,homeMembership,TYPES,NETWORKS,TIERS,PLANS,key,cleanCards,match,matchesWallet,deck,walletDeals,programDeck,cleanProgramIds,toggleProgram,programRegions,programDirectory,campaignNotices,programConvenios,programBenefitView};
