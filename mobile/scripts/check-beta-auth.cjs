'use strict';
// Read-only diagnostics: does not create users, change configuration or print keys.
const fs=require('node:fs');
const path=require('node:path');
const {parseEnv}=require('node:util');
const auth=require('../src/salego/auth-core');
const enable='EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED',keyName='EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY';
function resolveConfig(root,env=process.env){
 // Expo's normal development order, low to high precedence, then shell overrides.
 const files=['.env','.env.local','.env.development','.env.development.local'];
 let values={};
 if(!env.EXPO_NO_DOTENV){
  for(const filename of files){
   const file=path.join(root,filename);
   if(fs.existsSync(file)&&fs.lstatSync(file).isFile())values={...values,...parseEnv(fs.readFileSync(file,'utf8'))};
  }
 }
 const enabled=env[enable]??values[enable],key=env[keyName]??values[keyName];
 return {enabled,key,status:env.EXPO_NO_CLIENT_ENV_VARS?'EXPO_CLIENT_ENV_DISABLED':auth.configurationStatus(enabled,key)};
}
async function main(){
 const root=path.join(__dirname,'..');
 const config=resolveConfig(root);
 if(config.status!=='READY'){
  console.log('SALEGO AUTH: '+config.status);
  console.log('Revisa las variables locales. Para configurar la beta: node scripts/setup-beta-auth.cjs');
  process.exitCode=1;return;
 }
 const client=auth.createAuth({enabled:config.enabled,key:config.key,fetcher:fetch,timeoutMs:12000});
 try{
  await client.checkProject();
  console.log('SALEGO AUTH: PROYECTO BETA CONFIRMADO');
  console.log('La clave pertenece a salego-beta; no se ha probado ninguna cuenta ni el bundle del iPhone. Reinicia Expo y prueba con correo.');
 }catch(e){
  const code=auth.safeDiagnostic(e?.code);
  console.log('SALEGO AUTH: '+code);
  console.log(auth.errorText(code));
  process.exitCode=1;
 }
}
if(require.main===module)main().catch(()=>{console.log('SALEGO AUTH: CONFIG_READ_FAILED. No se modificó ningún archivo.');process.exitCode=1;});
module.exports={resolveConfig};
