'use strict';
// Cartolas: lectura en el dispositivo. Nunca se guarda el archivo, su clave ni el número de cuenta.
const cartola=require('./generated/cartola');
const {CATEGORIES,money}=require('./screens-core');
const MAX_BYTES=5*1024*1024;
const PDF_ERRORS={PASSWORD:'Este PDF tiene clave. Escríbela para abrirlo.',WRONG_PASSWORD:'La clave del PDF no es correcta.',PAGES:'Máximo 30 páginas por PDF.',READ:'No se pudo leer el PDF. Descárgalo de nuevo o exporta CSV o Excel.',TIMEOUT:'La lectura tardó demasiado. Prueba con un solo mes o usa CSV.'};
const kind=name=>{const ext=String(name||'').toLowerCase().split('.').pop();return ext==='pdf'||ext==='xlsx'?ext:['csv','txt','tsv'].includes(ext)?'csv':null};
const cp1252='€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
// Hermes no trae windows-1252, que usan varios bancos.
function decode(bytes){
 const latin=()=>{let s='';for(const b of bytes)s+=b>127&&b<160?cp1252[b-128]:String.fromCharCode(b);return s};
 let s='',i=bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf?3:0;
 while(i<bytes.length){
  const b=bytes[i++];
  if(b<128){s+=String.fromCharCode(b);continue}
  const more=b>=0xc2&&b<=0xdf?1:b>=0xe0&&b<=0xef?2:b>=0xf0&&b<=0xf4?3:0;
  if(!more)return latin();
  let code=b&(63>>more);
  for(let j=0;j<more;j++){const c=bytes[i++];if(c===undefined||(c&0xc0)!==0x80)return latin();code=code*64+(c&63)}
  if(code>0x10ffff||(more===2&&code<0x800)||(more===3&&code<0x10000))return latin();
  s+=String.fromCodePoint(code);
 }
 return s;
}
async function readTable(type,bytes,today){
 if(type==='csv')return cartola.parse(cartola.csv(decode(bytes)),today);
 const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 cartola.validateExcel(buffer);
 let rows;
 try{rows=await require('./generated/cartola-excel').readSheet(buffer,1)}catch{throw Error('No se pudo leer el Excel. Quítale la clave o exporta los movimientos a CSV.')}
 return cartola.parse(rows,today);
}
const readPages=(pages,today)=>cartola.pages(pages,today);
function review(result,entries,incomes,pdf){
 const checked=!!result.mercadoPago?.verified;
 return cartola.review(result.items,{entries,incomes},pdf&&!checked).map((x,i)=>({...x,key:String(i),category:CATEGORIES.includes(x.category)?x.category:'Otros'}));
}
const totals=rows=>rows.reduce((t,x)=>{if(x.include){t.count++;t[x.kind]+=x.amount}return t},{count:0,income:0,expense:0});
function records(rows,batchId,id){
 const entries=[],incomes=[];
 for(const x of rows){
  if(!x.include||!money(x.amount)||!x.amount)continue;
  const row={id:id(),name:x.name,date:x.date,batchId};
  if(x.kind==='income')incomes.push({...row,amount:x.amount});
  else entries.push({...row,amount:0,paid:x.amount,category:CATEGORIES.includes(x.category)?x.category:'Otros'});
 }
 const recent=(a,b)=>b.date.localeCompare(a.date);
 return {entries:entries.sort(recent),incomes:incomes.sort(recent)};
}
function batches(entries,incomes){
 const map=new Map();
 const add=(x,k,amount)=>{if(!x.batchId)return;const b=map.get(x.batchId)||{id:x.batchId,count:0,income:0,expense:0,from:x.date,to:x.date};b.count++;b[k]+=amount;if(x.date<b.from)b.from=x.date;if(x.date>b.to)b.to=x.date;map.set(x.batchId,b)};
 for(const x of entries)add(x,'expense',x.paid||0);
 for(const x of incomes)add(x,'income',x.amount);
 return [...map.values()].sort((a,b)=>b.to.localeCompare(a.to));
}
const without=(rows,batchId)=>rows.filter(x=>x.batchId!==batchId);
module.exports={MAX_BYTES,PDF_ERRORS,kind,decode,readTable,readPages,review,totals,records,batches,without};
