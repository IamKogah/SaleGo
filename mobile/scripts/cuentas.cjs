'use strict';
// Enciende o apaga las cuentas opcionales de la beta gratis.
// Todo queda en este computador (.cuentas-beta.json, fuera de GitHub). No pide contraseñas ni secretos.
// Uso: cuentas-beta.cmd activar | estado | desactivar
const fs=require('node:fs');
const path=require('node:path');
const {configured,createAuth}=require('../src/salego/auth-core');
const {validClient,authUrl}=require('../src/salego/google-web-core');
const FILE=path.join(__dirname,'..','.cuentas-beta.json'),SITE='https://salego-beta.pages.dev';
const text=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u001f<>]/.test(v)?v.trim():'';
function clean(v){
 if(!v||v.on!==true||!configured('true',v.key))return null;
 const nombre=text(v.nombre,5,120),domicilio=text(v.domicilio,8,200);
 return nombre&&domicilio?{key:v.key,nombre,domicilio,google:validClient(v.google)?v.google:''}:null;
}
function read(file=FILE){
 if(!fs.existsSync(file))return null;
 let v;try{v=JSON.parse(fs.readFileSync(file,'utf8'))}catch{throw Error('La configuración de cuentas está dañada. Ejecuta: .\\cuentas-beta.cmd activar')}
 if(v?.on!==true)return null;
 const ok=clean(v);if(!ok)throw Error('Falta un dato para las cuentas. Ejecuta: .\\cuentas-beta.cmd activar');
 return ok;
}
async function post(fetcher,key,action,body){
 const r=await fetcher('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 return r.json().catch(()=>({}));
}
// Preguntas que no crean cuentas ni cambian nada en Firebase.
async function inspect(key,fetcher=fetch){
 const auth=createAuth({key,enabled:'true',fetcher});
 await auth.checkProject();
 const mail=await post(fetcher,key,'signInWithPassword',{email:'nadie@example.invalid',password:'comprobacion-salego',returnSecureToken:false});
 const code=String(mail?.error?.message||'').split(' : ')[0];
 if(!code)throw Error('Firebase no respondió como se esperaba.');
 const email=['EMAIL_NOT_FOUND','INVALID_LOGIN_CREDENTIALS','INVALID_PASSWORD'].includes(code);
 const start=await post(fetcher,key,'createAuthUri',{providerId:'google.com',continueUri:'http://localhost'});
 let google='';
 try{const id=new URL(start.authUri).searchParams.get('client_id');if(validClient(id))google=id}catch{}
 return {email,code,google};
}
// Google rechaza la dirección de vuelta si no está autorizada; se reconoce por su página de error.
async function redirectReady(clientId,fetcher=fetch){
 const url=authUrl({clientId,redirect:SITE+'/',state:'0'.repeat(32),nonce:'0'.repeat(32)});
 const r=await fetcher(url,{redirect:'follow',signal:AbortSignal.timeout(12000)});
 return r.ok&&!/\/oauth\/error|[?&]authError=/.test(r.url);
}
const knownKey=()=>{try{return /^EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY=(\S+)/m.exec(fs.readFileSync(path.join(__dirname,'..','.env.local'),'utf8'))?.[1]||''}catch{return ''}};
async function activate(ask,{fetcher=fetch,file=FILE,log=console.log,saved=knownKey()}={}){
 let old={};try{old=JSON.parse(fs.readFileSync(file,'utf8'))||{}}catch{}
 let key=[old.key,saved].find(k=>configured('true',k))||'';
 if(!key)key=(await ask('Clave web pública de salego-beta (Firebase, Configuración del proyecto, Tus apps, apiKey): ')).trim();
 if(!configured('true',key))throw Error('Esa clave no tiene el formato correcto. No se guardó nada.');
 log('Comprobando el proyecto salego-beta…');
 let found;try{found=await inspect(key,fetcher)}catch(e){throw Error((e.message||'No se pudo comprobar.')+' No se guardó nada.')}
 if(!found.email)throw Error('El registro con correo está apagado en Firebase ('+found.code+'). Enciéndelo en Authentication, Método de acceso, Correo electrónico/contraseña. No se guardó nada.');
 log('Correo: listo');
 let google='';
 if(!found.google)log('Google: apagado en Firebase. Se publica solo con correo.');
 else if(await redirectReady(found.google,fetcher).catch(()=>false)){google=found.google;log('Google: listo')}
 else log('Google: falta autorizar la dirección '+SITE+'/ en Google Cloud, Credenciales, cliente web, URI de redireccionamiento.\nSe publica solo con correo. Cuando la agregues, repite este comando.');
 log('\nPara guardar correos de personas, la web debe decir quién responde por ellos.\nEsto se verá en «Privacidad y términos». Queda en este computador y en la web, no en GitHub.');
 const field=async(label,before,min,max)=>text(await ask(label+(before?' ['+before+']':'')+': ')||before,min,max);
 const nombre=await field('Nombre completo del responsable',text(old.nombre,5,120),5,120);
 const domicilio=await field('Domicilio de contacto',text(old.domicilio,8,200),8,200);
 if(!nombre||!domicilio)throw Error('Faltan el nombre o el domicilio. No se guardó nada.');
 fs.writeFileSync(file,JSON.stringify({on:true,key,google,nombre,domicilio}),{mode:0o600});
 log('\nCUENTAS ENCENDIDAS: correo'+(google?' y Google':'')+'\nPara que aparezcan en la web: .\\beta-gratis.cmd publicar');
 return {google:!!google};
}
function off(file=FILE){
 let v={};try{v=JSON.parse(fs.readFileSync(file,'utf8'))||{}}catch{}
 if(v.key)fs.writeFileSync(file,JSON.stringify({...v,on:false}),{mode:0o600});
}
async function main(action){
 if(action==='activar'){
  const rl=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
  try{await activate(q=>rl.question(q))}finally{rl.close()}
 }else if(action==='desactivar'){off();console.log('CUENTAS APAGADAS\nPara quitarlas de la web: .\\beta-gratis.cmd publicar\nLas cuentas ya creadas siguen en Firebase.')}
 else if(action==='estado'){const v=read();console.log(v?'Cuentas encendidas: correo'+(v.google?' y Google':'')+'\nResponsable: '+v.nombre:'Cuentas apagadas.')}
 else{console.log('Uso: .\\cuentas-beta.cmd activar | estado | desactivar');process.exitCode=1}
}
module.exports={SITE,clean,read,inspect,redirectReady,activate,off};
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1});
