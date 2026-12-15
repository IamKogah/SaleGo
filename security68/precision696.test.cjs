const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {ctx,html,offers,research}=require('../scripts/january696.cjs');
ctx.norm=s=>s.toLowerCase();
for(const start of ['const percent=','function hourMatches(','function reviewedEstimate('])
 vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),ctx);

const additions=offers.filter(o=>o.id.startsWith('itau696-'));
test('Itaú offers match the bank evidence and monthly balances are mandatory',()=>{
 assert.equal(additions.length,10);
 for(const o of additions){
  const r=research.find(x=>x.bank===o.bank&&x.sources[0].url===o.url);
  assert.equal(r.status,'verified');
  assert.deepEqual(r.conflicts,[]);
  for(const key of ['start','end','days','channels','checked','discount','cap_clp'])
   assert.deepEqual(o[key]??null,r[key]);
  if(o.id==='itau696-vina-santa-cruz'){
   assert.deepEqual(o.card_products,['Legend','Black','Signature','Blue']);
   assert.match(o.card,/sin giro comercial/);
   assert.equal(ctx.reviewedEstimate(o,30000,{name:o.name,confirmLegend:true,card:'Crédito',
    product:'Blue',channel:'online',day:'2027-01-05'}).reason,'Tope no confirmado');
   continue;
  }
  assert.match(r.cap_period,/^por (cliente )?titular y mes$/);
  assert.equal(o.cap_period,'monthly');
  assert.equal(o.cap_scope,'holder');
  const c={name:o.name,channel:'presencial',day:ctx.next(o,'2027-01-01','2027-01-31'),
   card:'Crédito',product:o.products_by_type?'Blue':o.card_products[0],confirmLegend:true,monthly:'1200'};
  const estimate=patch=>ctx.reviewedEstimate(o,30000,{...c,...patch}).saving;
  assert.equal(estimate({}),1200);
  for(const patch of [{monthly:''},{monthly:o.cap_clp+1},{confirmLegend:false},
    {channel:'online'},{card:'Prepago'},{day:'2027-03-01'}])assert.equal(estimate(patch),undefined);
 }
});

test('credit products, debit eligibility and separate Otto campaigns',()=>{
 const estimate=(id,card,product)=>{
  const o=additions.find(x=>x.id==='itau696-'+id);
  return ctx.reviewedEstimate(o,10000,{name:o.name,card,product,channel:'presencial',
   confirmLegend:true,monthly:10000,day:ctx.next(o,'2027-01-01','2027-01-31')}).saving;
 };
 for(const product of ['Blue','Gold','Platinum'])assert.equal(estimate('fuente-peruana','Crédito',product),3000);
 for(const product of ['','Business','Legend','Rappi Card','Condell'])assert.equal(estimate('fuente-peruana','Crédito',product),undefined);
 assert.equal(estimate('fuente-peruana','Débito',''),3000);
 assert.equal(estimate('fuente-peruana','Débito','Condell'),undefined);
 for(const product of ['Black','Legend'])assert.equal(estimate('otto-cafe','Crédito',product),4000);
 assert.equal(estimate('otto-cafe','Débito','Black'),undefined);
 assert.equal(estimate('otto-cafe','Crédito','Business'),undefined);
 assert.equal(offers.find(o=>o.url.endsWith('/martes-gourmet/ottos/')).end,'2026-12-31');
});

test('ongoing offers never turn missing dates or caps into unlimited benefits',()=>{
 const rows=offers.filter(o=>o.commercial_start===null&&o.checked==='2026-12-15');
 assert.equal(rows.length,17);
 for(const o of rows){
  assert.ok(ctx.applies(o,o.dates[0]));
  assert.equal(ctx.applies(o,'2026-12-14'),false);
  assert.equal(ctx.applies({...o,dates:undefined},o.dates[0]),false);
  assert.equal(ctx.applies({...o,dates:['2027-01-08']},'2027-01-08'),false);
  if(o.cap_clp){
   assert.equal(o.cap_scope,'mesa');
   assert.equal(o.cap_clp,50000);
   continue;
  }
  assert.equal(o.cap_clp,undefined);
  assert.match(o.terms,/Tope( y mínimo)? no informado/);
 }
});

test('Itaú enforces product boundaries and calendar exclusions',()=>{
 for(const [slug,products] of [['agape-restobar-legend',['Legend']],['viceverza-2',['Black','Signature']],
  ['nikkei-419-2',['Black','Signature']],['cantina-montt-2',['Black','Signature']]]){
  const o=additions.find(x=>x.id==='itau696-'+slug);
  assert.deepEqual(o.card_products,products);
  assert.deepEqual(o.card_types,['Crédito']);
  assert.equal(o.cap_clp,100000);
  const day=ctx.next(o,'2027-01-01','2027-01-31');
  for(const product of ['Legend','Blue','Signature','Black']){
   const result=ctx.reviewedEstimate(o,10000,{day,card:'Crédito',product,channel:'presencial',
    confirmLegend:true,name:o.name,monthly:8000});
   assert.equal(result.saving,products.includes(product)?4000:undefined);
  }
 }
 const cantina=additions.find(x=>x.name==='Cantina Montt');
 assert.equal(ctx.applies(cantina,'2026-12-31'),false);
 assert.equal(ctx.applies(cantina,'2027-01-07'),true);
 const hotel=research.find(x=>x.merchant.startsWith('Refugia Chiloé'));
 assert.equal(hotel.days,null);
 assert.ok(!offers.some(o=>o.url===hotel.sources[0].url));
});
