import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {randomBytes,createHmac,generateKeyPairSync,sign as rsa} from 'node:crypto';
import companies,{companyOrigin as origin} from './companies-worker.mjs';
import {configuration} from './launch-companies.mjs';
import {forgetKeys,keysUrl,termsVersion} from './mobile-api.mjs';

const pair=generateKeyPairSync('rsa',{modulusLength:2048}),other=generateKeyPairSync('rsa',{modulusLength:2048});
const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
function token(sub,claims={},{key=pair.privateKey,head={}}={}){
 const now=Math.floor(Date.now()/1000);
 const text=enc({alg:'RS256',kid:'k1',typ:'JWT',...head})+'.'+enc({aud:'salego-beta',iss:'https://securetoken.google.com/salego-beta',sub,iat:now-5,auth_time:now-5,exp:now+3000,email_verified:true,...claims});
 return text+'.'+rsa('RSA-SHA256',Buffer.from(text),key).toString('base64url');
}
function setup(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const n of ['memberships','admin','business','usage'])db.exec(readFileSync(new URL('./'+n+'.sql',import.meta.url),'utf8'));
 const key=randomBytes(32),real=globalThis.fetch;
 forgetKeys();
 globalThis.fetch=async url=>{assert.equal(url,keysUrl);return Response.json({keys:[{...pair.publicKey.export({format:'jwk'}),kid:'k1'}]},{headers:{'cache-control':'public, max-age=600'}})};
 t.after(()=>{globalThis.fetch=real});
 const env={...configuration('test','fixtureClientId00001').vars,BETA_SESSION_KEY:key.toString('base64url'),GITHUB_CLIENT_SECRET:'fixture',ASSETS:{fetch(){throw Error()}},
  SALEGO_DB:{batch:async items=>{db.exec('BEGIN');const out=items.map(s=>s.run());db.exec('COMMIT');return out},prepare:q=>({bind(...a){const s=db.prepare(q);
   return {first:()=>s.get(...a)??null,all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})}}})}};
 const send=(path,auth,body)=>companies.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{...(auth?{authorization:'Bearer '+auth}:{}),'content-type':'application/json'},body:body&&JSON.stringify(body)}),env);
 const biz=(uid,body)=>send('/mobile/v1/business',token(uid),body);
 const feed=async()=>(await (await send('/mobile/v1/promotions')).json()).promotions;
 const admin=body=>{
  const data='367581084.'+(Math.floor(Date.now()/1000)+60);
  const cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
  return companies.fetch(new Request(origin+(body?'/members/account':'/members/admin'),{method:body?'POST':'GET',headers:{cookie,origin,'content-type':'application/json'},body:body&&JSON.stringify(body)}),env);
 };
 const raw=(url,init)=>companies.fetch(new Request(url,init),env);
 return {db,send,biz,feed,admin,raw};
}
const check=n=>{const s=String(n),sum=[...s].reverse().reduce((a,d,i)=>a+Number(d)*(2+i%6),0);return s+'-'+'0K987654321'[sum%11]};
const company=(n=0)=>({action:'register',name:'Café Demo '+n,rut:check(76000000+n),address:'Calle 1, Santiago',contact:'Ana Pérez',email:'ana@example.invalid',phone:'+56 9 1234 5678',updated:0,adult:true,terms:termsVersion});
const promo=(draft='d-1',extra={})=>({action:'submit',draft,discount:20,place:'Santiago',terms:'Almuerzos\nTope $5.000 por persona',starts:'2025-01-01',ends:'2099-01-01',...extra});
const pending=async s=>(await (await s.admin()).json()).offers.filter(o=>o.state==='pending');

