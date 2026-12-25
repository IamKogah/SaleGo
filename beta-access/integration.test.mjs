import test from 'node:test';
import assert from 'node:assert/strict';
import integration,{current} from './integration.mjs';
test('Santiago calendar, expiry, missing dates and seven-day limit',()=>{
 const row={checked:'2026-12-10',start:'2026-12-01',end:'2026-12-17'};
 const rows=[row,{...row,checked:'2026-12-09'},{...row,checked:'2026-12-18'},{...row,end:'2026-12-16'},{...row,end:null},{...row,checked:'2026-12-32'}];
 assert.deepEqual(current(rows,new Date('2026-12-18T02:59:00Z')),[row]);
 assert.deepEqual(current(rows.slice(0,1),new Date('2026-12-18T03:00:00Z')),[]);
});
test('no anonymous reads from integration binding',async()=>{
 const origin='https://example.invalid';
 let reads=0;
 const env={BETA_ORIGIN:origin,GITHUB_CLIENT_ID:'fixture',GITHUB_CLIENT_SECRET:'fixture',BETA_SESSION_KEY:'a'.repeat(43),BETA_ALLOWED_GITHUB_IDS:'123',ASSETS:{fetch(){reads++}}};
 for(const path of ['/','/members/account','/members/feed','/ofertas.json','/sw.js','/version.json','/brand/home-burger.webp','/brand/home-market.webp','/brand/home-pizza.webp']){
  assert.equal((await integration.fetch(new Request(origin+path),env)).status,401);
 }
 assert.equal(reads,0);
});

import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
const read=path=>readFileSync(new URL('../site'+path,import.meta.url));
const rows=['ofertas','itau_expansion','tenpo_59'].flatMap(f=>JSON.parse(read('/'+f+'.json')));
const lookup=id=>rows.find(o=>o.id===id);
const at=(o,date)=>current([o],new Date(date+'T15:00:00Z')).length;
test('MI10: dates do not extend to the end date, next month or another variant',()=>{
 assert.equal(new Set(rows.map(o=>o.id)).size,624);
 const papa=lookup('multi696-221'),marley=lookup('chile69-marley-coffee');
 assert.equal(at(papa,'2026-12-20'),1);
 for(const [row,d] of [[papa,27],[marley,22],[marley,29]]){
   const date='2026-12-'+d;
   assert.equal(at({...row,checked:date,start:date},date),0);
 }
 const jan=rows.filter(o=>o.end>='2027-01-01' && o.dates?.length && o.dates.every(d=>d<'2027-01-01'));
 assert.equal(jan.length,69);
 for(const o of jan) assert.equal(at({...o,checked:'2027-01-01',start:'2027-01-01'},'2027-01-01'),0);
 const last={start:'2026-12-22',checked:'2026-12-22',end:'2026-12-26',days:[1,2,3,4]};
 assert.equal(at(last,'2026-12-24'),1);
 assert.equal(at(last,'2026-12-25'),0);
 assert.equal(at({...last,checked:'2026-12-31',end:'2026-12-31',excluded_dates:['2026-12-31']},'2026-12-31'),0);
});
test('MI10: disputed scopes, conditional redemption and cashback never become direct offers',()=>{
 for(const id of ['chile69-marathon-zapatillas-20dto','multi696-248','itau-ficha-be47c90c36becb79979c']){
   assert.ok(lookup(id));
   const row={id,start:'2026-12-20',end:'2026-12-31',checked:'2026-12-20'};
   assert.equal(at(row,'2026-12-23'),0);
   assert.equal(at({...row,checked:'2026-12-30'},'2026-12-30'),0);
 }
 assert.equal(at({name:'Jumbo',bank:'Scotiabank',reward_kind:'cashback',start:'2027-01-01',checked:'2027-01-01',end:'2027-01-31'},'2027-01-01'),0);
 assert.equal(lookup('tenpo59-jumbo-prime').bank,'Tenpo');
 assert.equal(at(lookup('tenpo59-jumbo-prime'),'2026-12-17'),0);
});
test('private release proof checks all pinned bytes and rejects revoked sessions and aliases',async()=>{
 const origin='https://beta.example.test',key=Buffer.alloc(32,1);
 const data='123.'+(Math.floor(Date.now()/1000)+300);
 const Cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
 let corrupt=false,reads=0;
 const env={BETA_ORIGIN:origin,GITHUB_CLIENT_ID:'demo',GITHUB_CLIENT_SECRET:'demo',BETA_SESSION_KEY:key.toString('base64url'),BETA_ALLOWED_GITHUB_IDS:'123',
 ASSETS:{fetch(req){
   assert.ok(!req.headers.has('cookie'));
   reads++;
   const path=new URL(req.url).pathname;
   return new Response(corrupt&&path==='/health68.js'?'old':read(path==='/'?'/index.html':path));
 }}};
 const check=(path='/release-check.json',cookie=Cookie)=>integration.fetch(new Request(origin+path,{headers:{Cookie:cookie}}),env);
 assert.equal((await check(undefined,'')).status,401);
 for(const path of ['/firebase-config.json','/push-config.json','/sw.js','/%6ffertas.json'])assert.equal((await check(path)).status,404);
 assert.equal(reads,0);
 const res=await check();
 assert.match(res.headers.get('cache-control'),/no-store/);
 assert.deepEqual(await res.json(),{ok:true,build:'7.0.0-planes.2',checked:39,mismatches:[]});
 corrupt=true;
 const bad=await check();
 assert.equal(bad.status,503);
 assert.deepEqual((await bad.json()).mismatches,['/health68.js']);
 env.BETA_ALLOWED_GITHUB_IDS='456';
 assert.equal((await check()).status,401);
 assert.equal(reads,2 * 39);
});
