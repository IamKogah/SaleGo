// Isolated database preparation. Never deploy or copy demo data.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashes} from './e11-hashes.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const name='salego-empresas-pruebas';
const account='9618ea2979a04d64f1f26e37f0f286f1';
const digest=s=>createHash('sha256').update(s).digest('hex');
const query="SELECT name,sql FROM sqlite_master WHERE type IN ('table','index','view','trigger') ORDER BY name";
const localId='00000000-0000-4000-8000-000000000001';
function command(dir,...args){
 // Only internal constants reach the Windows command processor.
 const win=process.platform==='win32';
 const nativePrompt=args.join(' ')==='secret put GITHUB_CLIENT_SECRET --name salego-empresas-beta';
 if(nativePrompt&&(!process.stdin.isTTY||!process.stdout.isTTY))throw Error('Usa una terminal interactiva.');
 const cli=args[0]==='probe'?['npx','--yes','--package=wrangler@4.176.0','-c','node check-binding.mjs '+args[1]]:['npx','--yes','wrangler@4.176.0',...args];
 try{
  return execFileSync(win?'cmd.exe':'npx',win?['/d','/c',cli.map(a=>a.includes(' ')?'"'+a+'"':a).join(' ')]:cli.slice(1),{
   cwd:dir,encoding:'utf8',stdio:nativePrompt?'inherit':['ignore','pipe','pipe'],windowsVerbatimArguments:win,
   env:{...process.env,CI:nativePrompt?undefined:'true',CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}
  });
 }catch(e){
  const error=String(e.stdout)+String(e.stderr);
  if(args[0]==='versions'&&args[1]==='list'&&/\b(10007|10090)\b/.test(error)&&/not found|does not exist|no such|could not find/i.test(error))return 'MISSING_WORKER';
  if(/authenticat|login|non-interactive|CLOUDFLARE_API_TOKEN|permission|unauthorized|forbidden|10000|not logged/i.test(error))
   throw Error('Revisa la cuenta y los permisos D1 de Cloudflare. Para renovar la sesión usa npx --yes wrangler@4.176.0 login');
  if(args[0]==='probe')throw Error('No se confirmó el enlace '+(args[1]==='remote'?'remoto. Comprueba los permisos de Workers y D1 y la conexión a Cloudflare.':'local. Revisa Node y Wrangler.'));
  throw Error('Falló Wrangler en '+args.slice(0,2).join(' ')+'. Comprueba Node 24, la red y el acceso a Cloudflare. Revisa el estado antes de repetir.');
 }
}
function parse(output){
 try{return JSON.parse(output)}catch{throw Error('Respuesta de Wrangler no reconocida. Vuelve a comprobar el estado.')}
}
function inspect(run,scope){
 const result=parse(run('d1','execute','SALEGO_DB',scope,'--json','--command',query));
 if(result.length!==1||!result[0].success||!Array.isArray(result[0].results))throw Error('No se pudo leer la estructura D1.');
 return result[0].results.filter(row=>!/^(_cf_|sqlite_)/.test(row.name)).map(row=>[row.name,row.sql.replace(/\s+/g,' ').trim()]);
}
function lookup(run){
 const list=parse(run('d1','list','--json'));
 if(!Array.isArray(list))throw Error('Listado D1 inválido.');
 const found=list.filter(x=>x.name===name);
 if(!found.length)return null;
 if(found.length!==1||!(/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(found[0].uuid)))throw Error('No se pudo identificar la base de pruebas.');
 return found[0].uuid;
}
export function remote(mode,run,configure,expected,onVerified=()=>{},extended=expected,previous=expected,older=expected){
 if(!['revisar','crear'].includes(mode))throw Error('Modo inválido.');
 let id=lookup(run);
 if(!id&&mode==='crear'){
  run('d1','create',name,'--no-update-config');
  id=lookup(run);
  if(!id)throw Error('No se confirmó la creación. Ejecuta revisar.');
 }
 if(!id)return 'No existe la base de pruebas. Para crearla usa preparar-beta.cmd crear';
 configure(id);
 let current=inspect(run,'--remote');
 if(!current.length&&mode==='crear'){
  run('d1','execute','SALEGO_DB','--remote','--file','schema.sql','--yes');
  current=inspect(run,'--remote');
 }
 if(!current.length&&mode==='revisar')return 'Base de pruebas vacía. Para inicializarla usa preparar-beta.cmd crear';
 if(JSON.stringify(current)!==JSON.stringify(expected)&&JSON.stringify(current)!==JSON.stringify(extended)&&JSON.stringify(current)!==JSON.stringify(previous)&&JSON.stringify(current)!==JSON.stringify(older))throw Error('La estructura remota no coincide. No se intentará reemplazar ni eliminar tablas.');
 onVerified(id);
 return 'D1 remota verificada · '+name+' · '+(current.length-2)+' tablas y 2 índices. Sin despliegue.';
}
export async function prepare(mode,afterChecks){
 if(!['local','revisar','crear','conectar'].includes(mode))throw Error('Usa local, revisar, crear o conectar.');
 const schema=readFileSync(join(here,'memberships.sql'),'utf8').replaceAll('\r\n','\n');
 if(digest(schema)!=='f3eda6ee35bc64199a8deefbe7e93981dc92fb06ffc19a1bbce72aade49b5564')throw Error('Esquema sin verificar.');
 const dir=mkdtempSync(join(tmpdir(),'salego-d1-'));
 try{
  const run=(...args)=>command(dir,...args);
  const config=JSON.parse(readFileSync(join(here,'wrangler.integration.jsonc'),'utf8'));
  let verifiedId;
  function configure(id,remote=false){
   writeFileSync(join(dir,'wrangler.jsonc'),JSON.stringify({...config,name,keep_vars:false,vars:{MP_SUBSCRIPTIONS:'disabled'},
    d1_databases:[{binding:'SALEGO_DB',database_name:name,database_id:id,remote}]}));
  }
  configure(localId);
  writeFileSync(join(dir,'schema.sql'),schema);
  for(const f of ['mobile-api','company-admin','company-ui','business','check-binding','integration','memberships','usage','themes','worker','release-check','e11-hashes']){
   writeFileSync(join(dir,f+'.mjs'),readFileSync(join(here,f+'.mjs')));
  }
  for(const [path,hash] of Object.entries(hashes)){
   const dest=join(dir,'.private-e11',path);
   let bytes=readFileSync(join(here,'../site',path));
   if(digest(bytes)!==hash)bytes=Buffer.from(bytes.toString().replaceAll('\r\n','\n'));
   if(digest(bytes)!==hash)throw Error('Archivo modificado en site'+path);
   mkdirSync(dirname(dest),{recursive:true});
   writeFileSync(dest,bytes);
  }
  // Built on this computer by mobile/scripts/build-web.cjs; never stored in the public repository.
  const web=join(here,'../mobile/dist');
  if(existsSync(join(web,'index.html'))&&readFileSync(join(web,'index.html'),'utf8').includes('src="/app/'))cpSync(web,join(dir,'.private-e11','app'),{recursive:true});
  run('d1','execute','SALEGO_DB','--local','--file','schema.sql','--yes');
  const expected=inspect(run,'--local');
  if(expected.length!==5)throw Error('Esquema local incompleto.');
  const extension=readFileSync(join(here,'admin.sql'),'utf8').replaceAll('\r\n','\n');
  if(digest(extension)!=='ebd2b17c71436550f5cbaa2ca0a5c359faac87685737ee66749356a5b13cda21')throw Error('Extensión sin verificar.');
  writeFileSync(join(dir,'admin.sql'),extension);
  run('d1','execute','SALEGO_DB','--local','--file','admin.sql','--yes');
  const previous=inspect(run,'--local');
  if(previous.length!==6)throw Error('Esquema de administración incompleto.');
  const business=readFileSync(join(here,'business.sql'),'utf8').replaceAll('\r\n','\n');
  if(digest(business)!=='24f5e1f9e774675f3eb252df56a5d1607cf74e853896c673f8ef41d90d1cd735')throw Error('Esquema comercial sin verificar.');
  writeFileSync(join(dir,'business.sql'),business);
  run('d1','execute','SALEGO_DB','--local','--file','business.sql','--yes');
  const commercial=inspect(run,'--local');
  if(commercial.length!==8)throw Error('Esquema comercial incompleto.');
  const usage=readFileSync(join(here,'usage.sql'),'utf8').replaceAll('\r\n','\n');
  if(digest(usage)!=='6e3824e656ff2a88cab51592513061423705996620cccff0eff6cacd5cf44ad3')throw Error('Esquema de estadísticas sin verificar.');
  writeFileSync(join(dir,'usage.sql'),usage);
  run('d1','execute','SALEGO_DB','--local','--file','usage.sql','--yes');
  const extended=inspect(run,'--local');
  if(extended.length!==9)throw Error('Esquema de estadísticas incompleto.');
  function migrate(){
   if(mode!=='conectar'||!verifiedId)throw Error('Se requiere conexión verificada.');
   const before=JSON.stringify(inspect(run,'--remote'));
   if(before===JSON.stringify(extended))return;
   if(![commercial,previous,expected].some(v=>before===JSON.stringify(v)))throw Error('Base modificada. Actualización detenida.');
   if(before===JSON.stringify(expected))run('d1','execute','SALEGO_DB','--remote','--file','admin.sql','--yes');
   if(before!==JSON.stringify(commercial))run('d1','execute','SALEGO_DB','--remote','--file','business.sql','--yes');
   run('d1','execute','SALEGO_DB','--remote','--file','usage.sql','--yes');
   if(JSON.stringify(inspect(run,'--remote'))!==JSON.stringify(extended))throw Error('No se confirmó la tabla de administración.');
  }
  run('deploy','--dry-run');
  console.log('Worker y D1 local verificados. Pagos deshabilitados.');
  if(mode==='local'||mode==='conectar'){
   if(!run('probe','local').includes('SALEGO_BINDING_OK'))throw Error('No se confirmó el enlace local.');
   console.log('Cuenta y catálogo locales verificados. Acceso anónimo bloqueado.');
  }
  if(mode!=='local'){
   const result=remote(mode==='conectar'?'revisar':mode,run,configure,expected,id=>{verifiedId=id},extended,previous,commercial);
   console.log(result);
   if(mode==='conectar'){
    if(!verifiedId||verifiedId===localId)throw Error('No se confirmó la base de pruebas.');
    configure(verifiedId,true);
    if(!run('probe','remote').includes('SALEGO_BINDING_OK'))throw Error('No se confirmó el enlace remoto.');
    console.log('Conexión temporal Worker local → D1 remota verificada. Sin despliegue ni cobros.');
   }
  }
  if(afterChecks)await afterChecks({dir,run,config,migrate,database_id:verifiedId||localId});
 }finally{rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await prepare(process.argv[2]||'local')}catch(e){console.error(e.message);process.exitCode=1}
}
