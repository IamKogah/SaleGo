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
 for(const name of ['memberships','admin','admin','business','business'])db.exec(readFileSync(new URL('./'+name+'.sql',import.meta.url),'utf8'));
 const key=randomBytes(32);
 const env={...configuration('test','fixtureClientId00001','456').vars,BETA_SESSION_KEY:key.toString('base64url'),
  GITHUB_CLIENT_SECRET:'fixture',BETA_ALLOWED_GITHUB_IDS:'367581084,456,789',
  ASSETS:{fetch:()=>new Response('<head></head>',{headers:{'Content-Type':'text/html'}})},
  SALEGO_DB:{batch:items=>items.map(s=>s.run()),prepare(q){return {bind(...args){
   const s=db.prepare(q);
   return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})};
  }}}}};
 const call=(id,path,body,site=origin,profile=id)=>{
  const data=id+'.'+(Math.floor(Date.now()/1000)+60);
  const cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
  return companies.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{cookie,origin:site,'x-salego-profile':createHmac('sha256',key).update('local-profile:'+origin+'/'+profile).digest('base64url'),'content-type':'application/json'},body:JSON.stringify(body)}),env);
 };
 const account=(id,b)=>call(id,'/members/account',b);
 const admin='367581084';
 const dashboard=async()=> (await call(admin,'/members/admin')).json();
 const manage=(op,id,extra={})=>account(admin,{action:'manage',op,id,...extra});
 const submit=id=>account(id,{action:'submit',merchant:'Café Demo',discount:20,place:'Online',terms:'Sin tope',starts:'2025-01-01',ends:'2099-01-01'});
 return {env,db,call,account,admin,dashboard,manage,submit};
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
 assert.equal((await manage('verify',c.id)).status,409);
 assert.equal((await manage('suspend',c.id)).status,200);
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
test('Google accepts any verified address and isolates Google from admin and GitHub identities',async t=>{
 const {env}=setup(t);
 const get=(path,cookie='')=>companies.fetch(new Request(origin+path,{headers:{cookie}}),env);
 assert.doesNotMatch(await (await get('/')).text(),/Continuar con Google/);
 Object.assign(env,{GOOGLE_CLIENT_ID:'fixture.apps.googleusercontent.com',GOOGLE_CLIENT_SECRET:'test'});
 assert.match(await (await get('/')).text(),/Continuar con Google/);
 let verified=false,hits=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  hits++;
  assert.equal(options.redirect,'manual');
  if(url==='https://oauth2.googleapis.com/token'){
   assert.equal(options.body.get('code_verifier').length,43);
   return Response.json({access_token:'mock',token_type:'Bearer'});
  }
  assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');
  return Response.json({sub:'367581084',email:'person@example.org',email_verified:verified});
 });
 const start=await get('/_beta/google'),url=new URL(start.headers.get('location'));
 assert.equal(url.origin,'https://accounts.google.com');
 assert.equal(url.searchParams.get('redirect_uri'),origin+'/_beta/google/callback');
 const cookie=start.headers.get('set-cookie').split(';')[0],state=url.searchParams.get('state');
 const finish=s=>get('/_beta/google/callback?code=demo&state='+s,cookie);
 assert.equal((await finish('bad')).status,401);
 assert.equal((await get('/_beta/callback?code=x&state='+state,cookie)).status,401);
 assert.equal(hits,0);
 assert.equal((await finish(state)).status,403);
 verified=true;
 const res=await finish(state);
 assert.equal(res.headers.get('location'),'/?bienvenida');
 const session=res.headers.getSetCookie().find(s=>s.startsWith('__Host-salego-beta-session=')).split(';')[0];
 assert.equal((await get('/registro',session)).status,200);
 assert.equal((await get('/members/admin',session)).status,403);
 assert.equal((await get('/admin',session)).status,403);
 delete env.GOOGLE_CLIENT_SECRET;
 assert.equal((await get('/members/account',session)).status,401);
});
test('Business profile validates Chilean RUT, protects contact data and resets verification on edits',async t=>{
 const {account,call,dashboard,manage}=setup(t);
 const b={action:'register',name:'Café Demo',address:'Centro, Santiago',rut:'12.345.678-5',contact:'Contacto',phone:'+56 9 1234 5678',email:'test@example.org'};
 for(const delta of [{rut:'12345678-4'},{phone:'12'},{logo:'data:image/svg+xml,abc'},{email:'no'}])assert.equal((await account('789',{...b,...delta})).status,400);
 assert.equal((await account('789',b)).status,200);
 assert.equal((await account('456',b)).status,409);
 assert.deepEqual(await (await call('456','/members/profile')).json(),{});
 assert.doesNotMatch(await (await call('456','/members/feed')).text(),/test@example.org/);
 const profile=await (await call('789','/members/profile')).json();
 assert.equal(profile.rut,'12345678-5');
 assert.equal((await call('456','/members/logo?id=demo')).status,403);
 const [c]=(await dashboard()).companies;
 assert.equal(c.merchant,b.name);
 assert.equal((await manage('verify',c.id,{updated:c.updated})).status,200);
 assert.equal((await dashboard()).companies[0].verified,'verify');
 assert.equal((await account('789',b)).status,409);
 assert.equal((await account('789',{...b,name:'Café nuevo',updated:profile.updated})).status,200);
 assert.equal((await dashboard()).companies[0].verified,null);
});
test('Test checkout only for admin and two test accounts, fixed amount, cancellation, no real entitlement',async t=>{
 const {account,admin,env,dashboard,db}=setup(t);
 let test=false,info,posts=0;
 const start={action:'test-payment',op:'start',plan:'premium',amount:19990,accept:true};
 assert.equal((await account(admin,start)).status,503);
 env.MP_TEST_SELLER_TOKEN='fake';env.MP_TEST_BUYER_EMAIL='test_user_11@testuser.com';
 t.mock.method(globalThis,'fetch',async(url,{method,body,redirect})=>{
  assert.equal(redirect,'manual');
  if(url.endsWith('/users/me'))return Response.json({tags:test?['test_user']:[],email:'test_user_22@testuser.com',site_id:'MLC'});
  if(method==='POST'){
   posts++;const b=JSON.parse(body);
   assert.equal(b.payer_email,env.MP_TEST_BUYER_EMAIL);
   assert.deepEqual(b.auto_recurring,{frequency:1,frequency_type:'months',transaction_amount:19990,currency_id:'CLP'});
   info={...b,id:'provider123',init_point:'https://www.mercadopago.cl/subscriptions/checkout?preapproval_id=provider123'};
  }
  if(method==='PUT')info.status=JSON.parse(body).status;
  if(url.includes('authorized_payments'))return Response.json({results:[{payment:{id:123,status:'approved'},preapproval_id:info.id,transaction_amount:19990,currency_id:'CLP',status:'processed',debit_date:new Date(Date.now()-10000).toISOString()}]});
  return Response.json(info);
 });
 assert.equal((await account('789',start)).status,403);
 assert.equal((await account(admin,start)).status,403);
 assert.equal(posts,0);test=true;
 assert.equal((await account(admin,{...start,amount:1})).status,400);
 assert.equal((await account(admin,start)).status,200);
 assert.equal((await account(admin,start)).status,409);
 assert.equal(posts,1);info.status='authorized';
 assert.equal((await account(admin,{...start,op:'sync'})).status,200);
 assert.ok((await dashboard()).tests[0].until_ms>Date.now());
 assert.equal((await account(admin,{...start,op:'cancel'})).status,200);
 assert.equal((await dashboard()).tests[0].state,'cancelled');
 assert.equal(db.prepare('SELECT COUNT(*) n FROM memberships').get().n,0);
});
test('Google callback stops on upstream redirects without issuing a session',async t=>{
 const {env}=setup(t);
 Object.assign(env,{GOOGLE_CLIENT_ID:'test.apps.googleusercontent.com',GOOGLE_CLIENT_SECRET:'fixture'});
 let step=0,hits=0;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  assert.equal(init.redirect,'manual');
  hits++;
  if(step===1&&url.endsWith('/token'))return Response.json({token_type:'Bearer',access_token:'fixture'});
  return Response.redirect('https://example.invalid/unexpected',302);
 });
 for(step=0;step<2;step++){
  hits=0;
  const start=await companies.fetch(new Request(origin+'/_beta/google'),env);
  const state=new URL(start.headers.get('location')).searchParams.get('state');
  const cookie=start.headers.get('set-cookie').split(';')[0];
  const res=await companies.fetch(new Request(origin+'/_beta/google/callback?code=demo&state='+state,{headers:{cookie}}),env);
  assert.equal(hits,step+1);
  assert.equal(res.status,403);
  assert.doesNotMatch(res.headers.get('set-cookie')||'',/salego-beta-session/);
 }
});
test('Dedicated admin entry bypasses company home, requires the allowed administrator and recovers expired sessions',async t=>{
 const {env,call,admin}=setup(t);
 const get=(path,cookie='')=>companies.fetch(new Request(origin+path,{headers:{cookie}}),env);
 const expired=await get('/admin');
 assert.equal(expired.status,401);
 assert.match(await expired.text(),/No hay una sesión activa/);
 assert.match(await (await call('456','/admin')).text(),/no tiene permisos/);
 assert.match(await (await get('/admin?prueba=retorno')).text(),/Consultar pago/);
 assert.equal((await call(admin,'/admin/entrar')).headers.get('location'),'/admin');
 assert.equal((await get('/members/admin')).status,401);
 let id=456;
 t.mock.method(globalThis,'fetch',async url=>{
  if(url==='https://github.com/login/oauth/access_token')return Response.json({scope:'',token_type:'bearer',access_token:'fixture'});
  assert.equal(url,'https://api.github.com/user');
  return Response.json({id});
 });
 async function login(){
  const start=await get('/admin/entrar?next=https://example.invalid');
  const target=new URL(start.headers.get('location'));
  assert.equal(target.origin,'https://github.com');
  assert.equal(target.searchParams.get('redirect_uri'),origin+'/_beta/callback');
  return get('/_beta/callback?code=demo&state='+target.searchParams.get('state'),start.headers.get('set-cookie').split(';')[0]);
 }
 const denied=await login();
 assert.equal(denied.status,403);
 assert.doesNotMatch(denied.headers.get('set-cookie')||'',/salego-beta-session/);
 id=Number(admin);
 const result=await login();
 assert.equal(result.status,303);
 assert.equal(result.headers.get('location'),'/admin');
 const cookie=result.headers.getSetCookie().find(s=>s.startsWith('__Host-salego-beta-session=')).split(';')[0];
 assert.equal((await get('/admin',cookie)).status,200);
 assert.equal((await get('/members/admin',cookie)).status,200);
});
test('Pending Plus resumes without billing history, duplicate checkout or granting access',async t=>{
 const {env,db,admin,account}=setup(t);
 env.MP_TEST_SELLER_TOKEN='fake';env.MP_TEST_BUYER_EMAIL='test_user_11@testuser.com';
 await account(admin,{action:'trial'});
 const owner=db.prepare('SELECT owner FROM memberships').get().owner;
 db.prepare("INSERT INTO test_subscriptions(owner,audience,plan,ref,provider,state) VALUES(?,'person','personal','unique','provider123','pending')").run(owner);
 const info={id:'provider123',external_reference:'unique',status:'pending',auto_recurring:{frequency:1,frequency_type:'months',transaction_amount:2990,currency_id:'CLP'}};
 const link='https://www.mercadopago.cl/subscriptions/checkout?preapproval_id=provider123';
 const calls=[];
 let reject=false;
 t.mock.method(globalThis,'fetch',async(url,{method})=>{
  calls.push([method,url]);
  if(url.endsWith('/users/me'))return Response.json({tags:['test_user'],email:'test_user_22@testuser.com',site_id:'MLC'});
  if(url.endsWith('/preapproval/provider123'))return reject?new Response('secret',{status:401}):Response.json(info);
  return new Response('unexpected',{status:500});
 });
 const send=op=>account(admin,{action:'test-payment',op,plan:'personal'});
 assert.match((await (await send('sync')).json()).message,/Pendiente/);
 for(const url of [undefined,link]){
  info.init_point=url;
  assert.deepEqual(await (await send('resume')).json(),{url:link});
 }
 for(const url of ['https://example.invalid',link+'0',link+'&preapproval_id=other']){
  info.init_point=url;
  assert.equal((await send('resume')).status,502);
 }
 info.init_point=link;
 info.auto_recurring.transaction_amount=9990;
 assert.match(await (await send('resume')).text(),/CONTRATO-DATOS/);
 reject=true;
 const response=await (await send('resume')).text();
 assert.match(response,/CONTRATO-401/);assert.doesNotMatch(response,/secret|provider123|fake/);
 assert.ok(calls.every(([method,url])=>method==='GET'&&!url.includes('authorized_payments')));
 assert.equal(db.prepare('SELECT until_ms FROM test_subscriptions').get().until_ms,0);
 assert.equal(db.prepare('SELECT count(*) n FROM test_subscriptions').get().n,1);
});

