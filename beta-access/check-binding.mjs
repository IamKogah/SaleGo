// Temporary local Worker harness. No HTTP listener, stored session or real user.
import {createHmac,randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {delimiter,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import integration from './integration.mjs';

export async function verifyBinding(db){
 const origin='https://test.invalid';
 const key=randomBytes(32);
 const data='123.'+(Math.floor(Date.now()/1000)+180);
 const cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
 const env={BETA_ORIGIN:origin,BETA_SESSION_KEY:key.toString('base64url'),BETA_ALLOWED_GITHUB_IDS:'123',
  GITHUB_CLIENT_ID:'fixture',GITHUB_CLIENT_SECRET:'fixture',MP_SUBSCRIPTIONS:'disabled',
  SALEGO_DB:{prepare(q){
   if(!/^SELECT\s/i.test(q)||q.includes(';'))throw Error('Consulta no permitida.');
   return db.prepare(q);
  }}};
 const get=(path,auth=true)=>integration.fetch(new Request(origin+'/members/'+path,{headers:auth?{cookie}:{}}),env);
 for(const path of ['account','feed']){
  if((await get(path,false)).status!==401)throw Error('Falló el control de acceso.');
  const response=await get(path);
  if(response.status!==200||!response.headers.get('cache-control')?.includes('no-store'))throw Error('Falló la lectura de '+path);
  const body=await response.json();
  if(path==='feed'?!Array.isArray(body):body.enabled!==false||!['mine','subs','queue'].every(k=>Array.isArray(body[k])&&!body[k].length))
   throw Error('Respuesta inesperada de la beta.');
 }
}
async function main(){
 const configPath=resolve('wrangler.jsonc');
 const config=JSON.parse(readFileSync(configPath,'utf8'));
 const remote=process.argv[2]==='remote';
 const binding=config.d1_databases?.[0];
 if(config.name!=='salego-empresas-pruebas'||binding?.database_name!==config.name||binding.binding!=='SALEGO_DB'||
  config.d1_databases.length!==1||Boolean(binding.remote)!==remote||config.vars.MP_SUBSCRIPTIONS!=='disabled')throw Error('Configuración inesperada');
 const require=createRequire(import.meta.url);
 const modulePath=process.env.PATH.split(delimiter).map(d=>join(d,'..','wrangler')).find(d=>
  existsSync(join(d,'package.json'))&&require(join(d,'package.json')).version==='4.176.0');
 if(!modulePath)throw Error('Wrangler no disponible');
 const {getPlatformProxy}=require(modulePath);
 // A remote run starts with a fresh empty emulator. Never load local tables as a fallback.
 const proxy=await getPlatformProxy({configPath,remoteBindings:remote,persist:false,envFiles:[]});
 try{
  const db=proxy.env.SALEGO_DB;
  if(!remote){
   const schema=readFileSync('schema.sql','utf8');
   await db.batch(schema.split(';').map(x=>x.trim()).filter(Boolean).map(q=>db.prepare(q)));
  }
  await verifyBinding(db);
 }finally{await proxy.dispose()}
 console.log('SALEGO_BINDING_OK');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(err=>{console.error(err.message);process.exitCode=1});
}
