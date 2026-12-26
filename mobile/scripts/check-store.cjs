'use strict';
// Revisión local antes de publicar en las tiendas. No cambia, sube ni compila nada.
const fs=require('node:fs');
const path=require('node:path');
function pngInfo(bytes){return bytes.length>26&&bytes.readUInt32BE(0)===0x89504e47?{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),alpha:[4,6].includes(bytes[25])}:null}
const idOK=v=>typeof v==='string'&&/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){1,}$/.test(v);
function review({expo,icon,legal,origin,project,env}){
 const items=[];const add=(ok,title,fix)=>items.push({ok:!!ok,title,fix});
 add(env.EXPO_PUBLIC_SALEGO_STORE==='true','Modo tienda activado','Compilar con EXPO_PUBLIC_SALEGO_STORE=true');
 add(idOK(expo.ios?.bundleIdentifier),'Identificador de iPhone','Definir ios.bundleIdentifier en app.json. No se puede cambiar después de publicar');
 add(idOK(expo.android?.package),'Identificador de Android','Definir android.package en app.json. No se puede cambiar después de publicar');
 add(icon&&icon.width===1024&&icon.height===1024&&!icon.alpha,'Ícono de 1024 px sin transparencia','Reemplazar assets/salego-icon.png');
 add(legal.ready,'Textos legales completos','Completar RESPONSABLE y FECHA en src/salego/legal-core.js');
 add(!/beta/i.test(JSON.stringify(legal.DOCS)),'Textos legales sin mención a la beta','Cambiar «etapa beta» en los términos');
 add(!/beta|sandbox|test/i.test(origin),'Servidor de comercios de producción','Cambiar ORIGIN en src/salego/remote-core.js');
 add(!/beta/i.test(project),'Cuentas en un proyecto Firebase de producción','Cambiar PROJECT en src/salego/auth-core.js');
 return items;
}
function load(root,env=process.env){
 const {expo}=JSON.parse(fs.readFileSync(path.join(root,'app.json'),'utf8'));
 return {expo,env,icon:pngInfo(fs.readFileSync(path.join(root,expo.icon))),legal:require('../src/salego/legal-core'),origin:require('../src/salego/remote-core').ORIGIN,project:require('../src/salego/auth-core').PROJECT};
}
module.exports={review,pngInfo,load};
if(require.main===module){
 const items=review(load(path.join(__dirname,'..')));
 for(const v of items)console.log((v.ok?'[LISTO]  ':'[FALTA]  ')+v.title+(v.ok?'':' -> '+v.fix));
 const left=items.filter(v=>!v.ok).length;
 console.log(left?'\nFaltan '+left+' de '+items.length+'. Todavía no conviene enviar la app a revisión.':'\nTodo listo en esta revisión. Falta probar la compilación en un teléfono.');
 process.exitCode=left?1:0;
}