test('Signed notifications recheck test payments and never activate commercial access',async t=>{
 const {env,admin,db,account}=setup(t);
 await account(admin,{action:'trial'});
 const owner=db.prepare('SELECT owner FROM memberships').get().owner;
 db.prepare("INSERT INTO test_subscriptions(owner,audience,plan,ref,provider,state) VALUES(?,'person','personal','unique','provider123','pending')").run(owner);
 const info={id:'provider123',external_reference:'unique',status:'authorized',auto_recurring:{frequency:1,frequency_type:'months',transaction_amount:2990,currency_id:'CLP'}};
 const invoice={id:99,preapproval_id:info.id,transaction_amount:2990,currency_id:'CLP',debit_date:new Date(Date.now()-5000).toISOString(),payment:{id:3,status:'rejected'},status:'processed'};
 let requests=0;
 t.mock.method(globalThis,'fetch',async(url,{method})=>{
  requests++;assert.equal(method,'GET');
  if(url.endsWith('/users/me'))return Response.json({tags:['test_user'],email:'test_user_22@testuser.com',site_id:'MLC'});
  if(url.endsWith('/authorized_payments/99'))return Response.json(invoice);
  if(url.includes('/authorized_payments/search'))return Response.json({results:[invoice]});
  return Response.json(info);
 });
 const notify=(id='99',ts=Math.floor(Date.now()/1000),secret='fixture')=>{
  const type=id==='99'?'subscription_authorized_payment':'subscription_preapproval';
  const sig=createHmac('sha256',secret).update('id:'+id+';request-id:abc;ts:'+ts+';').digest('hex');
  return companies.fetch(new Request(origin+'/webhooks/mp-test?type='+type+'&data.id='+id,{method:'POST',
   headers:{'x-request-id':'abc','x-signature':'ts='+ts+',v1='+sig},body:'{"status":"approved"}'}),env);
 };
 assert.equal((await notify()).status,404);
 Object.assign(env,{MP_TEST_WEBHOOK_SECRET:'fixture',MP_TEST_SELLER_TOKEN:'fake',MP_TEST_BUYER_EMAIL:'test_user_11@testuser.com'});
 assert.equal((await notify('99',1)).status,401);
 assert.equal((await notify('99',undefined,'wrong')).status,401);
 assert.equal(requests,0);
 const preview=async()=> (await (await account(admin)).json()).tests[0];
 assert.equal((await notify('provider123')).status,200);
 assert.equal((await preview()).active,false);
 invoice.payment.status='approved';
 assert.equal((await notify()).status,200);
 const first=await preview();
 assert.equal(first.active,true);
 assert.equal((await notify()).status,200);
 assert.equal((await preview()).until_ms,first.until_ms);
 info.status='cancelled';
 assert.equal((await notify('provider123')).status,200);
 assert.equal((await preview()).active,true);
 assert.equal((await preview()).state,'cancelled');
 db.exec('UPDATE test_subscriptions SET until_ms=1');
 assert.equal((await preview()).active,false);
 assert.equal((await (await account('456')).json()).tests,undefined);
 assert.equal(db.prepare("SELECT count(*) n FROM memberships WHERE audience='person'").get().n,0);
});

