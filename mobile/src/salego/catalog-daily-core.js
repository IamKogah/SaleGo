'use strict';
// Catálogo diario de Bci: lo revisa y publica el proceso automático del repositorio.
// Se valida todo antes de usarlo; si algo no cumple, se conserva lo que trae la app.
const core=require('./core');
const life=require('./generated/lifecycle696');
const SOURCE='https://raw.githubusercontent.com/IamKogah/SaleGo/main/site/ofertas.json';
const MAX_BYTES=2000000;
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function cleanRow(o,today){
 if(!o||typeof o!=='object'||o.bank!=='Bci'||!/^bci-tabla-[a-f0-9]{8,40}$/.test(o.id)||!text(o.name,160)||!text(o.category,60)||!text(o.discount,80)||!text(o.card,200)||!text(o.terms,3000))return null;
 if(typeof o.url!=='string'||o.url.length>400||!/^https:\/\/www\.bci\.cl\/[^\s"'<>\\]*$/.test(o.url))return null;
 if(!Array.isArray(o.days)||!o.days.length||o.days.length>7||new Set(o.days).size!==o.days.length||!o.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6))return null;
 if(![o.start,o.end,o.checked].every(life.valid)||o.end<o.start||o.checked>today||o.end<o.checked)return null;
 const {id,name,bank,category,discount,card,start,end,days,terms,url,checked}=o;
 return {name,bank,category,discount,card,start,end,days:[...days],terms,url,checked,id};
}
function clean(raw,today){
 if(!Array.isArray(raw)||raw.length>2000||!life.valid(today))return null;
 const seen=new Set(),rows=[];
 for(const o of raw){const r=cleanRow(o,today);if(r&&!seen.has(r.id)){seen.add(r.id);rows.push(r)}}
 // Una entrega casi vacía o vieja suele ser un error de lectura, no el fin de los descuentos.
 if(rows.length<20||newest(rows)<new Date(Date.parse(today)-7*86400000).toISOString().slice(0,10))return null;
 return rows;
}
const newest=rows=>rows.reduce((d,o)=>o.checked>d?o.checked:d,'');
const daily=o=>/^bci-tabla-/.test(o.id);
// Conserva las restricciones que se agregaron a mano sobre la misma ficha.
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical({...a,checked:''}))===JSON.stringify(canonical({...b,checked:''}));
function apply(snapshot,rows){
 const old=snapshot.base.filter(daily);
 if(!rows?.length||newest(rows)<=newest(old))return false;
 const others=snapshot.base.filter(o=>!daily(o)),urls=new Set(others.filter(o=>o.bank==='Bci').map(o=>o.url.replace(/\/$/,'')));
 const next=rows.filter(o=>!urls.has(o.url.replace(/\/$/,''))).map(o=>{
  const r=core.reviewFor(o.id),c=r?.changes||{};
  if(!r||!same(o,r.expected))return o;
  return {...o,...(typeof c.terms==='string'&&c.terms.startsWith(o.terms+' ')?{terms:c.terms}:{}),...(life.valid(c.end)&&c.end<=o.end&&c.end>=o.checked?{end:c.end}:{})};
 });
 snapshot.base=[...others,...next];
 return true;
}
const stale=(snapshot,today)=>newest(snapshot.base.filter(daily))<today;
// Avisa solo si la descarga falló y lo que hay tiene más de un día.
const status={failed:false};
const behind=(snapshot,today)=>newest(snapshot.base.filter(daily))<new Date(Date.parse(today)-86400000).toISOString().slice(0,10);
module.exports={status,behind,SOURCE,MAX_BYTES,clean,apply,newest,stale};
