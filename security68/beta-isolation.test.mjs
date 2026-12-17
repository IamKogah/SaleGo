import {test,before,after,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,setDoc,updateDoc,deleteDoc,serverTimestamp,Timestamp} from 'firebase/firestore';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18081')throw Error('Dedicated local emulator required');
const projectId='demo-salego-beta-isolated';
let env;
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:18081,rules:readFileSync(new URL('../firebase-beta/firestore.candidate.rules',import.meta.url),'utf8')}})});
after(async()=>env?.cleanup());
const db=(uid,claim=true)=>uid?env.authenticatedContext(uid,claim?{salego_beta:true}:{}).firestore():env.unauthenticatedContext().firestore();
const ref=(uid,id,claim=true,c='salegoSync')=>doc(db(uid,claim),c,id);
const values=Object.fromEntries(['fav','mine','cards61','ledger-v2','only','dark-v2','alerts-prefs-v1','alerts-read-v1','personal63'].map(k=>[k,'null']));
const payload=()=>({schema:1,closed:false,updatedAt:serverTimestamp(),values});
beforeEach(async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async c=>{
   const d=c.firestore();
   for(const id of ['alice','bob','expired','revoked','no-claim']){
     await setDoc(doc(d,'salegoBetaMembers',id),{active:id!=='revoked',expiresAt:Timestamp.fromMillis(Date.now()+(id==='expired'?-60000:600000))});
     await setDoc(doc(d,'salegoSync',id),payload());
   }
 });
});
test('admitted verified user can read and write only their record',async()=>{
 await assertSucceeds(getDoc(ref('alice','alice')));
 await assertSucceeds(setDoc(ref('alice','alice'),payload()));
 await assertFails(getDoc(ref('alice','bob')));
 await assertFails(setDoc(ref('alice','bob'),payload()));
 await assertFails(getDocs(collection(db('alice'),'salegoSync')));
});
test('anonymous, unadmitted, revoked, expired or missing-claim user is denied',async()=>{
 for(const [uid,claim] of [[null,false],['stranger',true],['revoked',true],['expired',true],['no-claim',false]]) {
   const id=uid||'alice'; await assertFails(getDoc(ref(uid,id,claim))); await assertFails(setDoc(ref(uid,id,claim),payload()));
 }
});
test('no client can modify or read membership, elevate admin or premium, or add push devices',async()=>{
 for(const c of ['salegoBetaMembers','salegoAdmins64','salegoPlans65','salegoPush62','salegoCampaigns65']){
   await assertFails(getDoc(ref('alice','alice',true,c)));
   await assertFails(setDoc(ref('alice','alice',true,c),{active:true,enabled:true,plan:'plus'}));
 }
});
test('revocation takes effect even with existing valid claim',async()=>{
 const own=ref('alice','alice');
 await assertSucceeds(getDoc(own));
 await env.withSecurityRulesDisabled(async c=>updateDoc(doc(c.firestore(),'salegoBetaMembers','alice'),{active:false}));
 await assertFails(getDoc(own)); await assertFails(setDoc(own,payload()));
});
test('validate schema and prevent client deletion or reopening closed data',async()=>{
 const own=ref('alice','alice');
 await assertFails(setDoc(own,{...payload(),admin:true}));
 await assertFails(setDoc(own,{...payload(),updatedAt:Timestamp.fromMillis(0)}));
 await assertFails(deleteDoc(own));
 await assertSucceeds(setDoc(own,{schema:1,closed:true,updatedAt:serverTimestamp()}));
 await assertFails(setDoc(own,payload()));
});

import {exchange} from '../firebase-beta/identity.mjs';
import {createHmac} from 'node:crypto';
import {initializeApp,deleteApp} from 'firebase/app';
import {initializeAuth,inMemoryPersistence,connectAuthEmulator,signInWithCustomToken,signOut} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,getDocFromServer} from 'firebase/firestore';
import integration from '../beta-access/integration.mjs';

