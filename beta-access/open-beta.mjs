// Beta abierta y gratis en Cloudflare Pages: solo archivos estáticos.
// No usa la base de datos, las claves ni el Worker de la beta privada.
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const {build,out,ADDRESS}=require('../mobile/scripts/build-open.cjs');
export const project='salego-beta';
const account='9618ea2979a04d64f1f26e37f0f286f1';
function wrangler(...args){
 // Solo constantes internas llegan al procesador de comandos de Windows.
 const win=process.platform==='win32',cli=['npx','--yes','wrangler@4.176.0',...args];
 try{
  return execFileSync(win?'cmd.exe':'npx',win?['/d','/c',cli.map(a=>/\s/.test(a)?'"'+a+'"':a).join(' ')]:cli.slice(1),{cwd:tmpdir(),encoding:'utf8',stdio:['ignore','pipe','pipe'],windowsVerbatimArguments:win,maxBuffer:2**25,
   env:{...process.env,CI:'true',CLOUDFLARE_ACCOUNT_ID:account,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}});
 }catch(e){
  const text=String(e.stdout)+String(e.stderr);
  if(/authenticat|login|non-interactive|CLOUDFLARE_API_TOKEN|permission|unauthorized|forbidden|10000|not logged/i.test(text))throw Error('Cloudflare pide iniciar sesión. Ejecuta: npx.cmd --yes wrangler@4.176.0 login');
  throw Error('Falló Cloudflare en «'+args.slice(0,3).join(' ')+'». Revisa tu internet y vuelve a intentar.');
 }
}
// La dirección la asigna Cloudflare: si «salego-beta» está ocupado, agrega un sufijo.
export function address(listing){
 let list;
 try{list=JSON.parse(listing.slice(listing.indexOf('[')))}catch{throw Error('Respuesta de Cloudflare no reconocida.')}
 const found=(Array.isArray(list)?list:[]).find(v=>(v['Project Name']??v.name)===project);
 if(!found)return '';
 const host=String(found['Project Domains']??found.subdomain??'').split(',').map(v=>v.trim()).find(v=>v.endsWith('.pages.dev'));
 if(!host||!ADDRESS.test('https://'+host))throw Error('No se reconoció la dirección de la beta.');
 return 'https://'+host;
}
export async function check(url,request=fetch){
 const get=path=>request(url+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});
 const home=await get('/'),html=await home.text();
 if(home.status!==200||!html.includes('SaleGo · Beta gratis'))throw Error('La página no respondió como se esperaba.');
 if(!home.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"))throw Error('Faltan las reglas de seguridad.');
 const script=/src="(\/_expo\/[^"]+\.js)"/.exec(html)?.[1];
 if(!script||(await get(script)).status!==200)throw Error('La app no se pudo descargar.');
}
export async function publish({run=wrangler,make=build,test=check,wait=ms=>new Promise(r=>setTimeout(r,ms)),log=console.log}={}){
 let url=address(run('pages','project','list','--json'));
 if(!url){
  log('Creando el espacio gratuito «'+project+'» en Cloudflare…');
  run('pages','project','create',project,'--production-branch','main');
  url=address(run('pages','project','list','--json'));
  if(!url)throw Error('No se confirmó la creación. Vuelve a ejecutar el comando.');
 }
 make(url);
 run('pages','deploy',out,'--project-name',project,'--branch','main','--commit-dirty=true','--commit-message','beta');
 for(let i=0;i<8;i++){
  try{await test(url);log('\nBETA GRATIS PUBLICADA\nComparte este enlace: '+url);return url}
  catch(e){if(i===7)throw Error('Se envió, pero falta confirmar: '+e.message+' Abre '+url+' en unos minutos.');await wait(5000)}
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv[2]==='publicar')await publish();
  else{build();console.log('Para publicarla: .\\beta-gratis.cmd publicar')}
 }catch(e){console.error(e.message);process.exitCode=1}
}
