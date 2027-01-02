'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const g=require('../src/salego/google-web-core'),{createAuth}=require('../src/salego/auth-core'),{createSession}=require('../src/salego/auth-session-core');
const cuentas=require('../scripts/cuentas.cjs'),open=require('../scripts/build-open.cjs'),legal=require('../src/salego/legal-core');
const clientId='132333756407-abc123.apps.googleusercontent.com',state='a'.repeat(48),nonce='b'.repeat(48),now=1_800_000_000_000;
const KEY='AIza'+'x'.repeat(35);
const jwt=c=>'h.'+Buffer.from(JSON.stringify({iss:'https://accounts.google.com',aud:clientId,nonce,exp:now/1000+3600,...c})).toString('base64url')+'.s';
const pending=(v={})=>JSON.stringify({state,nonce,at:now-1000,intent:'login',remember:true,...v});
const back=(token,p=pending(),s=state)=>g.readReturn({hash:'#state='+s+'&id_token='+token,pending:p,clientId,now});
const json=(v,ok=true)=>({ok,json:async()=>v});
test('MX-85 Google se abre solo con cliente, dirección y valores válidos',()=>{
 const u=new URL(g.authUrl({clientId,redirect:'https://salego-beta.pages.dev/',state,nonce,email:'a@b.cl'}));
 assert.equal(u.origin,'https://accounts.google.com');assert.equal(u.searchParams.get('response_type'),'id_token');assert.equal(u.searchParams.get('scope'),'openid email');assert.equal(u.searchParams.get('login_hint'),'a@b.cl');
 for(const v of [{clientId:'malo'},{redirect:'http://x.cl/'},{state:'corto'}])assert.throws(()=>g.authUrl({clientId,redirect:'https://x.cl/',state,nonce,...v}));
});
test('MX-85 la vuelta de Google se acepta solo si corresponde a este intento',()=>{
 assert.deepEqual(back(jwt()),{intent:'login',remember:true,token:jwt()});
 assert.equal(back(jwt(),pending({intent:'delete',uid:'u'})).uid,'u');
 for(const bad of [back(jwt(),pending(),'c'.repeat(48)),back(jwt(),null),back(jwt({nonce:'otro'})),back(jwt({aud:'otro'})),back(jwt({iss:'https://malo.cl'})),back(jwt({exp:1})),back(jwt(),pending({at:now-g.LIFE})),back(jwt(),pending({intent:'delete'})),back('basura')])assert.ok(bad.error);
 assert.deepEqual(g.readReturn({hash:'#error=access_denied&state='+state,pending:pending(),clientId,now}),{cancelled:true});
 assert.equal(g.readReturn({hash:'#seccion',pending:null,clientId,now}),null);
});
test('MX-85 eliminar con Google exige la misma cuenta y nunca crea otra',async()=>{
 const run=async(localId,failure)=>{const calls=[];const auth=createAuth({key:KEY,enabled:'true',fetcher:async(url,o)=>{
  const path=/v1\/([^?]+)/.exec(url)[1];calls.push([path,o.body&&JSON.parse(o.body)]);
  if(path==='projects')return json({projectId:'salego-beta'});
  if(path.endsWith('signInWithIdp'))return failure?json({error:{message:failure}},false):json({localId,providerId:'google.com',idToken:'t'});
  return json({});
 }});try{await auth.deleteGoogleAccount('u',jwt());return {calls}}catch(e){return {calls,code:e.code}}};
 const ok=await run('u');assert.equal(ok.calls.at(-1)[0],'accounts:delete');assert.equal(ok.calls[1][1].autoCreate,false);
 for(const r of [await run('otro'),await run('u','USER_NOT_FOUND')]){assert.equal(r.code,'ACCOUNT_MISMATCH');assert.ok(!r.calls.some(c=>c[0]==='accounts:delete'))}
});
test('MX-85 al eliminar con Google se borra la sesión guardada solo si se confirmó',async()=>{
 let removed=0;const storage={available:async()=>true,read:async()=>null,write:async()=>{},remove:async()=>{removed++}};
 await assert.rejects(createSession({client:{deleteGoogleAccount:async()=>{throw Error('no')}},storage}).deleteGoogle('u','t'));assert.equal(removed,0);
 assert.deepEqual(await createSession({client:{deleteGoogleAccount:async()=>'deleted'},storage}).deleteGoogle('u','t'),{status:'deleted',cleared:true});assert.equal(removed,1);
});
test('MX-85 las cuentas no se encienden sin responsable, sin correo activo ni con otra clave',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cuentas-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'c.json'),server=(mail='EMAIL_NOT_FOUND',google=true,redirect=true)=>async url=>{
  if(url.includes('accounts.google.com'))return {ok:true,url:redirect?'https://accounts.google.com/v3/signin':'https://accounts.google.com/signin/oauth/error?authError=x'};
  if(url.includes('/projects'))return json({projectId:'salego-beta'});
  if(url.includes('signInWithPassword'))return json({error:{message:mail}},false);
  return json(google?{authUri:'https://accounts.google.com/o/oauth2/auth?client_id='+clientId}:{error:{message:'OPERATION_NOT_ALLOWED'}});
 };
 const go=(fetcher,answers,saved=KEY)=>{const list=[...answers];return cuentas.activate(async()=>list.shift()||'',{fetcher,file,saved,log(){}})};
 await assert.rejects(go(server('OPERATION_NOT_ALLOWED'),['Ana Soto','Calle Uno 123']),/apagado/);
 await assert.rejects(go(server(),['Ana Soto','']),/Faltan/);await assert.rejects(go(server(),['mala'],''),/formato/);
 assert.equal(fs.existsSync(file),false);assert.equal(cuentas.read(file),null);
 assert.deepEqual(await go(server(undefined,true,false),['Ana Soto','Calle Uno 123']),{google:false});
 assert.deepEqual(await go(server(),['','']),{google:true});
 assert.deepEqual(cuentas.read(file),{key:KEY,nombre:'Ana Soto',domicilio:'Calle Uno 123',google:clientId});
 cuentas.off(file);assert.equal(cuentas.read(file),null);
 fs.writeFileSync(file,'{');assert.throws(()=>cuentas.read(file),/dañada/);
});
test('MX-85 la web se conecta a las cuentas solo cuando están encendidas',()=>{
 assert.equal(open.headersFor(false),open.HEADERS);assert.ok(!/googleapis/.test(open.HEADERS));
 const on=open.headersFor(true);assert.match(on,/connect-src 'self' https:\/\/raw[^;]+ https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com https:\/\/salego-empresas-beta[^; ]+workers\.dev;/);assert.match(on,/script-src 'self';/);
 assert.ok(fs.readFileSync(path.join(__dirname,'../.gitignore'),'utf8').includes('.cuentas-beta.json'));
});
test('MX-85 la privacidad dice quién responde y no se arma sin esos datos',()=>{
 assert.throws(()=>legal.openWith({nombre:'',domicilio:''}));
 const all=legal.openWith({nombre:'Ana Soto',domicilio:'Calle Uno 123'}).flat().join('\n');
 for(const v of ['Ana Soto','Calle Uno 123','Firebase Authentication','Eliminar mi cuenta','14 años'])assert.ok(all.includes(v),v);
 assert.ok(!all.includes('No hay cuentas'));assert.ok(legal.OPEN[0][1].includes('No hay cuentas'));
});
