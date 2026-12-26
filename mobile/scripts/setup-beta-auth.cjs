'use strict';
// Only a public Firebase web API key, never a service account or OAuth client secret.
// Run locally in the mobile project; this script does not transmit personal credentials.
const fs=require('node:fs');
const path=require('node:path');
const readline=require('node:readline/promises');
const {stdin,stdout}=require('node:process');
const {configured,createAuth}=require('../src/salego/auth-core');
const ENABLE='EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED';
const KEY='EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY';
function updatedEnv(previous,key){
 if(!configured('true',key))throw Error('INVALID_KEY');
 // Preserve unrelated lines, comments, and formatting; remove only these two assignments.
 const lines=previous.split(/\r?\n/).filter(line=>!new RegExp('^\\s*(?:export\\s+)?(?:'+ENABLE+'|'+KEY+')\\s*=').test(line));
 return lines.join('\n').replace(/\n*$/,'')+(lines.some(l=>l.length)?'\n':'')+ENABLE+'=true\n'+KEY+'='+key+'\n';
}
async function setup(){
 const rl=readline.createInterface({input:stdin,output:stdout});
 let key;
 try{
  console.log('SaleGo Auth · solo proyecto salego-beta\nPega la Web API key pública de la aplicación web en Configuración del proyecto. No pegues contraseñas, claves privadas ni client secrets.');
  key=(await rl.question('Web API key pública: ')).trim();
 }finally{rl.close()}
 if(!configured('true',key)){console.error('Formato incorrecto. No se modificó .env.local.');process.exitCode=1;return;}
 const client=createAuth({key,enabled:'true',fetcher:(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(12000)})});
 try{await client.checkProject();}catch{
  console.error('No se pudo confirmar salego-beta con esa clave. No se modificó .env.local. Verifica el proyecto, la conexión y las restricciones de la clave.');
  process.exitCode=1;return;
 }
 const dest=path.join(__dirname,'..','.env.local');
 try{
  if(fs.existsSync(dest)&&!fs.lstatSync(dest).isFile())throw Error('NOT_REGULAR_FILE');
  const old=fs.existsSync(dest)?fs.readFileSync(dest,'utf8'):'';
  fs.writeFileSync(dest,updatedEnv(old,key),{encoding:'utf8',mode:0o600});
  console.log('Configuración local guardada. Proyecto salego-beta confirmado. Reinicia Expo Go. No se creó ninguna cuenta.');
 }catch{
  console.error('No se pudo guardar la configuración local. Comprueba permisos del archivo.');
  process.exitCode=1;
 }
}
if(require.main===module)setup().catch(()=>{console.error('Configuración no completada.');process.exitCode=1;});
module.exports={updatedEnv};
