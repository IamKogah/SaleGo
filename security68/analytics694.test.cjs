const test=require('node:test'),assert=require('node:assert/strict');
const {check,aggregate}=require('../site/analytics694.js');
const day='2026-12-15';
const a={v:1,key:'a'.repeat(32),kind:'test',start:'2026-11-01',cut:day,days:['2026-11-01','2026-11-02','2026-11-08','2026-12-01'],counts:{favorite:1,plus:1,'offer:example':3}};
const b={...a,key:'b'.repeat(32),days:[day],counts:{empty:1}};
const run=(...rows)=>aggregate(rows,'test',day);
test('exact cohort dates, complete followup only and deduplication',()=>{
 const r=run(a,b,a);
 assert.deepEqual(r.active,[1,1,2]);assert.equal(r.newToday,1);
 assert.equal(r.unique,2);assert.equal(r.plus,1);assert.equal(r.counts.get('offer:example'),3);
 assert.deepEqual(r.retention.map(x=>[x.eligible,x.returned]),[[1,1],[1,1],[1,1]]);
 assert.equal(r.trend.at(-1)[1],1);
 const lost=run({...a,days:[a.start]});
 assert.deepEqual(lost.retention.map(x=>x.returned),[0,0,0]);
 assert.equal(run({...a,cut:'2026-12-01'}).retention[2].eligible,0);
});
test('rolling windows are inclusive, no summing of daily users',()=>{
 const rows=['2026-11-15','2026-11-16','2026-12-08','2026-12-09',day].map((d,i)=>({...a,key:String(i).repeat(32),days:[d]}));
 assert.deepEqual(run(...rows).active,[1,2,4]);
 assert.equal(run().unique,0);
});
test('newer snapshot replaces older one in either order, conflicting batches fail',()=>{
 const old={...a,days:[a.start],cut:a.start,counts:{}};
 for(const pair of [[a,old],[old,a]])assert.equal(run(...pair).counts.get('favorite'),1);
 assert.throws(()=>run(a,{...a,counts:{empty:1}}));
 assert.throws(()=>run(a,{...a,kind:'beta'}));
 assert.throws(()=>aggregate([a],'beta',day));
});
test('reject private fields, invalid keys, dates, counts and expired samples',()=>{
 for(const patch of [{email:'x'},{key:'x'},{days:[day,day]},{cut:'2026-12-16'},{days:['2026-11-31']},{start:'2026-01-01'},{counts:{query:1}},{counts:{'offer:<b>':1}},{counts:{favorite:0}},{counts:{empty:true}},{counts:{empty:Infinity}},{counts:{empty:1},days:[]}]){
  assert.equal(check({...a,...patch},day),false);
 }
});
test('analytics remains local, per profile, excluded from cloud, push and backups',()=>{
 const html=require('node:fs').readFileSync(__dirname+'/../site/index.html','utf8');
 for(const marker of ['privateKeys60=new Set(','const accountLocalKeys60='])assert.ok(html.split(marker)[1].split('\n')[0].includes("'beta694'"));
 for(const marker of ['const syncKeys61=','function pushPayload62('])assert.ok(!html.split(marker)[1].split('\n')[0].includes('beta694'));
 assert.doesNotMatch(require('node:fs').readFileSync(__dirname+'/../site/analytics694.js','utf8'),/fetch\(|sendBeacon|XMLHttpRequest|\.email\b|\.uid\b/);
});
test('activation uses existing detail views once per consenting profile',()=>{
 const several={...a,counts:{'offer:first':2,'offer:second':3}};
 assert.equal(run(several,several,b).activated,1);
 assert.equal(run(b).activated,0);
});
