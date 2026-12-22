import {randomBytes} from 'node:crypto';
import {copyFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {Writable} from 'node:stream';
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
  workers_dev:true,preview_urls:false,keep_vars:false,observability:{enabled:false},
  assets:{directory:'./.private-e11',binding:'ASSETS',run_worker_first:true},
  d1_databases:[{binding:'SALEGO_DB',database_name:'salego-empresas-pruebas',database_id}],
  vars:{GITHUB_CLIENT_ID:client,BETA_ORIGIN:companyOrigin,MP_SUBSCRIPTIONS:'disabled',
   BETA_ALLOWED_GITHUB_IDS:reviewer?owner+','+reviewer:owner,SALEGO_REVIEWER_ID:reviewer||owner}
 };
}
async function ask(label,hidden){
 if(!process.stdin.isTTY)throw Error('Ejecuta la publicación en una terminal interactiva.');
 console.log(label);
 const output=hidden?new Writable({write(chunk,encoding,done){done()}}):process.stdout;
 const rl=createInterface({input:process.stdin,output,terminal:true,historySize:0});
 const redraw=()=>process.stdout.write('\r> '+'*'.repeat(Math.min(rl.line.length,64))+'\x1b[K');
 if(hidden){process.stdout.write('> ');process.stdin.on('keypress',redraw)}
 try{return (await rl.question('> ')).trim()}
 finally{if(hidden){process.stdin.off('keypress',redraw);console.log()}rl.close()}
}
export async function readRegistration(input=ask,notice=console.log){
 async function field(prompt,validate,hidden=false){
  for(let i=0;i<3;i++){
   const value=(await input(prompt,hidden)).trim();
   try{validate(value);return value}
   catch(error){notice(error.message)}
  }
  throw Error('Tres intentos incorrectos. Publicación cancelada sin enviar credenciales.');
 }
 notice('El Client ID y el revisor son visibles. Pega el secreto solo en el paso 3.');
 const id=await field('[1/3] Client ID de SaleGo Empresas Beta (obligatorio)',value=>configuration('test',value));
 const reviewer=await field('[2/3] ID numérico del revisor (solo pulsa Enter para omitirlo)',value=>configuration('test',id,value));
 const secret=await field('[3/3] Client secret de SaleGo Empresas Beta (oculto)',value=>{
  if(!/^[a-f0-9]{40}$/i.test(value))throw Error('Formato de Client secret incorrecto. Copia el secreto completo de la aplicación OAuth.');
 },true);
 return {id,reviewer,secret};
}
export async function verifyPrivate(request){
 for(const page of ['/','/index.html','/members/account','/members/feed','/ofertas.json','/version.json','/memberships.js']){
  const res=await request(companyOrigin+page,{redirect:'manual',signal:AbortSignal.timeout(10000)});
  if(res.status!==401||!res.headers.get('cache-control')?.includes('no-store'))throw Error('No se confirmó el bloqueo de '+page);
  if(page==='/'&&!(await res.text()).includes('/_beta/login'))throw Error('No aparece el acceso privado.');
 }
}
export async function launch({dir,run,database_id},publish,input=ask){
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
 const {id,reviewer,secret}=dialog?await readRegistration(windowsInput(),()=>{}):await readRegistration(input);
 config(id,reviewer);
 const file=join(dir,'private.json');
 writeFileSync(file,JSON.stringify({GITHUB_CLIENT_SECRET:secret,BETA_SESSION_KEY:randomBytes(32).toString('base64url')}),{mode:0o600,flag:'wx'});
 try{
  run('deploy','--secrets-file','private.json','--no-autoconfig');
 }finally{unlinkSync(file)}
 console.log('Cloudflare aceptó el despliegue. Comprobando acceso anónimo…');
 for(let i=0;i<5;i++){
  try{await verifyPrivate(fetch);console.log('Acceso anónimo bloqueado. Abre '+companyOrigin+'/?empresas');return}
  catch{if(i<4)await new Promise(r=>setTimeout(r,3000))}
 }
 throw Error('Despliegue enviado, sin verificar. No vuelvas a publicar. Ejecuta publicar-empresas.cmd verificar.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const mode=process.argv[2]||'local';
  if(mode==='verificar'){
   await verifyPrivate(fetch);
   console.log('Acceso anónimo bloqueado. Abre '+companyOrigin+'/?empresas');
  }else{
   if(!['local','publicar','consola'].includes(mode))throw Error('Modo incorrecto.');
   const publish=mode!=='local';
   const input=mode==='consola'?((label,hidden)=>ask(label,hidden)):ask;
   await prepare(publish?'conectar':'local',params=>launch(params,publish,input));
  }
 }catch(err){console.error(err.message);process.exitCode=1}
}
