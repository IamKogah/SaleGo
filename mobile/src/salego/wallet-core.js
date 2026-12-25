'use strict';
const core=require('./core');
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
module.exports={TYPES,NETWORKS,TIERS,PLANS,key,cleanCards,match,matchesWallet,deck,walletDeals};
