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

test('actual application predicate with lifecycle loaded',()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const html=fs.readFileSync(__dirname+'/../site/index.html','utf8');
 assert.ok(html.includes('<script src="./lifecycle696.js"></script>'));
 const ctx=vm.createContext({});
 vm.runInContext(fs.readFileSync(__dirname+'/../site/lifecycle696.js','utf8'),ctx);
 for(const start of ['const date=','const applies='])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),ctx);
 ctx.offer={start:'2026-12-01',end:'2026-12-31',days:[4]};
 assert.equal(vm.runInContext("applies(offer,'2026-12-31')",ctx),true);
 assert.equal(vm.runInContext("applies(offer,'2027-01-01')",ctx),false);
 ctx.offer.conflict=true;
 assert.equal(vm.runInContext("applies(offer,'2026-12-31')",ctx),false);
 ctx.offer.conflict=false;
 ctx.offer.excluded_dates=['2026-12-31'];
 assert.equal(vm.runInContext("applies(offer,'2026-12-31')",ctx),false);
});
