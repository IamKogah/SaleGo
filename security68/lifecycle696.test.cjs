const test=require('node:test');
const assert=require('node:assert/strict');
const l=require('../site/lifecycle696.js');
const o={start:'2026-12-01',end:'2026-12-31'};
test('Santiago midnight rollover',()=>{
 assert.equal(l.today(new Date('2027-01-01T02:59:59Z')),'2026-12-31');
 assert.equal(l.today(new Date('2027-01-01T03:00:00Z')),'2027-01-01');
 assert.equal(l.classify(o,'2026-12-31'),'expiring');
 assert.equal(l.classify(o,'2027-01-01'),'expired');
});
test('inclusive start and warning threshold',()=>{
 assert.equal(l.classify(o,'2026-11-30'),'future');
 assert.equal(l.classify(o,'2026-12-01'),'active');
 assert.equal(l.classify(o,'2026-12-23'),'active');
 assert.equal(l.classify(o,'2026-12-24'),'expiring');
});
test('invalid or conflicting terms fail closed',()=>{
 for(const x of [{...o,end:null},{...o,end:'2026-02-30'},{...o,start:'2027-01-01'},{...o,conflict:true},{...o,status:'pending'},{...o,status:'contradictory'}]){
 assert.equal(l.classify(x,'2026-12-15'),'quarantine');
 assert.equal(l.inWindow(x,'2026-12-15'),false);
 }
});
test('future campaign not active',()=>{
 const jan={start:'2027-01-01',end:'2027-01-31'};
 assert.equal(l.inWindow(jan,'2026-12-31'),false);
 assert.equal(l.inWindow(jan,'2027-01-01'),true);
});
test('winter Santiago offset',()=>{
 assert.equal(l.today(new Date('2027-07-01T03:59:59Z')),'2027-06-30');
 assert.equal(l.today(new Date('2027-07-01T04:00:00Z')),'2027-07-01');
});
