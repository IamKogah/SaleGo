'use strict';
// Run only after the Expo SDK-compatible expo-secure-store package is installed.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function main(){
 try{require.resolve('expo-secure-store',{paths:[root]})}catch{
  console.error('Falta expo-secure-store. Ejecuta: npx.cmd @expo/agent-cli install expo-secure-store');
  process.exitCode=1;return;
 }
 const template=path.join(root,'native-auth','secure-session-store.native.ts.template');
 const dest=path.join(root,'src','salego','secure-session-store.native.ts');
 const source=fs.readFileSync(template,'utf8');
 if(fs.existsSync(dest)){
  if(!fs.lstatSync(dest).isFile()||fs.readFileSync(dest,'utf8')!==source){
   console.error('Ya existe un adaptador distinto; no se sobrescribió.');
   process.exitCode=1;return;
  }
 }else fs.writeFileSync(dest,source,{flag:'wx'});
 console.log('Adaptador SecureStore local preparado. Reinicia Expo con --clear para cargarlo.');
 console.log('En Mi cuenta activa Recordar sesión en este dispositivo antes de entrar. No se creó una cuenta ni se modificó Firebase.');
}
if(require.main===module)main();
