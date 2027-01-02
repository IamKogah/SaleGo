'use strict';
// Lee los beneficios públicos de Tarjeta Cencosud Scotiabank y los deja listos para la próxima publicación.
// Son dos páginas, respeta robots.txt y, si algo no calza, conserva la última lectura buena.
// Uso: node scripts/traer-cencosud.cjs          lee y guarda
//      node scripts/traer-cencosud.cjs probar   lee y muestra el resultado, sin guardar
const fs=require('node:fs'),path=require('node:path');
const site=require('../src/salego/cencosud-core'),core=require('../src/salego/core'),hand=require('../src/salego/offers-2026-12-27.json').entries;
const {reader}=require('./renovar-descuentos.cjs');
const file=path.resolve(__dirname,'../src/salego/cencosud.json'),MIN=20;
const previous=()=>{try{const v=JSON.parse(fs.readFileSync(file,'utf8'));return Array.isArray(v.entries)?v:{entries:[]}}catch{return {entries:[]}}};
// Se compara con lo que seguiría vigente hoy, porque a fin de mes es normal que terminen muchas.
function check(rows,old,today){
 const before=old.entries.filter(o=>o.end>=today).length;
 if(rows.length<MIN)return 'Solo se reconocieron '+rows.length+' descuentos';
 return before>0&&rows.length<before*.6?'Hay muchos menos que la vez anterior: '+rows.length+' contra '+before:'';
}
async function main(args,read=reader()){
 const today=core.day(),old=previous(),test=args[0]==='probar';
 if(!test&&old.reviewedOn===today&&!args.includes('--todo')){console.log('Cencosud: ya se leyó hoy ('+old.entries.length+' descuentos).');return 0}
 console.log('Leyendo los beneficios oficiales de Cencosud Scotiabank.');
 const {rows,skipped}=site.build(await read('Cencosud',site.HOME),await read('Cencosud',site.ROUTE),hand,today),problem=check(rows,old,today);
 console.log('  Descuentos reconocidos: '+rows.length+' ('+rows.filter(o=>o.day_unknown59).length+' por confirmar el día)');
 const why={};for(const s of skipped)(why[s.reason]??=[]).push(s.name);
 for(const [k,v] of Object.entries(why))console.log('  Fuera, '+k+': '+v.length+(test||/^cambi|no repite|no coincide|no se reconoci|códigos/.test(k)?' ('+v.slice(0,8).join(', ')+(v.length>8?'…':'')+')':''));
 if(test)for(const o of rows)console.log('  - '+[o.name,o.discount,core.daysText(o,today),'hasta '+o.end.split('-').reverse().join('/')].join(' | '));
 if(problem){console.error('  No se guardó: '+problem+'. Se conserva la lectura anterior.');return 1}
 if(test)return 0;
 const tmp=file+'.tmp';fs.writeFileSync(tmp,'{"reviewedOn":"'+today+'","entries":[\n'+rows.map(o=>JSON.stringify(o)).join(',\n')+'\n]}\n');fs.renameSync(tmp,file);
 console.log('  Guardado.');return 0;
}
module.exports={check,main};
if(require.main===module)main(process.argv.slice(2)).then(c=>{process.exitCode=c},e=>{console.error('Cencosud: no se pudo leer ('+e.message+'). Se conserva la lectura anterior.');process.exitCode=1});
