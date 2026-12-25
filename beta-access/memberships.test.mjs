import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {members,entitlement,reconcile,tiers} from './memberships.mjs';

const origin='https://example.invalid';
const sub={action:'subscribe',email:'test@example.invalid',plan:'business',amount:9990,accept:true};
const promo={action:'submit',merchant:'Local',discount:25,place:'Online',terms:'Sin tope',starts:'2020-01-01',ends:'2099-01-01'};
const invoice={preapproval_id:'provider123',currency_id:'CLP',transaction_amount:9990,status:'processed',payment:{id:123,status:'approved'},debit_date:'2024-01-31T12:00:00Z'};
test('Validate payment identity, amount, status and last day of month',()=>{
 const until=x=>entitlement([{...invoice,...x}],{plan:'business',provider:'provider123'});
 assert.equal(until({}),Date.parse('2024-02-29T12:00:00Z'));
 for(const delta of [{status:'pending'},{preapproval_id:'fake'},{payment:{id:123,status:'refunded'}},{currency_id:'USD'},{transaction_amount:1}])assert.equal(until(delta),0);
});
async function database(t){
 if(process.env.SALEGO_TEST_D1==='1'){
  const {Miniflare}=await import('miniflare');
  const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("ok")}}',d1Databases:['SALEGO_DB']});
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('SALEGO_DB');
  const schema=readFileSync(new URL('./memberships.sql',import.meta.url),'utf8');
  await db.batch(schema.split(';').map(x=>x.trim()).filter(Boolean).map(x=>db.prepare(x)));
  return db;
 }
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./memberships.sql',import.meta.url),'utf8'));
 t.after(()=>db.close());
 return {prepare(q){return {bind(...args){
  const s=db.prepare(q);
  return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})};
 }}}};
}
test('Payment and moderation lifecycle with simulated Mercado Pago',async t=>{
 const env={BETA_ORIGIN:origin,SALEGO_DB:await database(t)};
 let info,paid=false;
 t.mock.method(globalThis,'fetch',async(url,{method,body})=>{
  if(method==='POST'){
   const b=JSON.parse(body);
   assert.deepEqual(b.auto_recurring,{currency_id:'CLP',frequency:1,frequency_type:'months',transaction_amount:9990});
   info={...b,id:'provider123',init_point:'https://www.mercadopago.cl/subscriptions/checkout?preapproval_id=provider123'};
  }
  if(method==='PUT')info.status=JSON.parse(body).status;
  if(url.includes('authorized_payments'))return Response.json({results:paid?[{...invoice,debit_date:new Date(Date.now()-60000).toISOString()}]:[]});
  return Response.json(info);
 });
 const call=(body,user='alice',admin=false,path='account',from=origin)=>members(new Request(origin+'/members/'+path,body?{
  method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)
 }:{}),env,user,admin);
 const get=async(...args)=>(await call(undefined,...args)).json();
 assert.equal((await call(sub)).status,503);
 Object.assign(env,{MP_ACCESS_TOKEN:'test',MP_SUBSCRIPTIONS:'enabled'});
 assert.equal((await call(sub,'alice',false,'account','https://bad.invalid')).status,403);
 assert.equal((await call({...sub,amount:1})).status,400);
 assert.ok((await (await call(sub)).json()).url);
 assert.equal((await call(sub)).status,409);
 info.status='authorized';
 await reconcile(env);
 assert.equal((await call(promo)).status,403);
 paid=true;
 await reconcile(env);
 assert.equal((await get()).subs[0].active,true);
 assert.equal((await call({...promo,owner:'alice'},'bob')).status,403);
 for(let i=0;i<3;i++)assert.equal((await call(promo)).status,200);
 assert.equal((await call(promo)).status,403);
 assert.equal((await get()).subs[0].used,3);
 const other=(await get()).mine[1].id;
 assert.equal((await call({action:'withdraw',id:other},'bob')).status,403);
 assert.equal((await call({action:'withdraw',id:other})).status,200);
 assert.equal((await get()).subs[0].used,2);
 assert.equal((await call(promo)).status,200);
 assert.deepEqual((await get('bob')).queue,[]);
 const feed=()=>get('bob',false,'feed');
 assert.deepEqual(await feed(),[]);
 const id=(await get('bob',true)).queue[0].id;
 const interact=(action,user='bob')=>call({action,id},user);
 assert.equal((await interact('issue')).status,409);
 const approval={id,action:'approve'};
 assert.equal((await call(approval,'alice',true)).status,403);
 assert.notEqual((await call(approval,'bob')).status,200);
 assert.equal((await call(approval,'bob',true)).status,200);
 assert.equal((await feed()).length,1);
 assert.equal((await interact('issue','alice')).status,409);
 await interact('view');
 await interact('save');
 await interact('view');
 assert.equal((await feed())[0].saved,1);
 assert.equal((await get('carlos',false,'feed'))[0].saved,null);
 const old=await (await interact('issue')).json();
 const expired=await (await interact('issue')).json();
 assert.equal((await call({action:'redeem',code:old.code})).status,409);
 await env.SALEGO_DB.prepare('UPDATE promo_activity SET expires=0 WHERE code=?').bind(expired.code).run();
 assert.equal((await call({action:'redeem',code:expired.code})).status,409);
 const {code}=await (await interact('issue')).json();
 const redeem={action:'redeem',code};
 assert.equal((await call(redeem,'bob')).status,409);
 assert.equal((await call(redeem)).status,200);
 assert.equal((await call(redeem)).status,409);
 assert.equal((await interact('issue')).status,409);
 const stats=(await get()).mine.find(p=>p.id===id);
 assert.deepEqual([stats.views,stats.saves,stats.redemptions],[1,1,1]);
 assert.equal((await call({action:'cancel',plan:'business'})).status,200);
 assert.equal(info.status,'cancelled');
 assert.equal((await feed()).length,1);
 paid=false;
 await reconcile(env);
 assert.deepEqual(await feed(),[]);
});