for(const [plan,limit] of [['business',3],['premium',10]])test('Private drafts obey '+plan+' limits, suspension and expiry',async t=>{
 const {admin,db,account,dashboard,call}=setup(t);
 await account(admin,{action:'trial'});
 const owner=db.prepare('SELECT owner FROM memberships').get().owner;
 db.prepare("INSERT INTO test_subscriptions(owner,audience,plan,ref,provider,state,until_ms) VALUES(?,'business',?,'unique','provider123','authorized',?)").run(owner,plan,Date.now()+60000);
 const draft={action:'test-draft',merchant:'Prueba',discount:25,place:'Online',terms:'Sin tope',starts:'2025-01-01',ends:'2099-01-01'};
 for(let i=0;i<limit;i++)assert.equal((await account(admin,draft)).status,200);
 assert.equal((await account(admin,draft)).status,409);
 const data=await (await account(admin)).json();
 assert.equal(data.tests[0].drafts.length,limit);
 assert.equal(data.mine.length,0);
 assert.deepEqual((await dashboard()).activity,[]);
 assert.deepEqual((await dashboard()).offers,[]);
 assert.deepEqual(await (await call('456','/members/feed')).json(),[]);
 const remove={action:'test-draft',remove:data.tests[0].drafts[0].id};
 assert.notEqual((await account('456',remove)).status,200);
 assert.equal((await account(admin,remove)).status,200);
 db.prepare("INSERT INTO company_records VALUES('access',?,'actor','suspend','',1)").run(owner);
 assert.equal((await account(admin,draft)).status,409);
 db.exec("DELETE FROM company_records; UPDATE test_subscriptions SET until_ms=1");
 assert.equal((await account(admin,draft)).status,409);
});

