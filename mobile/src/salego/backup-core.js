'use strict';
// Copia de seguridad: un archivo que guarda la propia persona. No pasa por ningún servidor.
// Al recuperar, cada dato vuelve a pasar por la misma limpieza que al abrir la app.
const APP='SaleGo',FORMAT=1,LIMIT=8*1024*1024;
const FIELDS=['theme','gogo','saved','banks','entries','walletCards','walletStar','selectedPrograms','extra','subscriptions','memberSaved','onboarding','daily','compareIds','searchHistory','watch','shoppingSchedule'];
const LIST=['saved','banks','entries','walletCards','selectedPrograms'];
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const count=v=>Array.isArray(v)?v.length:0;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const pick=data=>Object.fromEntries(FIELDS.filter(k=>data[k]!==undefined).map(k=>[k,data[k]]));
const fileName=day=>'SaleGo-copia-'+day+'.json';
function make(data,day){
 if(!plain(data)||!DAY.test(day))throw Error('COPY_INVALID');
 return JSON.stringify({app:APP,format:FORMAT,day,data:pick(data)});
}
const fail=code=>({ok:false,message:code==='newer'?'Esta copia es de una versión más nueva. Actualiza SaleGo y vuelve a intentarlo.':code==='large'?'El archivo es demasiado grande para ser una copia de SaleGo.':'Ese archivo no es una copia de SaleGo o está dañado. No se cambió nada.'});
function read(text){
 if(typeof text!=='string'||!text)return fail();
 if(text.length>LIMIT)return fail('large');
 let v;try{v=JSON.parse(text.replace(/^\uFEFF/,''))}catch{return fail()}
 if(!plain(v)||v.app!==APP||!Number.isInteger(v.format)||v.format<1)return fail();
 if(v.format>FORMAT)return fail('newer');
 if(!plain(v.data)||!DAY.test(v.day)||LIST.some(k=>v.data[k]!==undefined&&!Array.isArray(v.data[k])))return fail();
 return {ok:true,day:v.day,data:pick(v.data)};
}
const words=(n,one,many)=>n+' '+(n===1?one:many);
function summary(data){
 const x=plain(data.extra)?data.extra:{};
 return [
  [count(data.banks),'banco','bancos'],
  [count(data.saved)+count(data.memberSaved),'favorito','favoritos'],
  [count(data.selectedPrograms),'beneficio vecinal o de telefonía','beneficios vecinales o de telefonía'],
  [count(data.entries),'compra anotada','compras anotadas'],
  [count(x.incomes),'ingreso','ingresos'],
  [count(plain(data.daily)?data.daily.items:null),'producto en tu lista','productos en tu lista']
 ].filter(r=>r[0]).map(r=>words(...r));
}
module.exports={FIELDS,LIMIT,fileName,make,read,summary};
