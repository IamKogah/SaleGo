import {test,before,after,beforeEach} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,collection,query,where,limit,getDoc,getDocs,setDoc,updateDoc,deleteDoc,writeBatch,serverTimestamp,Timestamp} from 'firebase/firestore';
import {initializeApp,deleteApp} from 'firebase/app';import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,signOut,signInWithEmailAndPassword,deleteUser} from 'firebase/auth';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:19099')throw Error('Solo emuladores dedicados');
const sender=process.env.SALEGO_TEST_SENDER_UID||'sender-fixture';
if(['alice-test','bob-test','admin-test','unverified-test'].includes(sender))throw Error('Emisor debe ser distinto');
const A='alice-test',B='bob-test',AD='admin-test',U='unverified-test';let env;
const values=Object.fromEntries(['fav','mine','cards61','ledger-v2','only','dark-v2','alerts-prefs-v1','alerts-read-v1','personal63'].map(k=>[k,'null']));
const sync=()=>({schema:1,closed:false,values,updatedAt:serverTimestamp()});const closed=()=>({schema:1,closed:true,updatedAt:serverTimestamp()});
const id=uid=>uid+'_'+'a'.repeat(32);const device=uid=>({uid,endpoint:'https://fcm.googleapis.com/fcm/send/synthetic',p256dh:'B'+'A'.repeat(86),auth:'A'.repeat(22),prefs:{new:true,expiry:true,favorites:true,today:false,only:true,days:3,start:'22:00',end:'08:00'},interests:[],banks:[],cards:[],favorites:[],updatedAt:serverTimestamp()});
const review=uid=>({offerId:'synthetic',status:'review',note:'Synthetic',updatedBy:uid,updatedAt:serverTimestamp()});
const plan=uid=>({plan:'plus',until:Timestamp.fromMillis(Date.now()+86400000),updatedBy:uid,updatedAt:serverTimestamp(),source:'pilot'});
const campaign=()=>({kind:'sponsor',title:'Test',text:'Test',url:'https://example.invalid/',updatedAt:serverTimestamp()});
const rev='a'.repeat(64), state='d_'+'b'.repeat(64);
function db(uid){return uid?env.authenticatedContext(uid,{email:`${uid}@example.invalid`,email_verified:uid!==U}).firestore():env.unauthenticatedContext().firestore()}
function ref(uid,c,k){return doc(db(uid),c,k)};const get=(u,c,k)=>getDoc(ref(u,c,k));const set=(u,c,k,v)=>setDoc(ref(u,c,k),v);const del=(u,c,k)=>deleteDoc(ref(u,c,k));
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-salego-68',firestore:{host:'127.0.0.1',port:18080,rules:readFileSync(process.env.SALEGO_RULES_TEST,'utf8')}})});after(async()=>{if(env)await env.cleanup()});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async ctx=>{const d=ctx.firestore();for(const [c,k,v] of [['salegoSync',A,sync()],['salegoSync',B,sync()],['salegoPush62',id(A),device(A)],['salegoPush62',id(B),device(B)],['salegoAdmins64',AD,{enabled:true}],['salegoReviews64',rev,review(AD)],['salegoPlans65',A,plan(AD)],['salegoPlans65',B,plan(AD)],['salegoCampaigns65','test',campaign()],['salegoPushState62',state,{json:'{}'}]])await setDoc(doc(d,c,k),v)})});
const allow=(name,fn)=>test(name,async()=>{await assertSucceeds(fn())});const deny=(name,fn)=>test(name,async()=>{await assertFails(fn())});
allow('Sync propietario lee',()=>get(A,'salegoSync',A));allow('Sync propietario escribe',()=>set(A,'salegoSync',A,sync()));deny('Sync ajeno lee',()=>get(A,'salegoSync',B));deny('Sync ajeno escribe',()=>set(A,'salegoSync',B,sync()));deny('Sync ajeno borra',()=>del(A,'salegoSync',B));deny('Sync anónimo',()=>get(null,'salegoSync',A));deny('Sync emisor no lee',()=>get(sender,'salegoSync',A));deny('Sync no permite enumeración global',()=>getDocs(collection(db(A),'salegoSync')));deny('Sync campos extra',()=>set(A,'salegoSync',A,{...sync(),secret:'x'}));
test('Sync cierre irreversible y preferencias retiradas',async()=>{await assertSucceeds(set(A,'salegoSync',A,closed()));const result=await assertSucceeds(get(A,'salegoSync',A));assert.equal(result.data().closed,true);assert.equal(Object.hasOwn(result.data(),'values'),false);await assertFails(set(A,'salegoSync',A,sync()));await assertFails(del(A,'salegoSync',A))});
allow('Push propietario lee',()=>get(A,'salegoPush62',id(A)));allow('Push propietario actualiza',()=>set(A,'salegoPush62',id(A),device(A)));allow('Push propietario crea',()=>set(A,'salegoPush62',A+'_'+'b'.repeat(32),device(A)));allow('Push propietario revoca',()=>del(A,'salegoPush62',id(A)));allow('Push propietario lista sus dispositivos',()=>getDocs(query(collection(db(A),'salegoPush62'),where('uid','==',A))));deny('Push ajeno lee',()=>get(A,'salegoPush62',id(B)));deny('Push ajeno escribe',()=>set(A,'salegoPush62',id(B),device(B)));deny('Push ajeno borra',()=>del(A,'salegoPush62',id(B)));deny('Push anónimo lee',()=>get(null,'salegoPush62',id(A)));deny('Push dueño inmutable',()=>set(A,'salegoPush62',id(A),device(B)));deny('Push correo no verificado',()=>set(U,'salegoPush62',id(U),device(U)));deny('Push lista global usuario',()=>getDocs(collection(db(A),'salegoPush62')));allow('Emisor consulta suscripciones',()=>getDocs(query(collection(db(sender),'salegoPush62'),limit(201))));deny('Emisor no modifica suscripciones',()=>set(sender,'salegoPush62',id(A),device(A)));allow('Emisor lee estado',()=>get(sender,'salegoPushState62',state));allow('Emisor escribe estado',()=>set(sender,'salegoPushState62',state,{json:'{}'}));deny('Usuario no lee estado emisor',()=>get(A,'salegoPushState62',state));deny('Usuario no escribe estado emisor',()=>set(A,'salegoPushState62',state,{json:'{}'}));
deny('Usuario no se asigna Admin',()=>set(A,'salegoAdmins64',A,{enabled:true}));allow('Admin consulta su rol',()=>get(AD,'salegoAdmins64',AD));deny('Usuario no escribe revisión',()=>set(A,'salegoReviews64',rev,review(A)));deny('Usuario no enumera revisiones',()=>getDocs(query(collection(db(A),'salegoReviews64'),limit(500))));allow('Admin escribe revisión',()=>set(AD,'salegoReviews64',rev,review(AD)));allow('Admin enumera revisiones',()=>getDocs(query(collection(db(AD),'salegoReviews64'),limit(500))));
allow('Plus propio lee plan',()=>get(A,'salegoPlans65',A));deny('Plus ajeno lee plan',()=>get(A,'salegoPlans65',B));deny('Usuario no se asigna Plus',()=>set(A,'salegoPlans65',A,plan(A)));allow('Admin gestiona piloto',()=>set(AD,'salegoPlans65',A,plan(AD)));allow('Admin enumera planes',()=>getDocs(query(collection(db(AD),'salegoPlans65'),limit(500))));deny('Usuario no enumera planes',()=>getDocs(query(collection(db(A),'salegoPlans65'),limit(500))));deny('Usuario no crea campaña',()=>set(A,'salegoCampaigns65','new',campaign()));allow('Admin crea campaña',()=>set(AD,'salegoCampaigns65','new',campaign()));deny('Ruta desconocida',()=>set(A,'unknown','test',{x:1}));
test('Auth sintético: alta, salida, acceso y eliminación',async()=>{const app=initializeApp({projectId:'demo-salego-68',apiKey:'fake-emulator-key',authDomain:'demo-salego-68.firebaseapp.com'},'auth68');try{const a=getAuth(app);connectAuthEmulator(a,'http://127.0.0.1:19099',{disableWarnings:true});const email='test@example.invalid',pw='synthetic-12345';let u=(await createUserWithEmailAndPassword(a,email,pw)).user;await signOut(a);assert.equal(a.currentUser,null);await assert.rejects(signInWithEmailAndPassword(a,email,'wrong-password'));const v=(await signInWithEmailAndPassword(a,email,pw)).user;assert.equal(u.uid,v.uid);await deleteUser(v);assert.equal(a.currentUser,null);await assert.rejects(signInWithEmailAndPassword(a,email,pw));}finally{await deleteApp(app)}});