test('Monthly test value stays separate from trials, live subscriptions and expired periods',async t=>{
 const {admin,db,account,dashboard}=setup(t);
 await account(admin,{action:'trial'});
 const owner=db.prepare('SELECT owner FROM memberships').get().owner;
 const insert=db.prepare('INSERT INTO test_subscriptions(owner,audience,plan,ref,state,until_ms) VALUES(?,?,?,?,?,?)');
 insert.run(owner,'person','personal','one','authorized',Date.now()+3600000);
 insert.run(owner,'business','business','two','cancelled',Date.now()+3600000);
 const {metrics}=await dashboard();
 assert.equal(metrics.testValue,12980);
 assert.equal(metrics.testCount,2);
 assert.equal(metrics.trials,1);
 assert.equal(metrics.paid,0);
 db.exec("UPDATE test_subscriptions SET state='pending' WHERE ref='one'; UPDATE test_subscriptions SET until_ms=1 WHERE ref='two'");
 assert.equal((await dashboard()).metrics.testValue,0);
 db.exec("UPDATE test_subscriptions SET state='authorized',plan='premium',until_ms=9999999999999 WHERE ref='two'");
 assert.equal((await dashboard()).metrics.testValue,19990);
});

test('Profile is private, audience never grants permissions, visits count once and edits preserve registration',async t=>{
 const {db,call,account,dashboard}=setup(t);
 const profile={action:'profile',name:'Mati',audience:'business'};
 assert.equal((await call('789','/members/account',profile,origin,'456')).status,403);
 assert.equal((await account('789',{...profile,audience:'admin'})).status,400);
 assert.equal((await account('789',{...profile,name:'<iframe>'})).status,400);
 assert.equal((await account('789',profile)).status,200);
 assert.equal((await call('789','/admin')).status,403);
 assert.equal((await call('456','/members/community',undefined,origin,'789')).status,403);
 const read=async id=>(await call(id,'/members/community')).json();
 assert.equal((await read('456')).profile,null);
 const original=(await read('789')).profile;
 assert.equal(original.name,'Mati');
 assert.equal((await dashboard()).users.businesses,1);
 await account('789',{...profile,audience:'person'});
 await account('789',{action:'visit'});
 assert.equal((await read('789')).profile.joined,original.joined);
 assert.deepEqual((await dashboard()).users,{total:1,businesses:0,active:1,recent:1,previous:0});
 assert.equal(db.prepare('SELECT count(*) n FROM memberships').get().n,0);
 db.exec("UPDATE company_records SET stamp=stamp-691200000 WHERE kind IN ('profile','visit')");
 assert.deepEqual((await dashboard()).users,{total:1,businesses:0,active:0,recent:0,previous:1});
});
test('Support is isolated and rate limited, only the administrator resolves cases',async t=>{
 const {account,call,dashboard,manage}=setup(t);
 const issue={action:'support',category:'error',message:'No aparece mi cupón de farmacia'};
 assert.equal((await call('789','/members/account',issue,'https://example.org')).status,405);
 assert.equal((await account('789',{...issue,message:'x'})).status,400);
 assert.equal((await account('789',issue)).status,200);
 assert.equal((await account('789',issue)).status,429);
 const [ticket]=(await dashboard()).tickets;
 assert.equal(ticket.note,issue.message);
 assert.deepEqual((await (await call('456','/members/community')).json()).support,[]);
 assert.equal((await account('456',{action:'manage',op:'close-help',...ticket})).status,403);
 assert.equal((await manage('close-help',ticket.id,{stamp:ticket.stamp})).status,200);
 assert.equal((await (await call('789','/members/community')).json()).support[0].status,'closed');
 for(let i=1;i<=5;i++)assert.equal((await account('789',{...issue,message:issue.message+i})).status,i===5?429:200);
});
test('Verification requires the current profile, matches merchant and disappears on edit',async t=>{
 const {account,call,dashboard,manage,submit}=setup(t);
 const b={action:'register',name:'Café Demo',address:'Centro, Santiago',rut:'12.345.678-5',contact:'Contacto',phone:'+56 9 1234 5678',email:'test@example.org'};
 await account('789',b);await account('789',{action:'trial'});await submit('789');
 const {companies:[c],offers:[p]}=await dashboard();
 const feed=async()=> (await (await call('456','/members/feed')).json())[0];
 assert.equal((await manage('approve',p.id)).status,200);
 assert.equal((await feed()).verified,0);
 assert.equal((await manage('verify',c.id,{updated:c.updated})).status,200);
 assert.equal((await feed()).verified,1);
 assert.equal((await account('789',{...b,updated:c.updated,name:'Otra marca'})).status,200);
 assert.equal((await feed()).verified,0);
 const fresh=(await dashboard()).companies[0];
 await manage('verify',fresh.id,{updated:fresh.updated});
 assert.equal((await feed()).verified,0);
 assert.doesNotMatch(JSON.stringify(await feed()),/test@example|Contacto|12345678/);
});

