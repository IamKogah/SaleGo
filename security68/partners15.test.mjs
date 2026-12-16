import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,setDoc,deleteDoc,getDocs,getDocFromServer,serverTimestamp,Timestamp,runTransaction} from 'firebase/firestore';
import {readFileSync} from 'node:fs';

const projectId='demo-salego-partners15';
if(process.env.GCLOUD_PROJECT!==projectId || process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18081')
  throw Error('Requires isolated Partners demo');
let env;
const operator=(uid,verified=true)=>env.authenticatedContext(uid,{email_verified:verified}).firestore();
const ticket=(db,id,org='A')=>doc(db,'organizations',org,'redeemed',id);
const receipt=uid=>({operator:uid,at:serverTimestamp()});
const seed=(path,data)=>env.withSecurityRulesDisabled(ctx=>setDoc(doc(ctx.firestore(),'organizations/A/'+path),data));

before(async()=>{
 env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:18081,
  rules:readFileSync(new URL('./partners15.fixture.rules',import.meta.url),'utf8')}});
 await env.clearFirestore();
 for(const id of ['one','two','revoked'])await seed('operators/'+id,{active:true});
 const time=seconds=>Timestamp.fromMillis(Date.now()+seconds*1000);
 for(const id of ['race','active','expired','future','disabled'])
  await seed('issued/'+id,{start:time(id==='future'?3600:-3600),end:time(id==='expired'?-1:7200),enabled:id!=='disabled'});
});
after(async()=>{await env?.cleanup()});

test('eight concurrent transactions for one grant yield one receipt',async()=>{
 const attempts=Array.from({length:8},(_,i)=>{
  const uid=i%2?'one':'two',db=operator(uid),ref=ticket(db,'race');
  return runTransaction(db,async tx=>{
   if((await tx.get(ref)).exists())return false;
   tx.set(ref,receipt(uid));
   return true;
  });
 });
 const results=await Promise.all(attempts);
 assert.equal(results.filter(Boolean).length,1);
 const ref=ticket(operator('one'),'race');
 assert.ok((await getDocFromServer(ref)).exists());
 await assertFails(setDoc(ref,receipt('one')));
 await assertFails(deleteDoc(ref));
});
test('role revoked while session is open',async()=>{
 const db=operator('revoked'),ref=ticket(db,'active');
 assert.equal((await getDocFromServer(ref)).exists(),false);
 await seed('operators/revoked',{active:false});
 await assertFails(getDocFromServer(ref));
 await assertFails(setDoc(ref,receipt('revoked')));
 await assertFails(setDoc(doc(db,'organizations/A/operators/revoked'),{active:true}));
});
test('tenant, verified identity and payload boundaries',async()=>{
 const db=operator('one'),ref=ticket(db,'active');
 await assertFails(getDocFromServer(ticket(db,'active','B')));
 await assertFails(getDocs(collection(db,'organizations/A/redeemed')));
 await assertFails(setDoc(ticket(operator('one',false),'active'),receipt('one')));
 await assertFails(setDoc(ticket(env.unauthenticatedContext().firestore(),'active'),receipt('one')));
 await assertFails(setDoc(ref,receipt('two')));
 await assertFails(setDoc(ref,{...receipt('one'),amount:1}));
 await assertFails(setDoc(doc(db,'salegoPlans65/one'),{plan:'plus'}));
});
test('no expired, future, revoked or self-issued grants',async()=>{
 const db=operator('one');
 for(const id of ['expired','future','disabled','missing'])
  await assertFails(setDoc(ticket(db,id),receipt('one')));
 await assertFails(setDoc(doc(db,'organizations/A/issued/missing'),{enabled:true}));
});
