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

test('campaign control denies access and counts exclusive states',()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const html=fs.readFileSync(__dirname+'/../site/index.html','utf8');
 const ctx=vm.createContext({admin64:{allowed:false}});
 vm.runInContext(html.split('\n').find(x=>x.startsWith('function campaignControl696(')),ctx);
 assert.equal(ctx.campaignControl696(),'');
 ctx.admin64.allowed=true;
 ctx.lifecycle696=l;ctx.today=()=> '2026-12-31';ctx.E=String;
 ctx.disputed693=o=>o.conflict===true;
 ctx.offers=[{...o,bank:'Test'},{...o,bank:'Test',start:'2027-01-01',end:'2027-01-31'},{...o,bank:'Test',conflict:true}];
 const output=ctx.campaignControl696();
 assert.match(output,/Vigentes 0 · Por vencer 1 · Futuras 1 · Vencidas 0 · En revisión 1/);
});
test('service worker precaches and handles offline lifecycle script',async()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const handlers={},assets=[];let cachedKey;
 const cache={addAll:async a=>assets.push(...a),match:async k=>{cachedKey=k;return new Response('cached engine')}};
 const ctx=vm.createContext({URL,Response,Headers,caches:{open:async()=>cache},fetch:async()=>{throw Error('offline')},self:{addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>{},registration:{scope:'https://example.org/SaleGo/'}}});
 vm.runInContext(fs.readFileSync(__dirname+'/../site/sw.js','utf8'),ctx);
 let promise;handlers.install({waitUntil:p=>promise=p});await promise;
 assert.ok(assets.includes('./lifecycle696.js'));
 handlers.fetch({request:{url:'https://example.org/SaleGo/lifecycle696.js',method:'GET'},respondWith:p=>promise=p});
 const response=await promise;
 assert.equal(cachedKey,'https://example.org/SaleGo/lifecycle696.js');
 assert.equal(response.headers.get('X-SaleGo-Cache'),'offline');
 assert.equal(await response.text(),'cached engine');
});

test('purchase window remains independent of later redemption and cashback',()=>{
 const december={start:'2026-12-01',end:'2026-12-31',redemption_end:'2027-02-28',cashback_date:'2027-01-11',travel_end:'2027-03-31'};
 assert.equal(l.inWindow(december,'2026-12-31'),true);
 for(const day of ['2027-01-01','2027-01-11','2027-02-28'])assert.equal(l.classify(december,day),'expired');
 const january={start:'2027-01-01',end:'2027-01-31',enrollment_start:'2026-12-14',enrollment_end:'2026-12-20'};
 assert.equal(l.classify(january,'2026-12-15'),'future');
 assert.equal(l.inWindow(january,'2027-01-01'),true);
});

test('favorites retain history, alerts and comparison respect campaign dates',()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const html=fs.readFileSync(__dirname+'/../site/index.html','utf8');
 const day='2026-12-31',future='2027-01-01';
 const offers=[{...o,id:'last'},{...o,id:'past',end:'2026-12-30'},
  {...o,id:'next',start:future,end:'2027-01-31'},{...o,id:'hold',status:'pending'}]
  .map(row=>({...row,name:row.id}));
 const ctx=vm.createContext({offers,lifecycle696:l,today:()=>day,fmt:String,
  state:{q:''},norm:String,periodRange:()=>[day,day],eligible:()=>true,searchScore:()=>1,
  fav:new Set(offers.map(x=>x.id)),planEligible692:()=>true,alertRead:new Set(),
  alertPrefs:{favorites:true},ruleText:()=>'',compare:{day},compareEstimate:()=>({})});
 for(const prefix of ['const date=','const applies=','function next(','function disputed693(',
  'function status(','function compareRows('])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(prefix)),ctx);
 for(const [start,end] of [['function filtered(','const percent='],['function alertItems(','function updateAlertBadge(']])
  vm.runInContext(html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start))),ctx);
 const saved=ctx.filtered(true);
 assert.equal(saved.length,4);
 const labels=Object.fromEntries(saved.map(({o,n})=>[o.id,ctx.status(o,n)]));
 assert.equal(labels.past,'Vencido');
 assert.match(labels.next,/Programado/);
 assert.equal(labels.hold,'Vigencia por confirmar');
 assert.deepEqual(new Set(ctx.alertItems().map(x=>x.id)),new Set(['last']));
 assert.deepEqual(Array.from(ctx.compareRows(),x=>x.o.id),['last']);
 ctx.compare.day=future;
 assert.deepEqual(Array.from(ctx.compareRows(),x=>x.o.id),['next']);
});
