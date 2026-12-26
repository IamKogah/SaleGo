const test=require('node:test');
const assert=require('node:assert/strict');
const auth=require('../src/salego/auth-core');
const key='AIza'+'X'.repeat(35);
const email='test@example.invalid',password='TestPassword1';
const session={idToken:'test-id-token',refreshToken:'test-refresh-token',localId:'uid1',expiresIn:'3600'};
const verified={users:[{localId:'uid1',email,emailVerified:true}]};
function mock(replies,{enabled='true',apiKey=key}={}){
 const calls=[];
 const client=auth.createAuth({enabled,key:apiKey,now:()=>10000,fetcher:async(url,options)=>{
  const path=new URL(url).pathname;
  calls.push({path,body:options.body?JSON.parse(options.body):undefined,method:options.method});
  assert.ok(replies.length,'unexpected request');
  const reply=replies.shift();
  if(reply instanceof Error)throw reply;
  return {ok:!reply.error,json:async()=>reply};
 }});
 return {client,calls};
}
test('MX-16 no credentials or requests without explicit beta configuration',async()=>{
 const {client,calls}=mock([],{enabled:'false',apiKey:''});
 await assert.rejects(client.register(email,password),{code:'NOT_CONFIGURED'});
 assert.equal(calls.length,0);
});
test('MX-16 wrong project or unavailable configuration fails closed before credentials',async()=>{
 for(const config of [{projectId:'production'},{}]){
  const {client,calls}=mock([config]);
  await assert.rejects(client.register(email,password),{code:'WRONG_PROJECT'});
  assert.deepEqual(calls,[{path:'/v1/projects',body:undefined,method:'GET'}]);
 }
});
test('MX-16 registration requests verification and does not expose tokens',async()=>{
 const {client,calls}=mock([{projectId:'salego-beta'},session,{}]);
 assert.equal(await client.register(email,password),'verification-sent');
 assert.deepEqual(calls.map(x=>x.path),['/v1/projects','/v1/accounts:signUp','/v1/accounts:sendOobCode']);
 assert.deepEqual(calls[2].body,{requestType:'VERIFY_EMAIL',idToken:'test-id-token'});
});
test('MX-16 unverified email cannot show verified profile, resend requires authentication',async()=>{
 const response={users:[{localId:'uid1',email,emailVerified:false}]};
 const a=mock([{projectId:'salego-beta'},session,response]);
 assert.deepEqual(await a.client.login(email,password),{status:'verification-required'});
 assert.equal(a.calls.length,3);
 const b=mock([{projectId:'salego-beta'},session,response,{}]);
 assert.deepEqual(await b.client.login(email,password,true),{status:'verification-sent'});
 assert.equal(b.calls[3].body.requestType,'VERIFY_EMAIL');
});
test('MX-16 verified identity returns only temporary profile; no tokens, account data or entitlements',async()=>{
 const {client}=mock([{projectId:'salego-beta'},session,verified]);
 assert.deepEqual(await client.login(email,password),{status:'verified',profile:{uid:'uid1',email,expiresAt:3610000}});
});
test('MX-16 mismatched or disabled identity cannot be displayed as verified',async()=>{
 for(const user of [{localId:'other',email,emailVerified:true},{localId:'uid1',email:'other@example.invalid',emailVerified:true},{localId:'uid1',email,emailVerified:true,disabled:true}]){
  const {client}=mock([{projectId:'salego-beta'},session,{users:[user]}]);
  await assert.rejects(client.login(email,password),{code:'INVALID_RESPONSE'});
 }
});
test('MX-16 recovery does not disclose whether email exists',async()=>{
 for(const reply of [{},{error:{message:'EMAIL_NOT_FOUND'}}]){
  const {client,calls}=mock([{projectId:'salego-beta'},reply]);
  assert.equal(await client.reset(email),'reset-requested');
  assert.deepEqual(calls[1].body,{requestType:'PASSWORD_RESET',email});
 }
});
test('MX-16 verification email failure never looks like successful registration',async()=>{
 const {client}=mock([{projectId:'salego-beta'},session,{error:{message:'TOO_MANY_ATTEMPTS_TRY_LATER'}}]);
 await assert.rejects(client.register(email,password),{code:'VERIFY_SEND_FAILED'});
});
test('MX-16 no credentials on invalid input, no raw error surfaced',async()=>{
 const a=mock([]);
 await assert.rejects(a.client.register(email,'short'),{code:'INVALID_INPUT'});
 assert.equal(a.calls.length,0);
 const b=mock([{projectId:'salego-beta'},{error:{message:'INVALID_LOGIN_CREDENTIALS : private-test-value'}}]);
 await assert.rejects(b.client.login(email,password),e=>!e.message.includes('private-test-value'));
});

