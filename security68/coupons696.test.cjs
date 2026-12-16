const test=require('node:test'),assert=require('node:assert/strict');
const l=require('../site/lifecycle696.js');
const {offers,ctx,research,html}=require('../scripts/january696.cjs');
const pool=offers.filter(o=>o.coupon_group), day='2026-12-15';
test('only listed restaurants have a monthly counter across cards and branches',()=>{
 const listed=pool.filter(o=>o.usage_scope==='customer_restaurant');
 assert.equal(new Set(listed.map(o=>o.coupon_restaurant)).size,12);
 const [a]=listed;
 const legacy={[JSON.stringify([a.bank,a.coupon_group])]:{month:'2026-12',used:2}};
 assert.equal(l.couponState(a,day,legacy).used,null);
 const twice=l.recordCoupon(a,day,{},2);
 assert.ok(l.couponState({...a,id:'branch',card:'other'},day,twice).exhausted);
 for(const row of listed.slice(1))assert.equal(l.couponState(row,day,twice).used,null);
 for(const id of [15,16,285]){
  const o=pool.find(x=>x.id==='multi696-'+id);
  assert.equal(o.usage_scope,null);
  assert.equal(l.couponState(o,day,twice),null);
  assert.equal(l.recordCoupon(o,day,twice,1),null);
 }
 assert.equal(l.couponState({...a,bank:'Scotiabank'},day,twice).used,null);
 assert.equal(l.couponState(a,'2027-01-01',twice).used,null);
 assert.deepEqual(l.recordCoupon(a,day,twice,null),{});
 for(const n of [3,-1,1.5,'2'])assert.equal(l.recordCoupon(a,day,twice,n),null);
 assert.equal(l.recordCoupon(a,'2027-01-01',twice,0),null);
 assert.ok(!html.split('const syncKeys61=')[1].split('\n')[0].includes('coupon-uses696'));
});
test('verified Justo variants preserve channels, cap uncertainty and calendar limits',()=>{
 assert.equal(pool.length,15);
 assert.equal(pool.filter(o=>o.cap_scope===null).length,15);
 assert.equal(pool.filter(o=>o.cap_scope==='order').length,0);
 for(const o of pool){
  const src=research.find(x=>x.merchant===o.name&&x.bank===o.bank);
  assert.equal(src.status,'verified');
  assert.equal(o.coupon_code,'BCHJUSTO26');
  assert.ok(src.code_required.includes(o.coupon_code));
  assert.equal(o.usage_limit,2);
  assert.equal(o.cap_clp,8000);
  assert.equal(o.discount,/^(Sushi Ryge|Pizzería Roma)/.test(o.name)?'25%':'30%');
  assert.equal(o.commercial_start,null);
  assert.deepEqual(o.channels,['online']);
  assert.ok(l.block(o));
  assert.equal(ctx.next(o,'2026-12-23','2027-01-31'),null);
 }
 for(const id of ['chile69-local-burger-visa','multi696-187','multi696-189']){
  const o=offers.find(x=>x.id===id);
  assert.equal(l.couponState(o,day,{}),null);
 }
});
test('shared coupons do not trigger availability alerts',()=>{
 const vm=require('node:vm');
 Object.assign(ctx,{offers:pool,today:()=>day,alertPrefs:{today:true,expiry:true,favorites:true,newOffers:true},
  alertNew:pool.map(o=>({id:o.id,day})),fav:new Set(pool.map(o=>o.id)),alertRead:new Set()});
 vm.runInContext(html.slice(html.indexOf('function alertItems('),html.indexOf('function updateAlertBadge(')),ctx);
 assert.equal(ctx.alertItems().length,0);
});
test('new direct purchases remain channel-specific, manual and within verification dates',()=>{
 const [farmex,mandala,gourmet]=[230,326,327].map(id=>offers.find(o=>o.id==='multi696-'+id));
 for(const row of [farmex,mandala,gourmet]){
  assert.ok(l.block(row));
  assert.equal(row.cap_clp,null);
  assert.equal(row.commercial_start,null);
  assert.equal(ctx.next(row,'2026-12-23','2027-01-31'),null);
 }
 assert.deepEqual(farmex.channels,['online']);
 assert.match(farmex.terms,/CHILE10.*CHILE15/);
 assert.deepEqual(mandala.channels,['presencial']);
 assert.deepEqual(mandala.hours,[{start:'17:00',end:'22:00'}]);
 assert.ok(!mandala.dates.includes('2026-12-20'));
 assert.deepEqual(gourmet.channels,['online']);
 assert.equal(gourmet.end,'2026-12-31');
});