// Extensión: casos obtenidos de las reglas compartidas; todos usan datos sintéticos.
allow('Sync puede cerrar cuenta sin respaldo previo',()=>set(U,'salegoSync',U,closed()));
deny('Sync propietario no puede eliminar marcador',()=>del(A,'salegoSync',A));
deny('Sync timestamp de cliente inválido',()=>set(A,'salegoSync',A,{...sync(),updatedAt:Timestamp.fromMillis(0)}));
deny('Sync tamaño personalización excedido',()=>set(A,'salegoSync',A,{...sync(),values:{...values,personal63:'x'.repeat(8001)}}));
deny('Sync valores no son strings',()=>set(A,'salegoSync',A,{...sync(),values:{...values,fav:[]}}));
deny('Sync no puede retirar personalización de esquema existente',()=>{const v={...values};delete v.personal63;return set(A,'salegoSync',A,{...sync(),values:v})});
allow('Sync legado sin personalización permite creación',()=>{const v={...values};delete v.personal63;return set(U,'salegoSync',U,{...sync(),values:v})});
deny('Emisor no puede crear respaldo propio',()=>set(sender,'salegoSync',sender,sync()));
deny('Push ID inválido',()=>set(A,'salegoPush62',A+'_invalid',device(A)));
deny('Push sin HTTPS',()=>set(A,'salegoPush62',id(A),{...device(A),endpoint:'http://example.invalid/push'}));
deny('Push horario inválido',()=>set(A,'salegoPush62',id(A),{...device(A),prefs:{...device(A).prefs,start:'24:00'}}));
deny('Push intereses excesivos',()=>set(A,'salegoPush62',id(A),{...device(A),interests:Array(31).fill('synthetic')}));
test('Push cuenta cerrada rechaza nuevas suscripciones y permite revocación',async()=>{await assertSucceeds(set(A,'salegoSync',A,closed()));await assertFails(set(A,'salegoPush62',A+'_'+'b'.repeat(32),device(A)));await assertFails(set(A,'salegoPush62',id(A),device(A)));await assertSucceeds(del(A,'salegoPush62',id(A)))});
deny('Emisor no borra suscripciones',()=>del(sender,'salegoPush62',id(A)));
deny('Emisor no enumera estado interno',()=>getDocs(collection(db(sender),'salegoPushState62')));
deny('Emisor no introduce campos en estado interno',()=>set(sender,'salegoPushState62',state,{json:'{}',other:1}));
deny('Admin no cambia rol propio',()=>set(AD,'salegoAdmins64',AD,{enabled:true}));
deny('Admin no lee respaldo privado de terceros',()=>get(AD,'salegoSync',A));
test('Admin revocado no accede a revisiones',async()=>{await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'salegoAdmins64',AD),{enabled:false}));await assertFails(get(AD,'salegoReviews64',rev));await assertFails(set(AD,'salegoPlans65',A,plan(AD)))});
test('Admin no verificado aunque tenga rol',async()=>{await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'salegoAdmins64',U),{enabled:true}));await assertFails(get(U,'salegoReviews64',rev));await assertFails(set(U,'salegoPlans65',A,plan(U)))});
deny('Admin revisión no puede suplantar autor',()=>set(AD,'salegoReviews64',rev,review(A)));
deny('Admin revisión requiere límite de consulta',()=>getDocs(collection(db(AD),'salegoReviews64')));
deny('Admin revisión consulta demasiado grande',()=>getDocs(query(collection(db(AD),'salegoReviews64'),limit(501))));
deny('Admin plan Plus vencido',()=>set(AD,'salegoPlans65',A,{...plan(AD),until:Timestamp.fromMillis(Date.now()-86400000)}));
deny('Admin plan Plus duración excesiva',()=>set(AD,'salegoPlans65',A,{...plan(AD),until:Timestamp.fromMillis(Date.now()+32*86400000)}));
deny('Emisor no lee planes',()=>get(sender,'salegoPlans65',A));
allow('Usuario autenticado lee campañas',()=>getDocs(query(collection(db(A),'salegoCampaigns65'),limit(30))));
deny('Campañas anónimo',()=>get(null,'salegoCampaigns65','test'));
deny('Campañas emisor',()=>get(sender,'salegoCampaigns65','test'));
deny('Campañas consulta sin límite',()=>getDocs(collection(db(A),'salegoCampaigns65')));
deny('Campañas usuario no elimina',()=>del(A,'salegoCampaigns65','test'));
allow('Campañas admin elimina',()=>del(AD,'salegoCampaigns65','test'));