test('MX-17 Identity Toolkit devuelve el número confirmado de salego-beta; otro número se bloquea',async()=>{
 const a=mock([{projectId:'132333756407'},session,verified]);
 const result=await a.client.login(email,password);
 assert.equal(result.status,'verified');
 assert.equal(a.calls[0].path,'/v1/projects');
 assert.equal(a.calls[0].body,undefined);
 const b=mock([{projectId:'132333756408'}]);
 await assert.rejects(b.client.register(email,password),{code:'WRONG_PROJECT'});
 assert.equal(b.calls.length,1);
 const preflight=mock([{projectId:'132333756407'}]);
 await preflight.client.checkProject();
 assert.deepEqual(preflight.calls,[{path:'/v1/projects',body:undefined,method:'GET'}]);
});

test('MX-19 distingue configuración desactivada, falta de clave y clave inválida sin red',async()=>{
 assert.equal(auth.configurationStatus(undefined,key),'NOT_CONFIGURED');
 assert.equal(auth.configurationStatus('true',''),'MISSING_API_KEY');
 assert.equal(auth.configurationStatus('true','bad'),'API_KEY_INVALID');
 assert.equal(auth.configurationStatus('true',key),'READY');
 for(const [apiKey,code] of [['','MISSING_API_KEY'],['bad','API_KEY_INVALID']]){
  const {client,calls}=mock([],{apiKey});
  await assert.rejects(client.login(email,password),{code});
  assert.equal(calls.length,0);
 }
});
test('MX-19 respuesta de clave restringida no envía credenciales ni muestra detalles',async()=>{
 const a=mock([{error:{message:'internal data should not appear',status:'PERMISSION_DENIED',details:[{reason:'API_KEY_HTTP_REFERRER_BLOCKED'}]}}]);
 await assert.rejects(a.client.login(email,password),e=>e.code==='API_KEY_RESTRICTED'&&!e.message.includes('internal data'));
 assert.equal(a.calls.length,1);
 assert.equal(auth.safeDiagnostic('unknown-private-string'),'REQUEST_FAILED');
});
test('MX-19 errores de acceso no revelan si una cuenta existe',()=>{
 const labels=['INVALID_LOGIN_CREDENTIALS','EMAIL_NOT_FOUND','INVALID_PASSWORD','USER_DISABLED'].map(auth.errorText);
 assert.equal(new Set(labels).size,1);
});
test('MX-19 recuperación mantiene respuesta no enumeradora',async()=>{
 const a=mock([{projectId:'salego-beta'},{error:{message:'EMAIL_NOT_FOUND : private-value'}}]);
 assert.equal(await a.client.reset(email),'reset-requested');
});
test('MX-19 tiempo de espera en preflight cancela sin transmisión de credenciales',async()=>{
 const calls=[];
 const client=auth.createAuth({enabled:'true',key,timeoutMs:10,fetcher:async(url,opts)=>{
  calls.push({method:opts.method,body:opts.body});
  await new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('abort')),{once:true}));
 }});
 await assert.rejects(client.login(email,password),{code:'TIMEOUT'});
 assert.deepEqual(calls,[{method:'GET',body:undefined}]);
});
test('MX-19 diagnóstico de PC aplica precedencia local sin escribir ni registrar la clave',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const {resolveConfig}=require('../scripts/check-beta-auth.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'salego-auth-'));
 try{
  fs.writeFileSync(path.join(dir,'.env'),'EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED=false\n');
  const file=path.join(dir,'.env.local');
  const source='EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED=true\nEXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY='+key+'\n';
  fs.writeFileSync(file,source);
  assert.equal(resolveConfig(dir,{}).status,'READY');
  assert.equal(resolveConfig(dir,{EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED:'false'}).status,'NOT_CONFIGURED');
  assert.equal(resolveConfig(dir,{EXPO_NO_DOTENV:'1'}).status,'NOT_CONFIGURED');
  assert.equal(resolveConfig(dir,{EXPO_NO_CLIENT_ENV_VARS:'1'}).status,'EXPO_CLIENT_ENV_DISABLED');
  assert.equal(fs.readFileSync(file,'utf8'),source);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('MX-20 intercambio real de credencial Google exige proyecto aislado y proveedor confirmado',async()=>{
 const google={...session,providerId:'google.com',email};
 const lookup={users:[{localId:'uid1',email,emailVerified:true,providerUserInfo:[{providerId:'google.com'}]}]};
 const a=mock([{projectId:'salego-beta'},google,lookup]);
 const token='header.payload.signature';
 const result=await a.client.googleSession(token);
 assert.equal(result.status,'verified');
 assert.equal(result.provider,'google.com');
 assert.equal(result.refreshToken,session.refreshToken);
 assert.deepEqual(result.profile,{uid:'uid1',email,expiresAt:3610000});
 assert.deepEqual(a.calls.map(c=>c.path),['/v1/projects','/v1/accounts:signInWithIdp','/v1/accounts:lookup']);
 assert.equal(a.calls[1].body.postBody,'id_token=header.payload.signature&providerId=google.com');
 assert.equal(a.calls[1].body.returnIdpCredential,false);
 assert.equal(a.calls[1].body.idToken,undefined); // no account linking
});
test('MX-20 bloquea token Google inválido, proyecto incorrecto y colisión antes de mostrar identidad',async()=>{
 const a=mock([]);await assert.rejects(a.client.googleSession('bad'),{code:'INVALID_IDP_RESPONSE'});assert.equal(a.calls.length,0);
 const b=mock([{projectId:'production'}]);await assert.rejects(b.client.googleSession('a.b.c'),{code:'WRONG_PROJECT'});assert.equal(b.calls.length,1);
 const c=mock([{projectId:'salego-beta'},{needConfirmation:true,pendingToken:'test'}]);await assert.rejects(c.client.googleSession('a.b.c'),{code:'NEED_CONFIRMATION'});assert.equal(c.calls.length,2);
 const d=mock([{projectId:'salego-beta'},{...session,providerId:'google.com',email},verified]);await assert.rejects(d.client.googleSession('a.b.c'),{code:'INVALID_IDP_RESPONSE'});
});
test('MX-20 login de sesión conserva refresh exclusivamente para controlador; no cambia salida anterior',async()=>{
 const a=mock([{projectId:'salego-beta'},session,verified]);
 const result=await a.client.loginSession(email,password);
 assert.deepEqual(result,{status:'verified',profile:{uid:'uid1',email,expiresAt:3610000},provider:'password',refreshToken:session.refreshToken});
});
test('MX-20 renovación valida proyecto, UID y verificación antes de devolver sesión rotada',async()=>{
 const calls=[];
 const replies=[{projectId:'132333756407'},{token_type:'Bearer',project_id:'132333756407',user_id:'uid1',expires_in:'3600',id_token:'new-token',refresh_token:'rotated'},verified];
 const c=auth.createAuth({enabled:'true',key,now:()=>10000,fetcher:async(url,opts)=>{calls.push({url:new URL(url),body:opts.body,headers:opts.headers});return {ok:true,json:async()=>replies.shift()}}});
 const r=await c.refreshSession({uid:'uid1',provider:'password',refreshToken:'old-token'});
 assert.equal(r.refreshToken,'rotated');
 assert.equal(calls[1].url.hostname,'securetoken.googleapis.com');
 assert.equal(calls[1].body,'grant_type=refresh_token&refresh_token=old-token');
 assert.equal(calls[1].headers['Content-Type'],'application/x-www-form-urlencoded');
 assert.equal(calls[2].url.pathname,'/v1/accounts:lookup');
});
test('MX-20 renovación impide UID o proyecto diferente sin nueva consulta a cuenta',async()=>{
 for(const [project_id,user_id] of [['132333756408','uid1'],['132333756407','uid2']]){
  let count=0;
  const replies=[{projectId:'salego-beta'},{token_type:'Bearer',project_id,user_id,expires_in:'3600',id_token:'new-token',refresh_token:'rotated'}];
  const c=auth.createAuth({enabled:'true',key,fetcher:async()=>{count++;return {ok:true,json:async()=>replies.shift()}}});
  await assert.rejects(c.refreshSession({uid:'uid1',provider:'password',refreshToken:'old-token'}),{code:'WRONG_PROJECT'});
  assert.equal(count,2);
 }
});
test('MX-30 eliminar cuenta exige contraseña reciente, proyecto beta y el mismo usuario',async()=>{
 const {client,calls}=mock([{projectId:'salego-beta'},session,{kind:'ok'}]);
 assert.equal(await client.deleteAccount('uid1',email,password),'deleted');
 assert.match(calls[2].path,/accounts:delete$/);assert.deepEqual(calls[2].body,{idToken:session.idToken});
 const other=mock([{projectId:'salego-beta'},session]);
 await assert.rejects(other.client.deleteAccount('uid2',email,password),{code:'ACCOUNT_MISMATCH'});assert.equal(other.calls.length,2);
 const wrong=mock([{projectId:'otro'}]);
 await assert.rejects(wrong.client.deleteAccount('uid1',email,password),{code:'WRONG_PROJECT'});assert.equal(wrong.calls.length,1);
 const bad=mock([{projectId:'salego-beta'},{error:{message:'INVALID_LOGIN_CREDENTIALS'}}]);
 await assert.rejects(bad.client.deleteAccount('uid1',email,password),{code:'INVALID_LOGIN_CREDENTIALS'});
 const empty=mock([]);await assert.rejects(empty.client.deleteAccount('uid1',email,''));assert.equal(empty.calls.length,0);
});
test('MX-30 un corte de red al eliminar no afirma éxito ni fracaso',async()=>{
 const {client}=mock([{projectId:'salego-beta'},session,new Error('offline')]);
 await assert.rejects(client.deleteAccount('uid1',email,password),{code:'DELETE_UNCONFIRMED'});
});
