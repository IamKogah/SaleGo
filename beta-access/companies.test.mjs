import {windowsInput} from './windows-registration.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,createHmac} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import companies,{companyOrigin as origin} from './companies-worker.mjs';
import {configuration,launch,verifyPrivate,readRegistration} from './launch-companies.mjs';

const client='fixtureClientId00001';
test('Independent Worker refuses deployment over an existing Worker',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'salego-check-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const calls=[];
 await assert.rejects(launch({dir,database_id:'test',run:(...args)=>{calls.push(args);return '[]'}},true),/ya existe/);
 assert.deepEqual(calls,[['deploy','--dry-run'],['versions','list','--json']]);
 const config=configuration('test',client);
 assert.equal(config.name,'salego-empresas-beta');
 assert.equal(config.assets.run_worker_first,true);
 assert.equal(config.vars.MP_SUBSCRIPTIONS,'disabled');
 assert.equal(config.vars.BETA_ALLOWED_GITHUB_IDS,'367581084');
 assert.throws(()=>configuration('test',client,'1,2'));
 assert.throws(()=>configuration('test',client,'367581084'));
});
test('Private company beta requires approved GitHub identity, no billing even with stale credentials',async t=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./memberships.sql',import.meta.url),'utf8'));
 t.after(()=>db.close());
 const key=randomBytes(32);
 const env={...configuration('test',client,'456').vars,BETA_SESSION_KEY:key.toString('base64url'),
  GITHUB_CLIENT_SECRET:'fixture',MP_ACCESS_TOKEN:'fixture',MP_SUBSCRIPTIONS:'enabled',
  ASSETS:{fetch(){throw Error('No anonymous access')}},
  SALEGO_DB:{prepare(q){return {bind(...args){
   const s=db.prepare(q);
   return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})};
  }}}}};
 const request=url=>companies.fetch(new Request(url),env);
 await verifyPrivate(request);
 const login=await request(origin+'/_beta/login');
 assert.equal(new URL(login.headers.get('location')).searchParams.get('redirect_uri'),origin+'/_beta/callback');
 assert.equal((await request('https://salego-beta-sandbox.matiasmonza-m21.workers.dev/')).status,403);
 const user='367581084';
 function call(body,id=user){
  const data=id+'.'+(Math.floor(Date.now()/1000)+60);
  const cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
  return companies.fetch(new Request(origin+'/members/account',{method:body?'POST':'GET',headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify(body)}),env);
 }
 assert.equal((await call(undefined,'789')).status,401);
 assert.equal((await call({action:'subscribe',plan:'premium',email:'test@example.invalid',amount:19990,accept:true})).status,503);
 assert.equal((await call({action:'trial'})).status,200);
 assert.equal((await call({action:'trial'})).status,409);
 const state=await (await call()).json();
 assert.equal(state.enabled,false);
 assert.equal(state.subs[0].state,'trial');
 assert.equal(state.subs[0].active,true);
 assert.equal((await call({action:'submit',merchant:'Café Demo',discount:20,place:'Online',terms:'Sin tope',starts:'2025-01-01',ends:'2099-01-01'})).status,200);
 const {id}=(await (await call(undefined,'456')).json()).queue[0];
 assert.notEqual((await call({action:'approve',id})).status,200);
 assert.equal((await call({action:'approve',id},'456')).status,200);
});
test('Validate each OAuth field before proceeding and never echo inputs',async()=>{
 const secret='a'.repeat(40);
 const answers=['',secret,' '+client+' ','invalid','','short',secret];
 const messages=[],steps=[];
 const result=await readRegistration(async(label,hidden)=>{
  assert.equal(hidden,label.startsWith('[3/3]'));
  steps.push(label[1]);
  return answers.shift();
 },message=>messages.push(message));
 assert.deepEqual(steps,['1','1','1','2','2','3','3']);
 assert.deepEqual(result,{id:client,reviewer:'',secret});
 assert.ok(!messages.join(' ').includes(secret));
 await assert.rejects(readRegistration(async()=>'',()=>{}),/cancelada/);
});
test('Windows GUI hands off three fields privately and cancellation stops publication',async()=>{
 const secret='b'.repeat(40);
 const input=windowsInput((file,args,options)=>{
  assert.equal(options.windowsHide,false);
  assert.match(file,/powershell\.exe$/);
  assert.ok(!args.join(' ').includes(secret));
  assert.deepEqual(options.stdio,['ignore','pipe','pipe']);
  return {status:0,stdout:JSON.stringify([client,'',secret])};
 });
 assert.deepEqual(await readRegistration(input,()=>{}),{id:client,reviewer:'',secret});
 assert.throws(()=>windowsInput(()=>({status:2})),/cancelada/);
 assert.throws(()=>windowsInput(()=>({status:0,stdout:'invalid'})),/tres campos/);
});
