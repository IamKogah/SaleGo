import {randomBytes} from 'node:crypto';
import {copyFileSync,existsSync,writeFileSync,unlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {windowsInput} from './windows-registration.mjs';
import {prepare} from './prepare-d1.mjs';
import {companyName,companyOrigin} from './companies-worker.mjs';

const owner='367581084'; // IamKogah
export function configuration(database_id,client,reviewer=''){
 if(!client)throw Error('Client ID vacío. Pega el valor antes de pulsar Enter.');
 if(/^[a-f0-9]{40}$/i.test(client))throw Error('Parece un secreto. Copia el Client ID, no el Client secret.');
 if(!/^[a-zA-Z0-9]{16,40}$/.test(client))throw Error('Client ID inválido. Copia solo el valor junto a Client ID en GitHub, sin etiquetas ni URL.');
 if(reviewer&&(!/^[1-9][0-9]{0,15}$/.test(reviewer)||reviewer===owner))throw Error('Usa otro ID numérico de GitHub para la revisión o deja el campo vacío.');
 return {
  name:companyName,main:'companies-worker.mjs',compatibility_date:'2026-12-16',
  workers_dev:true,preview_urls:false,keep_names:false,keep_vars:false,observability:{enabled:false},
  assets:{directory:'./.private-e11',binding:'ASSETS',run_worker_first:true},
  d1_databases:[{binding:'SALEGO_DB',database_name:'salego-empresas-pruebas',database_id}],
  vars:{GITHUB_CLIENT_ID:client,BETA_ORIGIN:companyOrigin,MP_SUBSCRIPTIONS:'disabled',
   BETA_ALLOWED_GITHUB_IDS:reviewer?owner+','+reviewer:owner,SALEGO_REVIEWER_ID:reviewer||owner}
 };
}
async function ask(label){
 if(!process.stdin.isTTY)throw Error('Ejecuta la publicación en una terminal interactiva.');
 const rl=createInterface({input:process.stdin,output:process.stdout,terminal:true,historySize:0});
 try{return (await rl.question(label+' ')).trim()}finally{rl.close()}
}
export async function readRegistration(input=ask,notice=console.log){
 async function field(prompt,validate){
  for(let i=0;i<3;i++){
   const value=(await input(prompt,false)).trim();
   try{validate(value);return value}
   catch(error){notice(error.message)}
  }
  throw Error('Tres intentos incorrectos. Publicación cancelada sin enviar credenciales.');
 }
 notice('El Client ID y el revisor son visibles. Solo Wrangler debe pedir el secreto.');
 const id=await field('[1/2] Client ID de SaleGo Empresas Beta (obligatorio)',value=>configuration('test',value));
 const reviewer=await field('[2/2] ID numérico del revisor (solo pulsa Enter para omitirlo)',value=>configuration('test',id,value));
 return {id,reviewer};
}
export async function verifyPrivate(request){
 for(const page of ['/','/index.html','/members/account','/members/feed','/ofertas.json','/version.json','/memberships.js']){
  const res=await request(companyOrigin+page,{redirect:'manual',signal:AbortSignal.timeout(10000)});
  if(res.status!==401||!res.headers.get('cache-control')?.includes('no-store'))throw Error('No se confirmó el bloqueo de '+page);
  if(page==='/'&&!(await res.text()).includes('/_beta/login'))throw Error('No aparece el acceso privado.');
 }
}
export async function verifyLogin(request){
 const r=await request(companyOrigin+'/_beta/login',{redirect:'manual',signal:AbortSignal.timeout(10000)});
 const target=new URL(r.headers.get('location')||'/',companyOrigin);
 const q=target.searchParams;
 if(r.status!==303||target.origin!=='https://github.com'||target.pathname!=='/login/oauth/authorize'||
    q.get('redirect_uri')!==companyOrigin+'/_beta/callback'||!q.get('client_id')||
    !q.get('state')||q.get('code_challenge_method')!=='S256'||!q.get('code_challenge')||
    !r.headers.get('set-cookie')?.includes('__Host-salego-beta-oauth='))
  throw Error('No se pudo confirmar la redirección de acceso a GitHub.');
}
export async function updatePanel({dir,run,database_id,migrate},publish){
 copyFileSync(new URL('./companies-worker.mjs',import.meta.url),join(dir,'companies-worker.mjs'));
 const config=configuration(database_id,'localfixture00000001');
 delete config.vars;
 if(existsSync(join(dir,'.private-e11','app','index.html')))config.vars={WEB_APP:'enabled'};
 config.keep_vars=true;
 writeFileSync(join(dir,'wrangler.jsonc'),JSON.stringify(config));
 run('deploy','--dry-run');
 if(!publish)return console.log('Panel preparado localmente. Sin publicación.');
 if(database_id==='00000000-0000-4000-8000-000000000001')throw Error('Falta la base remota.');
 const current=()=>{
  const {versions}=JSON.parse(run('deployments','status','--json'));
  if(versions?.length!==1||versions[0].percentage!==100||!(/^[a-f0-9-]{36}$/i.test(versions[0].version_id)))throw Error('Despliegue no reconocido.');
  return versions[0].version_id;
 };
 const previous=current();
 const keys=JSON.parse(run('secret','list','--format','json')).map(s=>s.name);
 if(!['BETA_SESSION_KEY','GITHUB_CLIENT_SECRET'].every(k=>keys.includes(k)))throw Error('Faltan claves en Empresas.');
 await verifyPrivate(fetch);
 await verifyLogin(fetch);
 console.log('Versión anterior de Empresas: '+previous);
 migrate();
 if(previous!==current())throw Error('La versión cambió. Actualización detenida.');
 run('deploy','--keep-vars','--no-autoconfig');
 for(let i=0;i<6;i++){
  try{
   if(current()===previous)throw Error();
   await verifyPrivate(fetch);
   await verifyLogin(fetch);
   for(const path of ['/admin','/members/admin','/registro','/members/profile']){
    const r=await fetch(companyOrigin+path,{redirect:'manual',signal:AbortSignal.timeout(10000)});
    if(r.status!==401)throw Error();
   }
   return console.log('Panel privado actualizado. Abre '+companyOrigin+'/?empresas y elige Administración.');
  }catch{if(i<5)await new Promise(r=>setTimeout(r,3000))}
 }
 throw Error('Actualización enviada sin confirmar. Comprueba Cloudflare antes de repetir.');
}
export async function launch({dir,run,database_id,migrate},publish,input=ask){
 copyFileSync(new URL('./companies-worker.mjs',import.meta.url),join(dir,'companies-worker.mjs'));
 const config=(id,reviewer)=>writeFileSync(join(dir,'wrangler.jsonc'),JSON.stringify(configuration(database_id,id,reviewer)));
 config('localfixture00000001');
 run('deploy','--dry-run');
 console.log('Paquete independiente verificado · '+companyOrigin);
 if(!publish)return;
 if(database_id==='00000000-0000-4000-8000-000000000001')throw Error('Falta la base de pruebas remota.');
 if(run('versions','list','--json')!=='MISSING_WORKER')throw Error('El Worker ya existe. No se reemplazará ni se cambiarán sus claves.');
 console.log('Acceso inicial para IamKogah. El segundo usuario opcional podrá revisar descuentos.');
 const dialog=process.platform==='win32'&&input===ask;
 if(dialog)console.log('Completa la ventana de SaleGo Empresas Beta. Si no aparece delante, usa Alt+Tab.');
 const {id,reviewer}=dialog?await readRegistration(windowsInput(),()=>{}):await readRegistration(input);
 config(id,reviewer);
 migrate();
 const file=join(dir,'private.json');
 writeFileSync(file,JSON.stringify({BETA_SESSION_KEY:randomBytes(32).toString('base64url')}),{mode:0o600,flag:'wx'});
 try{
  run('deploy','--secrets-file','private.json','--no-autoconfig');
 }finally{unlinkSync(file)}
 console.log('Espera a que Wrangler pida Enter a secret value para pegar el Client secret de GitHub.');
 try{run('secret','put','GITHUB_CLIENT_SECRET','--name',companyName)}
 catch{throw Error('Worker creado sin confirmar la clave. Para completar usa npx --yes wrangler@4.176.0 secret put GITHUB_CLIENT_SECRET --name salego-empresas-beta')}
 console.log('Cloudflare aceptó el despliegue. Comprobando acceso anónimo…');
 for(let i=0;i<5;i++){
  try{await verifyPrivate(fetch);await verifyLogin(fetch);console.log('Acceso anónimo bloqueado. Abre '+companyOrigin+'/?empresas');return}
  catch{if(i<4)await new Promise(r=>setTimeout(r,3000))}
 }
 throw Error('Despliegue enviado, sin verificar. No vuelvas a publicar. Ejecuta publicar-empresas.cmd verificar.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const mode=process.argv[2]||'local';
  if(mode==='panel'||mode==='actualizar'){
   await prepare(mode==='panel'?'local':'conectar',params=>updatePanel(params,mode==='actualizar'));
  }else if(mode==='verificar'){
   await verifyPrivate(fetch);
   await verifyLogin(fetch);
   console.log('Redirección a GitHub verificada. Falta probar el inicio de sesión en el navegador.');
   console.log('Acceso anónimo bloqueado. Abre '+companyOrigin+'/?empresas');
  }else{
   if(!['local','publicar','consola'].includes(mode))throw Error('Modo incorrecto.');
   const publish=mode!=='local';
   const input=mode==='consola'?((label,hidden)=>ask(label,hidden)):ask;
   await prepare(publish?'conectar':'local',params=>launch(params,publish,input));
  }
 }catch(err){console.error(err.message);process.exitCode=1}
}
