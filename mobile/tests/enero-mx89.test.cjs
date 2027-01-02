'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const c=require('../src/salego/core'),{dataset}=require('../src/salego/catalog-data'),batch=require('../src/salego/offers-2027-01-02.json');
const T='2027-01-02',by=Object.fromEntries(c.merged(dataset,T).map(o=>[o.id,o]));
test('MX-89 las promociones de enero entran completas y solo valen en sus fechas',()=>{
 assert.equal(batch.entries.length,9);
 for(const o of batch.entries){
  assert.ok(by[o.id]&&c.eligible(by[o.id],T),o.id);assert.equal(c.eligible({...by[o.id],checked:'2027-01-31'},'2027-02-01'),false);
  assert.ok(o.evidence.every(u=>/^https:\/\/www\.(rutpay|scotiabankchile|scotiarewards|tenpo)\.cl\//.test(u)));
  for(const d of o.dates||[])assert.ok(o.days.includes(new Date(d+'T12:00Z').getUTCDay()),o.id+' '+d);
 }
 const on=(id,d)=>c.availability(by['mob70-ene27-'+id],d).today;
 assert.equal(on('scotiabank-shell','2027-01-07'),true);assert.equal(on('scotiabank-shell','2027-01-06'),false);
 assert.equal(on('scotiabank-copec','2027-01-06'),true);assert.equal(on('rutpay-copec','2027-01-05'),true);
 assert.equal(on('rutpay-ahumada','2027-01-08'),true);assert.equal(on('rutpay-ahumada','2027-01-07'),false);assert.equal(on('rutpay-cinepolis',T),true);
});
test('MX-89 una promoción terminada no tapa la del mes siguiente, una vigente sí',()=>{
 const {withMobileOffers}=require('../src/salego/catalog-data'),o=batch.entries[0],snap=end=>({base:[{...o,id:'x',end}],itau:[],tenpo:[]}),one={...batch,entries:[o]};
 assert.equal(withMobileOffers(snap('2026-12-31'),one).base.length,2);assert.equal(withMobileOffers(snap('2027-01-31'),one).base.length,1);
});
