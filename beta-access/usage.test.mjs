import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {record,company,overview,count,today} from './usage.mjs';
import {mobile,publicWeb} from './mobile-api.mjs';
import {dashboard} from './company-admin.mjs';
const DAY=86400000;
function setup(t,skip=[]){
 const raw=new DatabaseSync(':memory:');t.after(()=>raw.close());
 for(const n of ['memberships','admin','business','usage'].filter(n=>!skip.includes(n)))raw.exec(readFileSync(new URL('./'+n+'.sql',import.meta.url),'utf8'));
 const db={batch:async l=>l.map(s=>s.run()),prepare:q=>({bind(...a){const s=raw.prepare(q);return {first:()=>s.get(...a)??null,all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})}}})};
 for(const [o,name] of [['A','Café A'],['B','Tienda B']]){
  raw.prepare("INSERT INTO business_profiles VALUES(?,?,?,?,'d','c','e','p','',1)").run(o,'id'+o,'rut'+o,name);
  raw.prepare("INSERT INTO memberships(owner,audience,plan,ref,state,until_ms) VALUES(?,'business','business',?,'trial',?)").run(o,'ref'+o,Date.now()+DAY);
  raw.prepare("INSERT INTO promotions VALUES(?,?,?,?,20,'Almuerzo\nTope','Santiago','2025-01-01','2099-01-01','published',1)").run('p'+o,o,'ref'+o,name);
 }
 return {raw,db};
}
test('Counters accept only the fixed vocabulary and live promotions',async t=>{
 const {raw,db}=setup(t);
 assert.equal(await record(db,{events:[{k:'visit',t:'new',n:1},{k:'screen',t:'Inicio',n:3},{k:'promo',t:'pA',n:2},{k:'promo',t:'missing',n:2}]}),true);
 for(const e of [{k:'screen',t:'ana@example.com',n:1},{k:'other',t:'x',n:1},{k:'__proto__',t:'x',n:1},{k:'visit',t:'new',n:2},{k:'screen',t:'Inicio',n:51},{k:'screen',t:'Inicio',n:-1},{k:'code',t:'pA',n:1},{k:'promo',t:"x' OR 1",n:1},null])assert.equal(await record(db,{events:[e]}),false,JSON.stringify(e));
 assert.deepEqual(raw.prepare('SELECT kind,target,n FROM usage_daily ORDER BY kind').all().map(r=>Object.values(r)),[['promo','pA',2],['request','all',1],['screen','Inicio',3],['visit','new',1]]);
 raw.prepare("UPDATE usage_daily SET n=15000 WHERE kind='request'").run();
 await record(db,{events:[{k:'screen',t:'Inicio',n:3}]});
 assert.equal(raw.prepare("SELECT n FROM usage_daily WHERE kind='screen'").get().n,3);
});
test('A company sees only its own totals, never customers',async t=>{
 const {raw,db}=setup(t);
 await record(db,{events:[{k:'promo',t:'pA',n:5},{k:'promo',t:'pB',n:9}]});await count(db,'code','pA');
 raw.prepare("INSERT INTO promo_activity VALUES('pA','secret-viewer',0,NULL,NULL,?)").run(Date.now());
 raw.prepare("INSERT INTO promo_activity VALUES('pB','other-viewer',0,NULL,NULL,?)").run(Date.now());
 const a=await company(db,'A');
 assert.deepEqual([a.company,a.totals],['Café A',{views:5,codes:1,redeemed:1}]);
 assert.equal(a.days.length,30);assert.deepEqual(a.days.at(-1),{day:today(),views:5,redeemed:1});
 assert.deepEqual(a.promotions.map(p=>p.id),['pA']);assert.doesNotMatch(JSON.stringify(a),/viewer|Tienda|pB/);
 assert.deepEqual(await company(db,'nobody'),{company:null});
});
test('Only the administration panel receives the general overview',async t=>{
 const {db}=setup(t);
 await record(db,{events:[{k:'visit',t:'new',n:1},{k:'device',t:'phone',n:1},{k:'bank',t:'Bci',n:4},{k:'promo',t:'pB',n:9}]});
 const {usage:u}=await (await dashboard(db,'admin',today())).json();
 assert.deepEqual([u.today,u.week,u.month,u.fresh,u.phone,u.computer],[1,1,1,1,1,0]);
 assert.deepEqual(u.banks,[['Bci',4]]);assert.deepEqual(u.companies[0],{name:'Tienda B',views:9,codes:0,redeemed:0});
 const old=setup(t,['usage']);assert.equal(await overview(old.db),null);await count(old.db,'code','pA');
});
test('Browsers may call only from the public web and stats need a session',async t=>{
 const {db}=setup(t),env={SALEGO_DB:db,BETA_SESSION_KEY:'x'};
 const call=(path,init)=>mobile(new Request('https://x.test/mobile/v1/'+path,init),env);
 const pre=await call('stats',{method:'OPTIONS',headers:{origin:publicWeb}});
 assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),publicWeb);assert.equal(pre.headers.get('access-control-allow-credentials'),null);
 const bad=await call('stats',{method:'OPTIONS',headers:{origin:'https://evil.test'}});assert.equal(bad.status,403);assert.equal(bad.headers.get('access-control-allow-origin'),null);
 assert.equal((await call('stats')).status,401);
 const ok=await call('usage',{method:'POST',headers:{origin:publicWeb,'content-type':'application/json'},body:'{"events":[{"k":"visit","t":"back","n":1}]}'});
 assert.equal(ok.status,200);assert.equal((await call('usage')).status,405);
});
