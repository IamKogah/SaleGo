import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,createHmac} from 'node:crypto';
import companies,{companyOrigin as origin} from './companies-worker.mjs';
import {configuration,updatePanel} from './launch-companies.mjs';

function setup(t){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 for(const name of ['memberships','admin','admin'])db.exec(readFileSync(new URL('./'+name+'.sql',import.meta.url),'utf8'));
 const key=randomBytes(32);
 const env={...configuration('test','fixtureClientId00001','456').vars,BETA_SESSION_KEY:key.toString('base64url'),
  GITHUB_CLIENT_SECRET:'fixture',BETA_ALLOWED_GITHUB_IDS:'367581084,456,789',
  ASSETS:{fetch:()=>new Response('<head></head>',{headers:{'Content-Type':'text/html'}})},
  SALEGO_DB:{batch:items=>items.map(s=>s.run()),prepare(q){return {bind(...args){
   const s=db.prepare(q);
   return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})};
  }}}}};
 const call=(id,path,body,site=origin)=>{
  const data=id+'.'+(Math.floor(Date.now()/1000)+60);
  const cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
  return companies.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie,origin:site,'content-type':'application/json'},body:JSON.stringify(body)}),env);
 };
 const account=(id,b)=>call(id,'/members/account',b);
 const admin='367581084';
 const dashboard=async()=> (await call(admin,'/members/admin')).json();
 const manage=(op,id,extra={})=>account(admin,{action:'manage',op,id,...extra});
 const submit=id=>account(id,{action:'submit',merchant:'Café Demo',discount:20,place:'Online',terms:'Sin tope',starts:'2025-01-01',ends:'2099-01-01'});
 return {db,call,account,admin,dashboard,manage,submit};
}
test('Only the authenticated owner sees the admin page, data and actions, even with a separate reviewer',async t=>{
 const {admin,call,account,submit,manage,dashboard}=setup(t);
 for(const path of ['/admin','/members/admin']){
  assert.equal((await call('123',path)).status,401);
  for(const id of ['456','789'])assert.equal((await call(id,path)).status,403);
  const res=await call(admin,path);
  assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);
 }
 assert.equal((await call(admin,'/members/account',{action:'manage'},'https://other.invalid')).status,405);
 assert.equal((await account('456',{action:'manage',op:'verify',id:'test'})).status,403);
 await account(admin,{action:'trial'});await submit(admin);
 const {companies:[c],offers:[p]}=await dashboard();
 for(const op of ['suspend','verify','extend'])assert.equal((await manage(op,c.id,c)).status,409);
 assert.equal((await manage('approve',p.id)).status,409);
 assert.equal((await account(admin,{action:'approve',id:p.id})).status,409);
 assert.equal((await account('456',{action:'approve',id:p.id})).status,200);
});
test('Corrections reach the merchant only, suspension hides offers and blocks issue, redemption and submission',async t=>{
 const {admin,call,account,submit,manage,dashboard}=setup(t);
 await account('789',{action:'trial'});await submit('789');
 const {companies:[c],offers:[p]}=await dashboard();
 assert.equal((await manage('correct',p.id,{note:'Aclara el tope'})).status,200);
 assert.equal((await (await account('789')).json()).notes[0].note,'Aclara el tope');
 assert.equal((await (await account(admin)).json()).notes.length,0);
 await submit('789');
 const id=(await dashboard()).offers.find(o=>o.state==='pending').id;
 assert.equal((await manage('approve',id)).status,200);
 assert.equal((await manage('reject',id)).status,409);
 assert.equal((await dashboard()).metrics.live,1);
 const report=()=>account('456',{action:'report',id,reason:'Tope'});
 assert.equal((await report()).status,200);assert.equal((await report()).status,409);
 const [r]=(await dashboard()).reports;
 assert.equal((await manage('resolve',id,{stamp:r.stamp})).status,200);
 assert.equal((await dashboard()).reports[0].value,'closed');
 const issue=()=>account('456',{action:'issue',id});
 const {code}=await (await issue()).json();
 assert.ok(code);
 for(const op of ['verify','suspend'])assert.equal((await manage(op,c.id)).status,200);
 assert.equal((await dashboard()).metrics.live,0);
 assert.deepEqual(await (await call('456','/members/feed')).json(),[]);
 assert.equal((await issue()).status,409);
 assert.equal((await account('789',{action:'redeem',code})).status,409);
 assert.equal((await submit('789')).status,403);
 await manage('restore',c.id);
 assert.equal((await dashboard()).metrics.live,1);
 assert.equal((await manage('remove',id)).status,200);
});
test('Trial modifications reject stale values, fourth slot downgrade and provider contracts',async t=>{
 const {account,submit,manage,dashboard,db}=setup(t);
 await account('789',{action:'trial'});
 const company=async()=>(await dashboard()).companies[0];
 const c=await company();
 assert.equal((await manage('extend',c.id,c)).status,200);
 assert.equal((await manage('extend',c.id,c)).status,409);
 assert.equal((await company()).until_ms,c.until_ms+604800000);
 assert.equal((await manage('business',c.id,await company())).status,200);
 assert.equal((await manage('premium',c.id,await company())).status,200);
 for(let i=0;i<4;i++)await submit('789');
 assert.equal((await manage('business',c.id,await company())).status,409);
 assert.equal((await manage('stop',c.id,await company())).status,200);
 assert.equal((await dashboard()).metrics.trials,0);
 db.exec("UPDATE memberships SET provider='test'");
 assert.equal((await manage('extend',c.id,await company())).status,409);
});
test('Updater refuses a missing deployment before migration and keeps vars without reading secret values',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'sg-panel-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const calls=[];
 await assert.rejects(updatePanel({dir,database_id:'fixture',run(...args){calls.push(args);return '{"versions":[]}'},migrate(){assert.fail()}},true),/no reconocido/);
 assert.deepEqual(calls,[['deploy','--dry-run'],['deployments','status','--json']]);
 const config=JSON.parse(readFileSync(join(dir,'wrangler.jsonc')));
 assert.equal(config.name,'salego-empresas-beta');assert.equal(config.keep_vars,true);assert.equal(config.keep_names,false);assert.equal(config.vars,undefined);
});
