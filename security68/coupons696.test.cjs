const test=require('node:test'),assert=require('node:assert/strict');
const l=require('../site/lifecycle696.js');
const {offers,ctx,research,html}=require('../scripts/january696.cjs');
const pool=offers.filter(o=>o.coupon_group), day='2026-12-15';
test('one absolute monthly count across merchants and card variants, isolated by issuer',()=>{
 const [a,b]=pool;
 assert.equal(l.couponState(a,day,{}).used,null);
 const once=l.recordCoupon(a,day,{},1);
 assert.deepEqual(l.recordCoupon(b,day,once,1),once);
 const twice=l.recordCoupon(b,day,once,2);
 assert.equal(Object.keys(twice).length,1);
 for(const row of pool)assert.ok(l.couponState(row,day,twice).exhausted);
 assert.equal(l.couponState({...a,bank:'Scotiabank'},day,twice).used,null);
 assert.equal(l.couponState(a,'2027-01-01',twice).used,null);
 assert.deepEqual(l.recordCoupon(a,day,twice,null),{});
 for(const n of [3,-1,1.5,'2'])assert.equal(l.recordCoupon(a,day,twice,n),null);
 assert.equal(l.recordCoupon(a,'2027-01-01',twice,0),null);
 assert.ok(!html.split('const syncKeys61=')[1].split('\n')[0].includes('coupon-uses696'));
});
test('verified Justo variants preserve channels, cap uncertainty and calendar limits',()=>{
 assert.equal(pool.length,10);
 assert.equal(pool.filter(o=>o.cap_scope===null).length,8);
 assert.equal(pool.filter(o=>o.cap_scope==='order').length,2);
 for(const o of pool){
  const src=research.find(x=>x.merchant===o.name&&x.bank===o.bank);
  assert.equal(src.status,'verified');
  assert.equal(o.coupon_code,'BCHJUSTO26');
  assert.ok(src.code_required.includes(o.coupon_code));
  assert.equal(o.usage_limit,2);
  assert.equal(o.cap_clp,8000);
  assert.equal(o.discount,o.name.startsWith('Sushi Ryge')?'25%':'30%');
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
