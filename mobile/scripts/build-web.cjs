'use strict';
// Compila la app para la beta web (/app). Solo escribe mobile/dist; no publica nada.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {resolveConfig}=require('./check-beta-auth.cjs');
const root=path.join(__dirname,'..'),dist=path.join(root,'dist');
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
// Algunos servidores descartan carpetas llamadas node_modules: se cambia el nombre y sus referencias.
function polish(dir){
 const old=path.join(dir,'assets','node_modules');
 if(fs.existsSync(old))fs.renameSync(old,path.join(dir,'assets','lib'));
 for(const file of files(dir).filter(f=>/\.(js|html)$/.test(f))){
  const text=fs.readFileSync(file,'utf8');
  let next=text.replaceAll('/assets/node_modules/','/assets/lib/');
  if(file.endsWith('.html'))next=next.replace('<html lang="en">','<html lang="es-CL">').replace('shrink-to-fit=no','viewport-fit=cover').replace('You need to enable JavaScript to run this app.','Activa JavaScript para usar SaleGo.').replace('</title>','</title><meta name="theme-color" content="#181612"><style id="page-color">html,body{background:#181612}@media(prefers-color-scheme:light){html,body{background:#FAF5EC}}</style>');
  if(next!==text)fs.writeFileSync(file,next);
 }
 fs.rmSync(path.join(dir,'metadata.json'),{force:true});
}
function verify(dir){
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const refs=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
 if(!refs.some(r=>r.endsWith('.js'))||refs.some(r=>!r.startsWith('/app/')||!fs.existsSync(path.join(dir,r.slice(5)))))throw Error('La página web compilada tiene enlaces incorrectos.');
 if(files(dir).some(f=>/\.(js|html)$/.test(f)&&fs.readFileSync(f,'utf8').includes('/assets/node_modules/')))throw Error('Quedaron rutas sin convertir.');
 return files(dir).length;
}
// Dependencias declaradas que todavía no están instaladas en este equipo.
const missing=dir=>Object.keys(JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8')).dependencies).filter(name=>!fs.existsSync(path.join(dir,'node_modules',name,'package.json')));
function build(){
 const config=resolveConfig(root,process.env);
 if(config.status!=='READY')throw Error('Falta la configuración de acceso ('+config.status+'). Ejecuta: node mobile/scripts/setup-beta-auth.cjs');
 const win=process.platform==='win32',run=(command,args,env)=>execFileSync(win?'cmd.exe':command,win?['/d','/c',[command,...args].join(' ')]:args,{cwd:root,stdio:'inherit',env:{...process.env,...env}});
 const lost=missing(root);
 if(lost.length){
  console.log('Instalando piezas nuevas de la app: '+lost.join(', '));
  run('npm',['install','--no-audit','--no-fund']);
  if(missing(root).length)throw Error('No se pudieron instalar: '+missing(root).join(', '));
 }
 fs.rmSync(dist,{recursive:true,force:true});
 const args=['expo','export','--platform','web','--clear','--output-dir','dist'];
 run('npx',args,{SALEGO_WEB_BASE:'/app',EXPO_PUBLIC_SALEGO_STORE:'',CI:'1',EXPO_NO_TELEMETRY:'1'});
 polish(dist);
 console.log('Versión web de la app lista · '+verify(dist)+' archivos. Sin publicar.');
}
module.exports={polish,verify,missing};
if(require.main===module)try{build()}catch(e){console.error(e.message);process.exitCode=1}