test('Storefront requires consent and verification, isolates contact data and follows, logs successful moderation',async t=>{
 const {account,call,dashboard,manage}=setup(t);
 await account('789',{action:'register',name:'Café Demo',address:'Centro, Santiago',rut:'12.345.678-5',contact:'Contacto',phone:'+56 9 1234 5678',email:'test@example.org'});
 const c=(await dashboard()).companies[0],path='/members/shops?id='+c.id;
 const shop={action:'shop',hours:'10 a 18',branches:'Sucursal Norte',cover:'',visible:true,updated:c.updated};
 assert.equal((await account('456',shop)).status,409);
 assert.equal((await account('789',shop)).status,200);
 assert.equal((await call('456',path)).status,404);
 await manage('verify',c.id,{updated:c.updated});
 const follow={action:'follow',id:c.id,enabled:true};
 assert.equal((await account('789',follow)).status,409);
 for(let i=0;i<2;i++)assert.equal((await account('456',follow)).status,200);
 const store=await (await call('456',path)).json();
 assert.equal(store.followers,1);
 assert.equal(store.hours,shop.hours);
 assert.doesNotMatch(JSON.stringify(store),/Contacto|Centro|example.org|12345678|owner/);
 await account('789',{...shop,visible:false});
 assert.equal((await call('456',path)).status,404);
 await account('789',shop);
 await manage('suspend',c.id);
 assert.equal((await call('456',path)).status,404);
 await manage('verify','invalid',{updated:1});
 assert.deepEqual((await dashboard()).audit.map(x=>x.op).sort(),['suspend','verify']);
});
test('Opt-in pilot, retention and Plus interest stay separate from charges',async t=>{
 const {account,dashboard,db}=setup(t);
 await account('789',{action:'profile',name:'Demo',audience:'person'});
 db.exec("UPDATE company_records SET stamp=stamp-691200000 WHERE kind='profile'");
 for(const action of ['visit','plans','pilot','pilot'])await account('789',{action,join:true});
 assert.deepEqual((await dashboard()).insights,{daily:1,monthly:1,cohort:1,returned:1,interested:1,converted:0,signups:1});
 await account('789',{action:'pilot',join:false});
 assert.equal((await dashboard()).insights.signups,0);
});