// La versión base caracteriza el comportamiento actual; la candidata exige denegación.
test('Push cierre y alta simultáneos: caracterización base / protección candidata',async()=>{const d=db(A),b=writeBatch(d);b.set(doc(d,'salegoSync',A),closed());b.set(doc(d,'salegoPush62',A+'_'+'b'.repeat(32)),device(A));if(process.env.SALEGO_EXPECT_ATOMIC_GUARD==='1')await assertFails(b.commit());else await assertSucceeds(b.commit());});

 // Privacy 6.8: characterize the unchanged baseline and require the candidate guard.
 const privacy68=process.env.SALEGO_EXPECT_ATOMIC_GUARD==='1';
 const guarded68=fn=>privacy68?assertFails(fn()):assertSucceeds(fn());
 const cleanup68=fn=>privacy68?assertSucceeds(fn()):assertFails(fn());
 test('Privacy: closed owner no longer reads own plan or campaigns',async()=>{
   await assertSucceeds(set(A,'salegoSync',A,closed()));
   await guarded68(()=>get(A,'salegoPlans65',A));
   await guarded68(()=>get(A,'salegoCampaigns65','test'));
   await guarded68(()=>getDocs(query(collection(db(A),'salegoCampaigns65'),limit(30))));
 });
 test('Privacy: closed admin cannot read role or administer',async()=>{
   await assertSucceeds(set(AD,'salegoSync',AD,closed()));
   await guarded68(()=>get(AD,'salegoAdmins64',AD));
   await guarded68(()=>get(AD,'salegoReviews64',rev));
   await guarded68(()=>getDocs(query(collection(db(AD),'salegoReviews64'),limit(500))));
   await guarded68(()=>set(AD,'salegoReviews64',rev,review(AD)));
   await guarded68(()=>set(AD,'salegoPlans65',B,plan(AD)));
   await guarded68(()=>set(AD,'salegoCampaigns65','new',campaign()));
   await guarded68(()=>del(AD,'salegoCampaigns65','test'));
 });
 test('Privacy: cannot reactivate Plus for a closed target',async()=>{
   await assertSucceeds(set(A,'salegoSync',A,closed()));
   await guarded68(()=>set(AD,'salegoPlans65',A,plan(AD)));
 });
 test('Privacy: owner can clean own plan only after closure',async()=>{
   await assertFails(del(A,'salegoPlans65',A));
   await assertSucceeds(set(A,'salegoSync',A,closed()));
   await cleanup68(()=>del(A,'salegoPlans65',A));
   await assertFails(del(A,'salegoPlans65',B));
   await assertFails(del(AD,'salegoPlans65',A));
   await assertFails(del(sender,'salegoPlans65',B));
 });
 test('Privacy: closed admin can remove own role only',async()=>{
   await assertFails(del(AD,'salegoAdmins64',AD));
   await assertSucceeds(set(AD,'salegoSync',AD,closed()));
   await cleanup68(()=>del(AD,'salegoAdmins64',AD));
   await assertFails(del(A,'salegoAdmins64',AD));
   await assertFails(set(AD,'salegoAdmins64',AD,{enabled:true}));
 });
 test('Privacy: atomic admin closure and write',async()=>{
   const d=db(AD),b=writeBatch(d);
   b.set(doc(d,'salegoSync',AD),closed());
   b.set(doc(d,'salegoReviews64',rev),review(AD));
   await guarded68(()=>b.commit());
 });
 test('Privacy: atomic admin closure and own Plus activation',async()=>{
   const d=db(AD),b=writeBatch(d);
   b.set(doc(d,'salegoSync',AD),closed());
   b.set(doc(d,'salegoPlans65',AD),plan(AD));
   await guarded68(()=>b.commit());
 });
 test('Privacy: cleanup retries are allowed for closed owner only',async()=>{
   await assertSucceeds(set(A,'salegoSync',A,closed()));
   await cleanup68(()=>del(A,'salegoPlans65',A));
   await cleanup68(()=>del(A,'salegoPlans65',A));
   await cleanup68(()=>del(A,'salegoAdmins64',A));
   await assertFails(del(A,'salegoSync',A));
 });

 // Exercise the actual browser helper against the isolated Firestore emulator.
 test('Privacy: browser cleanup helper batches own plan and role, retries safely',async()=>{
   const {runInNewContext}=await import('node:vm');
   const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
   const source=html.match(/async function cleanupClosedAccount68\(uid\)\{[^\n]+\}/)?.[0];
   assert.ok(source,'Missing browser cleanup helper');
   await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'salegoPlans65',AD),plan(AD)));
   const account60={auth:{currentUser:{uid:AD}}};
   const cleanup=runInNewContext(source+'; cleanupClosedAccount68',{account60,db61:async()=>db(AD),cloud61:{sdk:{writeBatch,doc}}});
   await assert.rejects(cleanup(A));
   await assertFails(cleanup(AD));
   await assertSucceeds(set(AD,'salegoSync',AD,closed()));
   await cleanup68(()=>cleanup(AD));
   await cleanup68(()=>cleanup(AD));
   await env.withSecurityRulesDisabled(async ctx=>{
     const d=ctx.firestore();
     assert.equal((await getDoc(doc(d,'salegoAdmins64',AD))).exists(),!privacy68);
     assert.equal((await getDoc(doc(d,'salegoPlans65',AD))).exists(),!privacy68);
     assert.equal((await getDoc(doc(d,'salegoPlans65',A))).exists(),true);
     assert.equal((await getDoc(doc(d,'salegoPlans65',B))).exists(),true);
   });
 });
 test('Privacy: browser cleanup precedes Auth deletion',()=>{
   const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
   const flow=html.match(/else if\(k==='delete'&&u\)\{[^\n]+/)[0];
   const steps=['await closeCloudAccount61(uid)','await cleanupClosedAccount68(uid)','accountClearLocal60(uid,true)','await s.deleteUser(u)'];
   const positions=steps.map(x=>flow.indexOf(x));
   assert.ok(positions.every((x,i)=>x>=0&&(i===0||x>positions[i-1])));
 });
