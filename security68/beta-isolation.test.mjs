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
