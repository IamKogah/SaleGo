const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
const start=source.indexOf('let catalogFlight68=null;'),end=source.indexOf('\nrefresh();',start);
assert.ok(start>=0&&end>start);
const code=source.slice(start,end);
function fixture(responses={},saved=null){
 const requests=[],writes=[],alerts=[],listeners={},timers=new Map();
 let id=0;
 const row=id=>({id,checked:'2026-12-14'});
 const defaults={'./digital70.json':[],'./ofertas.json':[row('base')],'./itau_expansion.json':[row('itau')],'./tenpo_59.json':[row('tenpo')],'./estado.json':{date:'2026-12-14',pending:0,sources:{}}};
 const ctx={today:()=>'2026-12-18',stored:null,offers:[],centralDate:'',syncMode:'loading',syncInfo:'',location:{protocol:'https:'},AbortController,window:{addEventListener:(k,fn)=>listeners[k]=fn},setTimeout:(fn,delay)=>{timers.set(++id,{fn,delay});return id},clearTimeout:id=>timers.delete(id),valid:a=>Array.isArray(a)&&a.every(o=>o&&typeof o.id==='string')&&new Set(a.map(o=>o.id)).size===a.length,mergePrecision:(a,b)=>[...a,...b],mergeTenpo59:(a,b)=>[...a,...b],load:()=>saved,save:(k,v)=>{writes.push([k,v]);return true},alertRememberCatalog:a=>alerts.push(a),freshness:()=> 'status',render:()=>{},fetch:async(url,opts)=>{requests.push(url);const v=Object.hasOwn(responses,url)?responses[url]:defaults[url];if(v instanceof Error)throw v;const r=typeof v==='function'?await v(opts):v;return {ok:r?.ok!==false,headers:{get:()=>r?.offline?'offline':null},json:async()=>r?.rows??r}}};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,row,requests,writes,alerts,listeners,timers,run:()=>vm.runInContext('refresh()',ctx)};
}
test('Fresh complete response saves merged catalog and updates alerts once',async()=>{const x=fixture();await x.run();assert.equal(x.ctx.syncMode,'live');assert.equal(x.ctx.offers.length,3);assert.equal(x.writes.length,1);assert.equal(x.writes[0][1].complete,true);assert.equal(x.alerts.length,1);assert.equal(x.timers.size,0)});
test('Failed supplement preserves previous valid snapshot and suppresses alerts',async()=>{const cache={offers:[{id:'saved'}],date:'2026-12-13'};const x=fixture({'./itau_expansion.json':new Error('network')},cache);await x.run();assert.equal(x.ctx.syncMode,'cached');assert.equal(x.ctx.offers,cache.offers);assert.equal(x.writes.length,0);assert.equal(x.alerts.length,0)});
test('Offline supplement is not treated as fresh',async()=>{const x=fixture({'./tenpo_59.json':{offline:true,rows:[{id:'old'}]}});await x.run();assert.equal(x.ctx.syncMode,'cached');assert.equal(x.ctx.offers.length,3);assert.equal(x.writes.length,0);assert.equal(x.alerts.length,0)});
test('First visit with missing supplement shows partial data only',async()=>{const x=fixture({'./tenpo_59.json':{ok:false}});await x.run();assert.equal(x.ctx.syncMode,'cached');assert.equal(x.ctx.offers.length,2);assert.equal(x.writes.length,0);assert.equal(x.alerts.length,0)});
test('Empty or invalid base does not overwrite saved catalog',async()=>{for(const base of [[],[null],{ok:false}]){const cache={offers:[{id:'saved'}]};const x=fixture({'./ofertas.json':base},cache);await x.run();assert.equal(x.ctx.offers,cache.offers);assert.equal(x.ctx.syncMode,'cached');assert.equal(x.writes.length,0)}});
test('Failed base without saved copy preserves valid in-memory offers',async()=>{const x=fixture({'./ofertas.json':new Error('offline')});x.ctx.offers=[x.row('memory')];await x.run();assert.equal(x.ctx.syncMode,'cached');assert.equal(x.ctx.offers[0].id,'memory')});
test('Refresh is single flight and respects manual catalog imports',async()=>{let resolve;const pending=new Promise(r=>resolve=r);const x=fixture({'./ofertas.json':()=>pending});const a=x.run(),b=x.run();assert.equal(a,b);x.ctx.stored=[x.row('manual')];x.ctx.offers=x.ctx.stored;x.ctx.syncMode='manual';resolve([x.row('base')]);await a;assert.equal(x.ctx.syncMode,'manual');assert.equal(x.ctx.offers[0].id,'manual');assert.equal(x.writes.length,0);assert.equal(x.alerts.length,0)});
test('Reconnect refreshes degraded catalog but does not refresh manual catalog',async()=>{const responses={'./tenpo_59.json':new Error('offline')};const x=fixture(responses);await x.run();assert.equal(x.ctx.syncMode,'cached');delete responses['./tenpo_59.json'];x.listeners.online();await x.run();assert.equal(x.ctx.syncMode,'live');const count=x.requests.length;x.ctx.stored=[x.row('manual')];x.listeners.online();await x.run();assert.equal(x.requests.length,count)});
test('Supplement may legitimately be empty',async()=>{const x=fixture({'./tenpo_59.json':[],'./itau_expansion.json':[]});await x.run();assert.equal(x.ctx.syncMode,'live');assert.equal(x.ctx.offers.length,1);assert.equal(x.writes.length,1)});
test('A saved complete snapshot is usable during a slow refresh, with no alert or write',async()=>{
 let release;
 const cache={complete:true,offers:[{id:'previous'}]};
 const x=fixture({'./ofertas.json':()=>new Promise(resolve=>{release=resolve})},cache);
 const run=x.run();
 assert.equal(x.ctx.syncMode,'cached');
 assert.equal(x.ctx.offers,cache.offers);
 assert.deepEqual(x.alerts,[]);assert.deepEqual(x.writes,[]);
 release([x.row('current')]);await run;
 assert.equal(x.ctx.syncMode,'live');assert.equal(x.ctx.offers[0].id,'current');
 assert.equal(x.writes.length,1);assert.equal(x.alerts.length,1);
});
test('Preview remains ephemeral, never replaces a manual import or emits alerts',async()=>{
 for(const manual of [false,true]){
  let release;
  const x=fixture({'./tenpo_59.json':()=>new Promise(resolve=>{release=resolve})},{complete:true,offers:[null]});
  const run=x.run();
  await new Promise(resolve=>setImmediate(resolve));
  const preview=[...x.timers.values()].find(t=>t.delay===350);
  assert.ok(preview);
  if(manual){x.ctx.stored=[x.row('manual')];x.ctx.offers=x.ctx.stored;x.ctx.syncMode='manual'}
  preview.fn();
  assert.equal(x.ctx.offers[0].id,manual?'manual':'base');
  assert.equal(x.ctx.syncMode,manual?'manual':'partial');
  assert.equal(x.writes.length+x.alerts.length,0);
  release([x.row('late')]);await run;
  assert.equal(x.ctx.syncMode,manual?'manual':'live');
  assert.equal(x.writes.length,manual?0:1);
 }
});

test('Digital supplement includes reviewed rows only during validity',async()=>{
 const batch=require('../site/digital70.json');
 const x=fixture({'./digital70.json':batch});
 await x.run();
 assert.equal(x.ctx.offers.length,3+batch.length);
 assert.equal(x.ctx.syncMode,'live');
 x.ctx.today=()=>'2027-01-01';
 await x.run();
 assert.equal(x.ctx.offers.length,3);
});
test('Missing digital supplement preserves the complete offline snapshot',async()=>{
 const saved={complete:true,offers:[{id:'previous'}]};
 const x=fixture({'./digital70.json':new Error('offline')},saved);
 await x.run();
 assert.equal(x.ctx.offers,saved.offers);
 assert.equal(x.writes.length+x.alerts.length,0);
});
test('An unrelated catalog cannot replace the retail supplement',async()=>{
 const x=fixture({'./digital70.json':[{id:'other'}]});
 await x.run();
 assert.equal(x.ctx.syncMode,'cached');
 assert.equal(x.writes.length+x.alerts.length,0);
 assert.ok(!x.ctx.offers.some(o=>o.id==='other'));
});
