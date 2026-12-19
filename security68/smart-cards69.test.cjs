const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(html.split('// BEGIN SMART CARDS 69')[1].split('// END SMART CARDS 69')[0],sandbox);
const {cleanCards69:clean,matchCard69:match}=sandbox;
const card={bank:'Banco de Chile',type:'Crédito',network:'Visa',tier:'Infinite',plan:'Travel Black'};
const profile=(...cards)=>({cards,hide:true});
const offer=(text,more={})=>({bank:'Banco de Chile',reviewed69:true,card:text,...more});
const visa='Crédito o débito Visa Banco de Chile',infinite='Crédito o débito Visa Infinite Banco de Chile';
test('explicit Visa match',()=>assert.equal(match(offer(visa),profile(card)),'match'));
test('Mastercard incompatible with Visa',()=>assert.equal(match(offer(visa),profile({...card,network:'Mastercard',tier:'Black'})),'mismatch'));
test('unknown network stays unknown',()=>assert.equal(match(offer(visa),profile({...card,network:'',tier:''})),'unknown'));
test('Travel Infinite is not Visa Infinite',()=>assert.equal(match(offer(infinite),profile({...card,tier:'',plan:'Travel Infinite'})),'unknown'));
test('Visa Infinite explicit tier even if another plan',()=>assert.equal(match(offer(infinite),profile(card)),'match'));
test('wrong type',()=>assert.equal(match(offer('Crédito Banco de Chile'),profile({...card,type:'Débito'})),'mismatch'));
test('generic wording stays unknown',()=>assert.equal(match(offer('Tarjetas Banco de Chile o Banco Edwards'),profile(card)),'unknown'));
test('unreviewed and other bank are unknown',()=>{assert.equal(match(offer(visa,{reviewed69:false}),profile(card)),'unknown');assert.equal(match(offer(visa,{bank:'Bci'}),profile(card)),'unknown')});
test('one matching card sufficient; unknown not hidden',()=>{assert.equal(match(offer(visa),profile({...card,network:'Mastercard',tier:'Black'},card)),'match');assert.equal(match(offer(visa),profile({...card,network:'Mastercard',tier:'Black'},{...card,network:'',tier:''})),'unknown')});
test('strict local schema strips arbitrary fields and duplicates',()=>{const p=clean(profile({...card,number:'123',cvv:'999'},card));assert.equal(p.cards.length,1);assert.equal(p.cards[0].number,undefined);assert.equal(p.cards[0].cvv,undefined)});
test('invalid Infinite on non Visa is rejected; empty filter disabled',()=>{const p=clean(profile({...card,network:'Mastercard'}));assert.equal(p.cards.length,0);assert.equal(p.hide,false)});
test('profile account isolation and deletion hooks; no new cloud or push key',()=>{
 for(const marker of ['privateKeys60=new Set([','const accountLocalKeys60=[']){
  const keys=html.split(marker)[1].split(']')[0].split(',').map(k=>k.trim());
  for(const key of ["'wallet-order'","'smart-cards69'"])assert.ok(keys.includes(key),marker+key);
 }
 assert.ok(html.includes("save('smart-cards69',"));assert.ok(!html.includes("persist('smart-cards69'"));for(const marker of ['const syncKeys61=','function pushPayload62(']){const line=html.split(marker)[1].split('\n')[0];assert.ok(!line.includes('smart-cards69'))}});
test('local filter and detail integration',()=>{assert.ok(html.includes('&&cardVisible69(o)'));assert.ok(html.includes('+smartCardsPanel69()'));assert.ok(html.includes('${cardNote69(o)}'));assert.ok(html.includes("matchCard69(o,p)!=='mismatch'"))});

test('other network not inferred as mismatch',()=>assert.equal(match(offer(visa),profile({...card,network:'Otra',tier:''})),'unknown'));

test('banking plan eligibility fails closed and is account-local',()=>{
 const ctx={mine:new Set(['Banco de Chile']),load:()=> 'oceano'};
 vm.createContext(ctx);
 for(const name of ['bankingPlan692','planEligible692']){
  const line=html.split('function '+name+'(')[1].split('\n')[0];
  vm.runInContext('function '+name+'('+line,ctx);
 }
 const o={bank:'Banco de Chile',required_plan:'oceano'};
 assert.equal(ctx.planEligible692(o),true);
 assert.equal(ctx.planEligible692({...o,bank:'Bci'}),false);
 assert.equal(ctx.planEligible692({...o,banking_plan:'oceano'}),false);
 assert.equal(ctx.planEligible692({...o,required_plan:null}),false);
 ctx.load=()=> 'unknown';assert.equal(ctx.planEligible692(o),false);
 ctx.load=()=> 'oceano';ctx.mine.clear();assert.equal(ctx.planEligible692(o),false);
 assert.equal(ctx.planEligible692({bank:'Bci'}),true);
 for(const marker of ['privateKeys60=new Set(','const accountLocalKeys60='])assert.ok(html.split(marker)[1].split('\n')[0].includes("'banking-plan692'"));
 for(const marker of ['const syncKeys61=','function pushPayload62('])assert.ok(!html.split(marker)[1].split('\n')[0].includes('banking-plan692'));
});
test('La Sociedad requires Visa Infinite for credit and debit',()=>{
 const row=require('../site/ofertas.json').find(o=>o.id==='chile69-la-sociedad-50visa');
 assert.equal(row.cap_scope,'mesa');
 assert.equal(row.cap_clp,65000);
 for(const type of ['Crédito','Débito']){
  assert.equal(match(row,profile({...card,type})),'match');
  assert.equal(match(row,profile({...card,type,tier:'Gold'})),'mismatch');
 }
});