test('GitHub session → isolated Auth → owner sync, revoked while signed in',async()=>{
 assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:19099');
 const origin='https://beta.example.test', key=Buffer.alloc(32,7);
 const mac=value=>createHmac('sha256',key).update(value).digest('base64url');
 const config={BETA_ORIGIN:origin,BETA_SESSION_KEY:key.toString('base64url'),
   BETA_ALLOWED_GITHUB_IDS:'123,456',GITHUB_CLIENT_ID:'demo',GITHUB_CLIENT_SECRET:'demo'};
 function cookie(id,ttl=600){
   const data=id+'.'+(Math.floor(Date.now()/1000)+ttl);
   return '__Host-salego-beta-session='+data+'.'+mac(origin+'/'+data);
 }
 const headers={Origin:origin,Cookie:cookie('123')};
 const req=(overrides={},body)=>new Request(origin+'/_beta/identity',{method:'POST',headers:{...headers,...overrides},body});
 const member={uid:'alice',active:true,expiresAt:Date.now()+600000};
 let count=0;
 const authority={projectId,lookup:async profile=>profile===mac('local-profile:'+origin+'/123')?member:null,
   issue(uid,claims){
     count++;
     // Unsigned custom tokens are accepted only by the local Auth emulator.
     const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
     return encode({alg:'none',typ:'JWT'})+'.'+encode({uid,claims,aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit'})+'.';
   }};
 const login=r=>exchange(r,config,authority);
 for(const r of [req({Cookie:''}),req({Cookie:cookie('456')}),req({Cookie:cookie('789')}),
     req({Cookie:cookie('123',-1)}),req({Origin:'https://other.example'}),req({},'uid=bob')]){
   await assert.rejects(login(r),/Denied/);
 }
 await assert.rejects(exchange(req(),config,{...authority,projectId:'salego-beta'}),/Denied/);
 assert.equal(count,0);
 const app=initializeApp({apiKey:'demo',projectId},'private-test');
 try {
   const auth=initializeAuth(app,{persistence:inMemoryPersistence});
   connectAuthEmulator(auth,'http://127.0.0.1:19099',{disableWarnings:true});
   const store=getFirestore(app);
   connectFirestoreEmulator(store,'127.0.0.1',18081);
   const {user}=await signInWithCustomToken(auth,await login(req()));
   assert.equal(user.uid,'alice');
   const own=doc(store,'salegoSync','alice');
   await setDoc(own,{...payload(),values:{...values,personal63:'{"theme":"dark"}'}});
   assert.equal((await getDocFromServer(own)).data().values.personal63,'{"theme":"dark"}');
   await assertFails(getDocFromServer(doc(store,'salegoSync','bob')));
   member.active=false;
   await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'salegoBetaMembers','alice'),{active:false}));
   await assert.rejects(login(req()),/Denied/);
   assert.equal(count,1);
   await assertFails(getDocFromServer(own));
   await assertFails(setDoc(own,payload()));
   await signOut(auth);
   assert.equal(auth.currentUser,null);
   await assertFails(getDocFromServer(own));
 } finally {await deleteApp(app)}
});

test('admitted private session cannot install SW or cache profile metadata',async()=>{
 const origin='https://beta.example.test',key=Buffer.alloc(32,8);
 const data='123.'+(Math.floor(Date.now()/1000)+300);
 const Cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
 const config={BETA_ORIGIN:origin,BETA_SESSION_KEY:key.toString('base64url'),BETA_ALLOWED_GITHUB_IDS:'123',
   GITHUB_CLIENT_ID:'demo',GITHUB_CLIENT_SECRET:'demo',ASSETS:{fetch:async()=>Response.json({build:'demo'})}};
 for(const [path,status] of [['/sw.js',404],['/version.json',200],['/_beta/identity',404]]){
   const res=await integration.fetch(new Request(origin+path,{headers:{Cookie}}),config);
   assert.equal(res.status,status);
   assert.match(res.headers.get('cache-control'),/no-store/);
 }
});

import {runTransaction} from 'firebase/firestore';
test('e11.1 transaction merges two devices, blocks divergent preferences and stops on session change',async()=>{
 const source=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 const helpers=source.slice(source.indexOf('const syncKeys61='),source.indexOf('const metaKey61='));
 const transaction=source.match(/const result=await s\.runTransaction\(db,async tx=>[^\n]+/)[0];
 // Exercise the reviewed application code against local Firestore, without
 // loading its browser bootstrap or any site configuration.
 const sync=Function('s',helpers+`
   return async function(db,ref,changes,active=()=>true){
     const current61=active,readMeta61=()=>({enabled:true}),uid='alice',gen=1;
     const meta={base:empty61()},local={...empty61(),...changes};
     ${transaction}
     return result;
   }`)({runTransaction,serverTimestamp});
 const device=()=>{const store=db('alice');return [store,doc(store,'salegoSync','alice')]};
 const a=device(),b=device();
 await Promise.all([sync(...a,{fav:['first']}),sync(...b,{fav:['second']})]);
 const read=async()=> (await getDocFromServer(a[1])).data().values;
 assert.deepEqual(JSON.parse((await read()).fav),['first','second']);
 await sync(...a,{only:true});
 const conflict=await sync(...b,{only:false,mine:['Itaú']});
 assert.deepEqual(conflict.conflicts,['only']);
 assert.equal((await read()).mine,'null');
 let checks=0;
 await assert.rejects(sync(...b,{mine:['Itaú']},()=>++checks===1),/Sesión cambiada/);
 assert.equal((await read()).mine,'null');
});
