'use strict';
// Compila la beta abierta y gratis: web estática sin comercios ni pagos.
// Las cuentas opcionales entran solo si se encendieron en este computador con cuentas-beta.cmd.
// Solo escribe mobile/dist-abierta; no publica nada.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {polish,missing}=require('./build-web.cjs');
const accounts=require('./cuentas.cjs');
const root=path.join(__dirname,'..'),site=path.join(root,'..','site'),out=path.join(root,'dist-abierta');
const ADDRESS=/^https:\/\/[a-z0-9-]+\.pages\.dev$/;
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
const POLICY="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://tile.openstreetmap.org; font-src 'self' data:; connect-src 'self' https://raw.githubusercontent.com/IamKogah/SaleGo/; worker-src 'self' blob:; object-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'";
// El mapa exige saber qué sitio pide las imágenes, por eso no se oculta el origen.
const HEADERS=`/*
  Content-Security-Policy: ${POLICY}
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex
/_expo/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
// Portal de empresas y contador anónimo: mismo servidor, que solo acepta esta web.
const SERVER=require('../src/salego/remote-core').ORIGIN;
const ACCOUNT_HOSTS=' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com '+SERVER+';';
const headersFor=on=>on?HEADERS.replace('/IamKogah/SaleGo/;','/IamKogah/SaleGo/'+ACCOUNT_HOSTS):HEADERS;
const MANIFEST={name:'SaleGo Beta',short_name:'SaleGo',lang:'es-CL',start_url:'/',scope:'/',display:'standalone',background_color:'#171719',theme_color:'#171719',icons:[192,512].map(n=>({src:`/icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))};
function dress(dir,address,on=false){
 if(!ADDRESS.test(address))throw Error('Dirección web inválida.');
 polish(dir);
 for(const n of [192,512])fs.copyFileSync(path.join(site,`icon-${n}.png`),path.join(dir,`icon-${n}.png`));
 fs.cpSync(path.join(site,'vendor'),path.join(dir,'vendor'),{recursive:true});
 fs.writeFileSync(path.join(dir,'manifest.webmanifest'),JSON.stringify(MANIFEST));
 fs.writeFileSync(path.join(dir,'_headers'),headersFor(on));
 // Dirección propia para empresas. Solo existe con las cuentas encendidas.
 if(on){fs.mkdirSync(path.join(dir,'empresas'),{recursive:true});fs.writeFileSync(path.join(dir,'empresas','index.html'),'<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/?empresas"><title>Empresas · SaleGo</title><body style="font:18px/1.5 system-ui;background:#171719;color:#faf6ee;padding:40px"><a style="color:#e9bd70" href="/?empresas">Abrir el portal de empresas</a></body></html>')}
 // Sin esta página, Cloudflare respondería el inicio cuando falta un archivo y ocultaría el error.
 fs.writeFileSync(path.join(dir,'404.html'),'<!doctype html><html lang="es-CL"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>No encontrada · SaleGo</title><body style="font:18px/1.5 system-ui;background:#171719;color:#faf6ee;text-align:center;padding:20vh 20px"><h1>Esta página no existe</h1><p><a style="color:#f0c56b" href="/">Ir a SaleGo</a></p></body></html>');
 const file=path.join(dir,'index.html'),title='SaleGo · Beta gratis',about='Los descuentos de tus bancos y el control de tus gastos, en un solo lugar. Gratis y sin crear una cuenta.';
 const head=`<title>${title}</title><meta name="description" content="${about}"><meta name="robots" content="noindex"><meta property="og:type" content="website"><meta property="og:locale" content="es_CL"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}"><meta property="og:url" content="${address}/"><meta property="og:image" content="${address}/icon-512.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="SaleGo"><meta name="apple-mobile-web-app-status-bar-style" content="black">`;
 const html=fs.readFileSync(file,'utf8');
 if(!/<title>[^<]*<\/title>/.test(html))throw Error('No se reconoció la página compilada.');
 fs.writeFileSync(file,html.replace(/<title>[^<]*<\/title>/,()=>head));
}
// Se detiene si algo privado terminó dentro de lo que se va a publicar.
function verify(dir,key=''){
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const refs=[...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m=>m[1]);
 if(!refs.some(r=>r.endsWith('.js'))||refs.some(r=>!fs.existsSync(path.join(dir,r))))throw Error('La página compilada tiene enlaces incorrectos.');
 const all=files(dir);
 for(const f of all.filter(f=>/\.(m?js|html|json|webmanifest)$/.test(f))){
  const text=fs.readFileSync(f,'utf8');
  // La única clave permitida es la pública de las cuentas opcionales, y solo si están encendidas.
  if((text.match(/AIza[\w-]{35}/g)||[]).some(v=>v!==key))throw Error('Quedó una clave de acceso dentro de la web. Compilación detenida.');
  for(const [,ref] of text.matchAll(/["'`](\/vendor\/[\w./-]+\.(?:m?js|css))["'`]/g))if(!fs.existsSync(path.join(dir,ref)))throw Error('Falta el archivo '+ref+'.');
  if(text.includes('/assets/node_modules/'))throw Error('Quedaron rutas sin convertir.');
 }
 if(all.some(f=>/\.(map|env|sql|pem|key)$/.test(f)))throw Error('Hay archivos que no deben publicarse.');
 return all.length;
}
function build(address='https://salego-beta.pages.dev'){
 const users=accounts.read();
 const win=process.platform==='win32',run=(command,args,env)=>execFileSync(win?'cmd.exe':command,win?['/d','/c',[command,...args].join(' ')]:args,{cwd:root,stdio:'inherit',env:{...process.env,...env}});
 if(missing(root).length){console.log('Instalando piezas nuevas de la app…');run('npm',['install','--no-audit','--no-fund'])}
 fs.rmSync(out,{recursive:true,force:true});
 // Sin archivos .env: la clave de acceso de la beta privada no entra en esta versión.
 run('npx',['expo','export','--platform','web','--clear','--output-dir','dist-abierta'],{SALEGO_WEB_BASE:'',EXPO_NO_DOTENV:'1',EXPO_PUBLIC_SALEGO_OPEN:'true',EXPO_PUBLIC_SALEGO_STORE:'',EXPO_PUBLIC_SALEGO_OPEN_ACCOUNTS:users?'true':'',EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED:users?'true':'',EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY:users?.key||'',EXPO_PUBLIC_SALEGO_GOOGLE_WEB_CLIENT_ID:users&&address===accounts.SITE?users.google:'',EXPO_PUBLIC_SALEGO_OWNER_NAME:users?.nombre||'',EXPO_PUBLIC_SALEGO_OWNER_ADDRESS:users?.domicilio||'',CI:'1',EXPO_NO_TELEMETRY:'1'});
 dress(out,address,!!users);
 console.log('Beta gratis lista · '+verify(out,users?.key)+' archivos · Cuentas '+(users?'encendidas: correo'+(users.google?' y Google':''):'apagadas')+'. Sin publicar.');
 return out;
}
module.exports={build,dress,verify,headersFor,ADDRESS,HEADERS,POLICY,out};
if(require.main===module)try{build()}catch(e){console.error(e.message);process.exitCode=1}