test('A linked coupon can only be redeemed once by its own store and metrics exclude duplicate opens',async t=>{
 const {account,call,dashboard,manage,submit}=setup(t);
 const b={action:'register',name:'Café Demo',address:'Centro, Santiago',rut:'12.345.678-5',contact:'Contacto',phone:'+56 9 1234 5678',email:'test@example.org'};
 await account('789',b);await account('789',{action:'trial'});await submit('789');
 const {companies:[c],offers:[p]}=await dashboard();
 await manage('approve',p.id);await manage('verify',c.id,{updated:c.updated});
 await account('789',{action:'shop',hours:'',branches:'',cover:'',visible:true,updated:c.updated});
 const [item]=await (await call('456','/members/feed')).json();
 assert.ok(item.shopId);
 for(let n=0;n<2;n++)await account('456',{action:'view',id:p.id});
 const {code}=await (await account('456',{action:'issue',id:p.id})).json();
 assert.match(code,/^[A-F0-9]{10}$/);
 const redeem=id=>account(id,{action:'redeem',code});
 assert.equal((await redeem('456')).status,409);
 assert.equal((await redeem('789')).status,200);
 assert.equal((await redeem('789')).status,409);
 const d=await dashboard();
 assert.equal(d.stores[0].views,1);
 assert.equal(d.ranking[0].uses,1);
});
test('Private critiques preserve their text and category after review, without leaking across profiles',async t=>{
 const {account,call,manage,dashboard,db}=setup(t);
 const read=async id=>(await (await call(id,'/members/community')).json()).support;
 const body={action:'support',category:'critique',message:'  Más contraste en <Inicio>  '};
 assert.equal((await account('789',{...body,category:'closed'})).status,400);
 assert.equal((await call('789','/members/account',body,origin,'456')).status,403);
 assert.equal((await account('789',body)).status,200);
 const [ticket]=(await dashboard()).tickets;
 assert.equal(ticket.category,'critique');
 assert.equal((await read('789'))[0].message,body.message.trim());
 assert.deepEqual(await read('456'),[]);
 assert.equal((await manage('close-help',ticket.id,{stamp:ticket.stamp})).status,200);
 assert.equal((await manage('close-help',ticket.id,{stamp:ticket.stamp})).status,409);
 assert.deepEqual(await read('789'),[{status:'closed',category:'critique',message:body.message.trim(),created:ticket.stamp}]);
 assert.equal((await dashboard()).tickets[0].category,'critique');
 db.exec("UPDATE company_records SET value='closed' WHERE kind='help'");
 assert.equal((await read('789'))[0].category,null);
 assert.equal((await read('789'))[0].status,'closed');
});
