'use strict';
// Se ejecuta antes de las pruebas del panel. Detecta una actualización de Git a medias y lo dice con claridad.
// Solo lee: no cambia archivos ni la configuración de Git.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const BRANCH='feat/publicar-promociones',CODE=/\.(mjs|cjs|js|json|tsx?|html|css|cmd)$/i;
const marked=text=>/^<{7} /m.test(text)&&/^>{7} /m.test(text);
function scan(root,dirs=['beta-access','site','mobile/src','mobile/scripts']){
 const out=[];
 const walk=rel=>{for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
  const next=rel+'/'+e.name;
  if(e.isDirectory()){if(e.name!=='node_modules'&&!e.name.startsWith('.'))walk(next)}
  else if(e.isFile()&&CODE.test(e.name)&&marked(fs.readFileSync(path.join(root,next),'utf8')))out.push(next);
 }};
 for(const d of dirs)if(fs.existsSync(path.join(root,d)))walk(d);
 return out;
}
function check(root,git){
 const damaged=[...new Set([...scan(root),...git('diff','--name-only','--diff-filter=U').split('\n').filter(Boolean)])];
 const branch=git('rev-parse','--abbrev-ref','HEAD'),upstream=git('config','--get','branch.'+branch+'.merge').replace('refs/heads/','');
 return {damaged,branch,wrong:branch===BRANCH&&!!upstream&&upstream!==BRANCH?upstream:''};
}
module.exports={marked,scan,check};
if(require.main===module){
 const root=path.resolve(__dirname,'../..');
 const git=(...a)=>{const r=spawnSync('git',a,{cwd:root,encoding:'utf8'});return r.status===0?r.stdout.trim():''};
 const r=check(root,git);
 if(r.wrong)console.log('AVISO: git pull trae la rama '+r.wrong+' en vez de '+BRANCH+'. No uses git pull hasta corregirlo. Copia este mensaje en el chat de SaleGo.');
 if(r.damaged.length){
  console.error('\nALTO: una actualización de Git quedó a medias. No se publicó nada.\nArchivos afectados: '+r.damaged.slice(0,8).join(', ')+(r.damaged.length>8?' y '+(r.damaged.length-8)+' más':'')+'\nCopia este mensaje en el chat de SaleGo.');
  process.exitCode=1;
 }
}
