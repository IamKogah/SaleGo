'use strict';
// Lee la lista pública de beneficios de Banco de Chile y la deja lista para la próxima publicación.
// Respeta robots.txt y espera 2 segundos entre páginas. Si algo no calza, conserva la última lectura buena.
// Uso: node scripts/traer-banco-chile.cjs          lee y guarda
//      node scripts/traer-banco-chile.cjs probar   lee y muestra el resultado, sin guardar
const fs=require('node:fs'),path=require('node:path');
const bank=require('../src/salego/bank-chile-core'),core=require('../src/salego/core'),renewal=require('../src/salego/renewal-core');
const {reader,load,save}=require('./renovar-descuentos.cjs');
const file=path.resolve(__dirname,'../src/salego/bank-chile.json'),MIN=200,PER=50;
const previous=()=>{try{const v=JSON.parse(fs.readFileSync(file,'utf8'));return Array.isArray(v.entries)?v:{entries:[]}}catch{return {entries:[]}}};
async function download(read){
 const all=[];let total=Infinity;
 for(let page=1;page<=60&&all.length<total;page++){
  const data=JSON.parse(await read('Banco de Chile',bank.API+'?per_page='+PER+'&page='+page));
  if(!Array.isArray(data.entries)||!Number.isInteger(data.meta?.total_entries))throw Error('La lista cambió de formato');
  total=data.meta.total_entries;if(!data.entries.length)break;all.push(...data.entries);
 }
 if(!all.length||all.length<total*.98)throw Error('La lista llegó incompleta: '+all.length+' de '+total);
 return all;
}
// Fichas revisadas a mano que la lista confirma igual: mismo enlace, término, porcentaje y días.
function confirmed(rows,data,today){
 const by=new Map(rows.map(o=>[o.url,o])),pct=o=>String(o.discount).match(/^(hasta )?\d{1,2}\s*%/i)?.[0].replace(/\s/g,'').toLowerCase();
 return core.merged(data,today).filter(o=>{const r=o.bank==='Banco de Chile'&&!o.private&&!o.required_plan&&by.get(o.url.replace(/\/$/,''));return r&&r.end===o.end&&pct(r)&&pct(r)===pct(o)&&Array.isArray(r.days)&&r.days.join()===[...(o.days||[])].sort((a,b)=>a-b).join()});
}
function check(rows,before){
 if(rows.length<MIN)return 'Solo se reconocieron '+rows.length+' descuentos';
 if(before>0&&rows.length<before*.6)return 'Hay muchos menos que la vez anterior: '+rows.length+' contra '+before;
 return '';
}
async function main(args,read=reader()){
 const today=core.day(),old=previous(),test=args[0]==='probar';
 if(!test&&old.reviewedOn===today&&!args.includes('--todo')){console.log('Banco de Chile: la lista ya se leyó hoy ('+old.entries.length+' descuentos).');return 0}
 console.log('Leyendo la lista oficial de Banco de Chile. Tarda cerca de un minuto.');
 const {rows,skipped}=bank.build(await download(read),today),problem=check(rows,old.entries.length);
 const later=new Date(Date.parse(today)+7*86400000).toISOString().slice(0,10);
 console.log('  Descuentos reconocidos: '+rows.length+' ('+rows.filter(o=>o.end>later).length+' siguen después del '+later.split('-').reverse().join('/')+')');
 console.log('  Sin día claro, se mostrarán por confirmar: '+rows.filter(o=>o.day_unknown59).length);
 for(const [k,n] of Object.entries(skipped).sort((a,b)=>b[1]-a[1]))console.log('  Descartados, '+k+': '+n);
 if(test)for(const o of rows.filter((_,i)=>i%Math.ceil(rows.length/12)===0))console.log('  - '+[o.name,o.discount,core.daysText(o,today),'hasta '+o.end.split('-').reverse().join('/'),o.terms].join(' | '));
 if(problem){console.error('  No se guardó: '+problem+'. Se conserva la lectura anterior.');return 1}
 if(test)return 0;
 const {dataset}=require('../src/salego/catalog-data'),{entries}=load(),same=confirmed(rows,dataset,today);
 for(const o of same)if(!/^bch-/.test(o.id))entries[o.id]={checked:today,signature:renewal.signature(o),source:o.url,level:'lista'};
 save(entries,today);
 const tmp=file+'.tmp';fs.writeFileSync(tmp,'{"reviewedOn":"'+today+'","entries":[\n'+rows.map(o=>JSON.stringify(o)).join(',\n')+'\n]}\n');fs.renameSync(tmp,file);
 console.log('  Guardado.');return 0;
}
module.exports={download,confirmed,check,main};
if(require.main===module)main(process.argv.slice(2)).then(c=>{process.exitCode=c},e=>{console.error('Banco de Chile: no se pudo leer la lista ('+e.message+'). Se conserva la lectura anterior.');process.exitCode=1});