test('Only a current, verified, correctly signed beta identity is accepted',async t=>{
 const s=setup(t),now=Math.floor(Date.now()/1000);
 const path='/mobile/v1/business';
 assert.equal((await s.send(path)).status,401);
 for(const bad of [token('u',{aud:'salego'}),token('u',{iss:'https://securetoken.google.com/salego'}),token('u',{exp:now-1}),token('u',{iat:now+900}),token('u',{auth_time:now+900}),
  token('u',{email_verified:false}),token(''),token('u',{},{key:other.privateKey}),token('u',{},{head:{alg:'none'}}),token('u',{},{head:{kid:'k2'}}),'a.b.c'])
  assert.equal((await s.send(path,bad)).status,401);
 const ok=await s.send(path,token('u'));
 assert.equal(ok.status,200);assert.match(ok.headers.get('cache-control'),/no-store/);
 const [h,,sig]=token('u').split('.');
 assert.equal((await s.send(path,h+'.'+enc({sub:'x'})+'.'+sig)).status,401);
 // Everything outside the mobile entry keeps requiring the private web session.
 assert.equal((await s.send('/members/account',token('u'))).status,401);
 assert.equal((await s.send('/mobile/v1/admin',token('u'))).status,404);
});
test('Submission needs company data, waits for review and becomes public only after approval',async t=>{
 const s=setup(t);
 assert.equal((await s.biz('u1',promo())).status,409);
 assert.equal((await s.biz('u1',{...company(),rut:'76.000.000-1'})).status,400);
 assert.equal((await s.biz('u1',company())).status,200);
 assert.equal((await s.biz('u1',promo('d-1',{discount:0}))).status,400);
 assert.equal((await s.biz('u1',promo('d-1',{ends:'2025-02-01'}))).status,400);
 assert.equal((await s.biz('u1',promo())).status,200);
 assert.equal((await s.biz('u1',promo())).status,200);
 const [p]=await pending(s);assert.equal((await pending(s)).length,1);assert.equal(p.merchant,'Café Demo 0');
 assert.deepEqual(await s.feed(),[]);
 let me=await (await s.biz('u1')).json();
 assert.equal(me.plan.approved,false);assert.equal(me.founderSlots,10);assert.equal(me.promotions[0].state,'pending');
 s.db.exec('UPDATE memberships SET until_ms=until_ms-1000000000');
 assert.equal((await s.admin({action:'manage',op:'approve',id:p.id})).status,200);
 me=await (await s.biz('u1')).json();
 assert.equal(me.plan.approved,true);assert.equal(me.founderSlots,9);
 assert.ok(Math.abs(me.plan.until-Date.now()-90*86400000)<60000);
 const [live]=await s.feed();
 assert.deepEqual(Object.keys(live).sort(),['discount','ends','id','merchant','place','starts','terms']);
 // A second approval does not restart the 90 days.
 s.db.exec('UPDATE memberships SET until_ms=until_ms-86400000');
 const until=(await (await s.biz('u1')).json()).plan.until;
 await s.biz('u1',promo('d-2'));
 assert.equal((await s.admin({action:'manage',op:'approve',id:(await pending(s))[0].id})).status,200);
 assert.equal((await (await s.biz('u1')).json()).plan.until,until);
});
test('Merchants are isolated, quotas hold and correction notes reach only the owner',async t=>{
 const s=setup(t);
 await s.biz('u1',company(1));await s.biz('u2',company(2));
 assert.equal((await s.biz('u2',{...company(1)})).status,409);
 for(const d of ['a','b','c'])assert.equal((await s.biz('u1',promo(d))).status,200);
 assert.equal((await s.biz('u1',promo('d'))).status,409);
 const list=await pending(s);
 assert.equal((await s.biz('u2',{action:'withdraw',id:list[0].id})).status,409);
 assert.equal((await s.biz('u1',{action:'withdraw',id:list[0].id})).status,200);
 assert.equal((await s.admin({action:'manage',op:'correct',id:list[1].id,note:'Aclara el tope'})).status,200);
 const mine=await (await s.biz('u1')).json();
 assert.equal(mine.used,1);assert.equal(mine.promotions.find(p=>p.id===list[1].id).note,'Aclara el tope');
 assert.deepEqual((await (await s.biz('u2')).json()).promotions,[]);
 for(const op of ['approve','manage'])assert.equal((await s.biz('u1',{action:op,op:'approve',id:list[2].id})).status,400);
});
test('Ten approved merchants at most, and rejected applications do not use a place',async t=>{
 const s=setup(t);
 for(let i=0;i<12;i++){await s.biz('m'+i,company(i));assert.equal((await s.biz('m'+i,promo())).status,200)}
 const list=await pending(s);
 assert.equal((await s.admin({action:'manage',op:'reject',id:list[0].id})).status,200);
 for(let i=1;i<=10;i++)assert.equal((await s.admin({action:'manage',op:'approve',id:list[i].id})).status,200);
 assert.equal((await s.admin({action:'manage',op:'approve',id:list[11].id})).status,409);
 assert.equal((await s.feed()).length,10);
 await s.biz('late',company(50));
 const late=await s.biz('late',promo());assert.equal(late.status,409);assert.match((await late.json()).error,/10 cupos/);
});
test('Suspension and withdrawal hide offers; erasing removes every row of that merchant only',async t=>{
 const s=setup(t);
 for(const n of [1,2]){await s.biz('u'+n,company(n));await s.biz('u'+n,promo())}
 for(const p of await pending(s))await s.admin({action:'manage',op:'approve',id:p.id});
 assert.equal((await s.feed()).length,2);
 const {companies:list}=await (await s.admin()).json();
 const c=list.find(x=>x.merchant==='Café Demo 1');
 assert.equal((await s.admin({action:'manage',op:'suspend',id:c.id})).status,200);
 assert.equal((await s.feed()).length,1);assert.equal((await s.biz('u1',promo('x'))).status,403);
 assert.equal((await s.biz('u1',{action:'erase'})).status,200);
 for(const [table,n] of [['business_profiles',1],['memberships',1],['promotions',1],['company_records',2]])
  assert.equal(s.db.prepare('SELECT count(*) n FROM '+table).get().n,n,table);
 assert.equal((await s.feed()).length,1);
 await s.biz('u1',company(1));assert.equal((await s.biz('u1',promo('y'))).status,403);
 assert.equal((await s.biz('u2',{action:'erase'})).status,200);
 assert.equal(s.db.prepare('SELECT count(*) n FROM promotions').get().n,0);
});
test('The real app client completes the whole journey against this server',async t=>{
 const s=setup(t);
 const {createRemote,payload,eraser}=createRequire(import.meta.url)('../mobile/src/salego/remote-core.js');
 const client=createRemote({fetcher:s.raw,token:async()=>token('app')});
 const {action,...data}=company(3);
 await client.register(data);
 const draft={id:'local-1',title:'Almuerzo',offer:'20% de descuento',terms:'Tope $5.000',start:'2025-01-01',end:'2099-01-01'};
 const {body}=payload(draft,'Santiago','2026-12-26');
 await client.submit(body);await client.submit(body);
 const me=await client.state();
 assert.equal(me.promotions.length,1);assert.equal(me.promotions[0].title,'Almuerzo');assert.equal(me.company.rut,data.rut);
 assert.deepEqual(await client.feed('2026-12-26'),[]);
 await s.admin({action:'manage',op:'approve',id:me.promotions[0].id});
 const [live]=await client.feed('2026-12-26');
 assert.deepEqual([live.merchant,live.discount,live.title,live.terms],['Café Demo 3',20,'Almuerzo','Tope $5.000']);
 await client.withdraw(live.id);assert.deepEqual(await client.feed('2026-12-26'),[]);
 await assert.rejects(client.submit(body),/misma versión/);
 await eraser(s.raw)(token('app'));
 assert.equal((await client.state()).company,null);
});
test('Anyone can report a live promotion, without identity and without duplicates',async t=>{
 const s=setup(t);
 const flag=(id,reason='Falsa',auth)=>s.send('/mobile/v1/promotions',auth,{action:'report',id,reason});
 await s.biz('u1',company());await s.biz('u1',promo());
 const [p]=await pending(s);
 assert.equal((await flag(p.id)).status,409);
 await s.admin({action:'manage',op:'approve',id:p.id});
 assert.equal((await flag(p.id,'Inventado')).status,400);
 assert.equal((await flag(p.id,'Ofensiva',token('u9'))).status,200);assert.equal((await flag(p.id)).status,200);
 const rows=s.db.prepare("SELECT actor,note FROM company_records WHERE kind='report'").all().map(r=>({...r}));
 assert.deepEqual(rows,[{actor:'anonymous',note:'Ofensiva'}]);
 const [r]=(await (await s.admin()).json()).reports;
 assert.equal((await s.admin({action:'manage',op:'resolve',id:p.id,stamp:r.stamp})).status,200);
 assert.equal((await flag(p.id,'Tope')).status,200);
 assert.equal((await flag('no-existe')).status,409);
 assert.equal((await s.send('/mobile/v1/promotions',null,{action:'approve',id:p.id})).status,400);
});
test('A company needs an adult, the current terms, and the acceptance is recorded',async t=>{
 const s=setup(t),{VERSION}=createRequire(import.meta.url)('../mobile/src/salego/legal-core.js');
 assert.equal(VERSION,termsVersion);
 for(const bad of [{adult:false},{adult:undefined},{terms:'vieja'},{terms:undefined}])assert.equal((await s.biz('u1',{...company(),...bad})).status,400);
 assert.equal((await (await s.biz('u1')).json()).profile,null);
 assert.equal((await s.biz('u1',company())).status,200);
 assert.equal(s.db.prepare("SELECT value FROM company_records WHERE kind='terms'").get().value,termsVersion);
});
test('Codes work once per person, only at the right merchant, and both sides see the result',async t=>{
 const s=setup(t);
 const codes=(uid,body,q='')=>s.send('/mobile/v1/codes'+q,uid&&token(uid),body);
 for(const n of [1,2]){await s.biz('m'+n,company(n));await s.biz('m'+n,promo())}
 const list=await pending(s),id=list.find(p=>p.merchant==='Café Demo 1').id;
 assert.equal((await codes('c1',{action:'issue',id})).status,409);
 for(const p of list)await s.admin({action:'manage',op:'approve',id:p.id});
 assert.equal((await codes(null,{action:'issue',id})).status,401);
 assert.equal((await codes('m1',{action:'issue',id})).status,409);
 const first=await (await codes('c1',{action:'issue',id})).json();
 assert.match(first.code,/^[A-F0-9]{10}$/);
 assert.equal((await (await codes('c1',{action:'issue',id})).json()).code,first.code);
 assert.equal((await (await codes('c2',undefined,'?promo='+id)).json()).status,'none');
 for(const [who,code] of [['m2',first.code],['c1',first.code],['m1','0000000000'],['m1',"' OR 1=1"]])assert.ok((await codes(who,{action:'redeem',code})).status>=400);
 const ok=await codes('m1',{action:'redeem',code:first.code.toLowerCase().replace(/^(.{5})/,'$1 - ')});
 assert.equal(ok.status,200);assert.equal((await ok.json()).discount,20);
 assert.equal((await codes('m1',{action:'redeem',code:first.code})).status,409);
 assert.equal((await (await codes('c1',undefined,'?promo='+id)).json()).status,'used');
 assert.equal((await (await codes('c1',{action:'issue',id})).json()).status,'used');
 const mine=await (await s.biz('m1')).json();
 assert.equal(mine.promotions[0].redeemed,1);assert.ok(!JSON.stringify(mine).includes('viewer'));
 const late=(await (await codes('c2',{action:'issue',id})).json()).code;
 s.db.exec('UPDATE promo_activity SET expires=1 WHERE redeemed IS NULL');
 assert.equal((await codes('m1',{action:'redeem',code:late})).status,409);
 const again=(await (await codes('c2',{action:'issue',id})).json()).code;
 assert.notEqual(again,late);
 await s.biz('m1',{action:'withdraw',id});
 assert.equal((await codes('m1',{action:'redeem',code:again})).status,409);
 await s.biz('c1',{action:'erase'});
 assert.equal(s.db.prepare('SELECT count(*) n FROM promo_activity').get().n,1);
});
test('A 2x1 keeps its kind for people, the merchant and the reviewer, and is erased with the account',async t=>{
 const s=setup(t),pair=(extra={})=>promo('p-1',{discount:50,kind:'2x1',terms:'Pizzas\nPagas la de mayor precio',...extra});
 await s.biz('u1',company());
 for(const bad of [pair({discount:20}),pair({kind:'3x2'}),pair({kind:null})])assert.equal((await s.biz('u1',bad)).status,400);
 assert.equal((await s.biz('u1',pair())).status,200);assert.equal((await s.biz('u1',pair())).status,200);
 assert.equal((await s.biz('u1',promo('p-1',{discount:50,terms:'Pizzas\nPagas la de mayor precio'}))).status,200);
 const waiting=await pending(s);assert.deepEqual(waiting.map(o=>o.kind).sort(),['2x1',null]);
 await s.admin({action:'manage',op:'approve',id:waiting.find(o=>o.kind).id});
 const [live]=await s.feed();assert.deepEqual([live.kind,live.discount],['2x1',50]);
 const mine=await (await s.biz('u1')).json();assert.deepEqual(mine.promotions.map(v=>v.kind||'').sort(),['','2x1']);
 const code=await (await s.send('/mobile/v1/codes',token('u2'),{action:'issue',id:live.id})).json();
 assert.equal((await (await s.send('/mobile/v1/codes',token('u1'),{action:'redeem',code:code.code})).json()).kind,'2x1');
 await s.biz('u1',{action:'erase'});
 assert.equal(s.db.prepare("SELECT count(*) n FROM company_records WHERE kind='promo-kind'").get().n,0);
});
