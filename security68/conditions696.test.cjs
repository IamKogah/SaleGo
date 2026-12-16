const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {ctx,html,offers,research,holds}=require('../scripts/january696.cjs');
const l=ctx.lifecycle696;
const rules=require('../scripts/conditions696.cjs').conditions(research);
test('enrollment, stay, redemption and cashback do not imply purchase eligibility',()=>{
 const jumbo=rules.find(r=>r.merchant==='Jumbo');
 assert.equal(l.classify(jumbo,'2026-12-16'),'future');
 assert.equal(l.classify(jumbo,'2027-02-01'),'expired');
 assert.ok(l.block(jumbo));
 const stay=rules.find(r=>r.windows?.stay);
 assert.equal(l.inWindow(stay,'2027-01-05'),false);
 for(const role of ['redemption','cashback','stay','enrollment']){
  const x={start:'2027-01-01',end:'2027-01-31'};
  assert.equal(l.classify({...x,windows:{[role]:x}},x.start),'quarantine');
  assert.equal(l.inWindow({...x,windows:{purchase:x,[role]:{end:'2027-02-14'}}},'2027-02-14'),false);
 }
});
test('rates require one exact product and channel and never stack',()=>{
 const x=rules.find(o=>o.rates);
 assert.equal(l.rateFor(x,'Accesorios y seguridad','online'),25);
 assert.equal(l.rateFor(x,'Bicicletas ADO, scooters NIU y carritos Navee','presencial'),20);
 assert.equal(l.rateFor(x,'Polisport','online'),null);
 const v={rates:[{product:'A',channel:'online',percent:20},{product:'A',channel:'presencial',percent:10}]};
 assert.equal(l.rateFor(v,'A','presencial'),10);
 assert.equal(l.rateFor(v,'A','online'),20);
 assert.equal(l.rateFor(v,'A',''),null);
 v.rates.push(v.rates[0]);
 assert.equal(l.rateFor(v,'A','online'),null);
 assert.ok(l.block(v));
});
test('unknown caps and shared limits do not produce an automatic estimate',()=>{
 const out={};
 Object.assign(ctx,{state:{cap:'',amount:20000,rate:40,fixed:0,calcId:''},offers,
  $:id=>out[id]??={},norm:s=>s.toLowerCase(),clp:String,today:()=> '2026-12-15'});
 for(const prefix of ['function calc(','function assistantEstimate(','function estimate63('])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(prefix)),ctx);
 ctx.calc();
 assert.equal(out.calcSaved.textContent,'—');
 for(const cap_scope of ['account','card','holder','mesa']){
  const o={cap_scope,cap_clp:15000,terms:'40% de descuento'};
  assert.ok(l.block(o));
  assert.ok(ctx.assistantEstimate(o,50000));
  assert.equal(ctx.estimate63(o,50000),null);
 }
 assert.equal(new Set(['account','card','holder','mesa'].map(cap_scope=>l.capLabel({cap_clp:50000,cap_scope,cap_period:'daily'}))).size,4);
 assert.ok(l.block({terms:'Sin tope confirmado'}));
 assert.ok(l.block({cap_period:'monthly',cap_clp:100000,reviewed_58:true}));
});
test('review-only campaigns cannot leak into staging',()=>{
 const banks=offers.reduce((c,o)=>{c[o.bank]=(c[o.bank]||0)+1;return c},{});
 assert.equal(banks['Banco de Chile'],118);
 assert.equal(banks['Itaú'],80);
 assert.ok(!offers.some(o=>holds[o.id]||!o.manual696&&['Santander','Banco Falabella','Scotiabank'].includes(o.bank)));
 assert.ok(!offers.some(o=>/survip|transprint|melt pizzas/i.test(o.name)));
 const conflicted=research.filter(o=>o.restrictions.includes('AMEX For Foodies')||o.merchant.startsWith('Melt Pizzas'));
 assert.ok(conflicted.length>=7);
 assert.ok(conflicted.every(o=>o.status!=='verified'));
});
