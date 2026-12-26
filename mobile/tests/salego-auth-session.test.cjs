'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createSession,cleanRecord,SLOT}=require('../src/salego/auth-session-core');
const profile={uid:'u',email:'demo@example.invalid',expiresAt:10_000};
const credential=(provider='password',refreshToken='test-token')=>({status:'verified',profile,provider,refreshToken});
function vault(initial=null){
 let data=initial,read=0,write=0,remove=0;
 return {storage:{available:async()=>true,read:async slot=>{assert.equal(slot,SLOT);read++;return data},write:async(slot,v)=>{assert.equal(slot,SLOT);write++;data=v},remove:async slot=>{assert.equal(slot,SLOT);remove++;data=null}},value:()=>data,counts:()=>({read,write,remove})};
}
function client(overrides={}){return {checkProject:async()=>{},loginSession:async()=>credential(),googleSession:async()=>credential('google.com'),refreshSession:async r=>credential(r.provider,'rotated'),...overrides}}
test('MX-20 el registro de Keychain excluye correo, ID token, contraseña y permisos',()=>{
 const clean=cleanRecord({version:1,project:'salego-beta',uid:'u',provider:'password',refreshToken:'test-token',email:'demo@example.invalid',password:'test',idToken:'discard',role:'admin'});
 assert.deepEqual(clean,{version:1,project:'salego-beta',uid:'u',provider:'password',refreshToken:'test-token'});
 assert.equal(cleanRecord({...clean,project:'production'}),null);
 assert.equal(cleanRecord({...clean,provider:'unknown'}),null);
});
test('MX-20 sesión en memoria renueva sin SecureStore y no expone refresh a interfaz',async()=>{
 const s=createSession({client:client()});
 assert.equal(await s.available(),false);
 const r=await s.login('mail','password');
 assert.deepEqual(r,{status:'verified',profile:{...profile,provider:'password',remembered:false}});
 assert.deepEqual(await s.restore(),{...profile,provider:'password',remembered:false});
 await s.logout();assert.equal(await s.restore(),null);
});
test('MX-20 recordar requiere consentimiento y almacén cifrado disponible',async()=>{
 const s=createSession({client:client()});
 await assert.rejects(s.login('mail','password',false,true),{code:'SESSION_STORAGE'});
 const v=vault(),a=createSession({client:client(),storage:v.storage});
 await a.login('mail','password',false,false);
 assert.equal(v.value(),null);
 await a.login('mail','password',false,true);
 assert.equal(JSON.parse(v.value()).refreshToken,'test-token');
 assert.equal(JSON.parse(v.value()).email,undefined);
 assert.equal(v.counts().write,1);
});
test('MX-20 restaura sesión guardada al reiniciar solo tras comprobación y rota refresh',async()=>{
 const v=vault(),a=createSession({client:client(),storage:v.storage});
 await a.login('mail','password',false,true);
 const b=createSession({client:client(),storage:v.storage});
 const r=await b.restore();
 assert.equal(r.remembered,true);assert.equal(r.email,profile.email);
 assert.equal(JSON.parse(v.value()).refreshToken,'rotated');
 await b.logout();assert.equal(v.value(),null);
 assert.equal(await createSession({client:client(),storage:v.storage}).restore(),null);
});
test('MX-20 sesión inválida se elimina y no se restaura identidad sin conexión',async()=>{
 const v=vault(),a=createSession({client:client(),storage:v.storage});
 await a.login('mail','password',false,true);
 const bad=createSession({client:client({refreshSession:async()=>{throw Object.assign(Error('test'),{code:'TOKEN_EXPIRED'})}}),storage:v.storage});
 assert.equal(await bad.restore(),null);assert.equal(v.value(),null);
 await a.login('mail','password',false,true);
 const offline=createSession({client:client({refreshSession:async()=>{throw Object.assign(Error('test'),{code:'NETWORK'})}}),storage:v.storage});
 await assert.rejects(offline.restore(),{code:'NETWORK'});assert.ok(v.value());
});
test('MX-20 no se aceptan registros manipulados ni identidad distinta al renovar',async()=>{
 let called=0;const v=vault(JSON.stringify({version:1,project:'other',uid:'u',provider:'password',refreshToken:'test'}));
 const a=createSession({client:client({refreshSession:async()=>{called++;return credential()}}),storage:v.storage});
 assert.equal(await a.restore(),null);assert.equal(called,0);assert.equal(v.value(),null);
 await a.login('mail','password',false,true);
 const b=createSession({client:client({refreshSession:async()=>({...credential(),profile:{...profile,uid:'someone-else'}})}),storage:v.storage});
 assert.equal(await b.restore(),null);assert.equal(v.value(),null);
});
test('MX-20 cancelar Google no intercambia credenciales y preflight va primero',async()=>{
 const events=[];
 const a=createSession({client:client({checkProject:async()=>events.push('preflight'),googleSession:async()=>{events.push('exchange');return credential('google.com')}})});
 assert.deepEqual(await a.google(async()=>{events.push('chooser');return null}),{status:'cancelled'});
 assert.deepEqual(events,['preflight','chooser']);
 const result=await a.google(async()=>{events.push('chooser');return 'a.b.c'});
 assert.equal(result.profile.provider,'google.com');
 assert.deepEqual(events,['preflight','chooser','preflight','chooser','exchange']);
});
test('MX-20 logout mientras hay renovación no entrega identidad ni deja refresh persistente',async()=>{
 const v=vault(),a=createSession({client:client(),storage:v.storage});
 await a.login('mail','password',false,true);
 let begin,release;
 const started=new Promise(resolve=>{begin=resolve});
 const b=createSession({client:client({refreshSession:async()=>{begin();await new Promise(resolve=>{release=resolve});return credential()}}),storage:v.storage});
 const refreshing=b.restore();await started;
 const closing=b.logout();release();assert.equal(await refreshing,null);await closing;
 assert.equal(v.value(),null);
});
test('MX-20 fallo de borrado avisa, sin volver a restaurar en el proceso',async()=>{
 const v=vault(),a=createSession({client:client(),storage:{...v.storage,remove:async()=>{throw Error('io')}}});
 await a.login('mail','password',false,true);
 await assert.rejects(a.logout(),{code:'SESSION_STORAGE'});
 assert.equal(await a.restore(),null);
});
test('MX-30 eliminar cuenta borra la sesión solo si el proveedor confirma',async()=>{
 const v=vault(),seen=[];let refuse=true;
 const s=createSession({client:client({deleteAccount:async(...a)=>{seen.push(a);if(refuse)throw Object.assign(new Error('x'),{code:'INVALID_LOGIN_CREDENTIALS'});return 'deleted'}}),storage:v.storage});
 await assert.rejects(s.deleteAccount('mail','password'),{code:'INVALID_REFRESH_TOKEN'});assert.equal(seen.length,0);
 await s.login('mail','password',false,true);
 await assert.rejects(s.deleteAccount('mail','mala'),{code:'INVALID_LOGIN_CREDENTIALS'});assert.ok(v.value());
 refuse=false;assert.deepEqual(await s.deleteAccount('mail','password'),{status:'deleted',cleared:true});
 assert.deepEqual(seen.at(-1),['u','mail','password']);assert.equal(v.value(),null);assert.equal(await s.restore(),null);
});
test('MX-30 cuenta eliminada con almacén bloqueado avisa para reintentar',async()=>{
 const v=vault();v.storage.remove=async()=>{throw Error('locked')};
 const s=createSession({client:client({deleteAccount:async()=>'deleted'}),storage:v.storage});
 await s.login('mail','password',false,true);
 assert.deepEqual(await s.deleteAccount('mail','password'),{status:'deleted',cleared:false});
});