test('Approved personal price is consistent; old quote cannot create or validate a payment',async t=>{
 assert.equal(tiers.personal.amount,1990);
 assert.equal(tiers.business.amount,9990);
 assert.equal(tiers.premium.amount,19990);
 for(const path of ['../site/memberships.js','./company-ui.mjs']){
  const source=readFileSync(new URL(path,import.meta.url),'utf8');
  assert.match(source,/personal:\['Personas Plus',1990\]/);
  assert.doesNotMatch(source,/personal:\['Personas Plus',2990\]/);
 }
 const personal={...sub,plan:'personal',amount:1990};
 const env={BETA_ORIGIN:origin,SALEGO_DB:await database(t)};
 const mock=t.mock.method(globalThis,'fetch',async(url,{method,body})=>{
  assert.equal(url,'https://api.mercadopago.com/preapproval');
  assert.equal(method,'POST');
  const b=JSON.parse(body);
  assert.deepEqual(b.auto_recurring,{frequency:1,frequency_type:'months',currency_id:'CLP',transaction_amount:1990});
  return Response.json({...b,id:'provider123',init_point:'https://www.mercadopago.cl/subscriptions/checkout?preapproval_id=provider123'});
 });
 const call=body=>members(new Request(origin+'/members/account',{
  method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)
 }),env,'alice',false);
 assert.equal((await call(personal)).status,503);
 assert.equal(mock.mock.callCount(),0);
 Object.assign(env,{MP_ACCESS_TOKEN:'fixture',MP_SUBSCRIPTIONS:'enabled'});
 assert.equal((await call({...personal,amount:2990})).status,400);
 assert.equal((await call({...personal,amount:19104})).status,400);
 assert.equal(mock.mock.callCount(),0);
 assert.equal((await call(personal)).status,200);
 assert.equal(mock.mock.callCount(),1);
 const covered={plan:'personal',provider:'provider123'};
 assert.equal(entitlement([{...invoice,transaction_amount:1990}],covered),Date.parse('2024-02-29T12:00:00Z'));
 assert.equal(entitlement([{...invoice,transaction_amount:2990}],covered),0);
});
