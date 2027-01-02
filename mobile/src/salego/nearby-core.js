'use strict';
// Locales con beneficio. Coordenadas y direcciones: site/locales.json (MINSAL y OpenStreetMap, ODbL).
const core=require('./core');
const wallet=require('./wallet-core');
const distance=(a,b)=>{const r=Math.PI/180,d=(b.lat-a.lat)*r,e=(b.lon-a.lon)*r,v=Math.sin(d/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(e/2)**2;return 12742*Math.asin(Math.sqrt(Math.min(1,Math.max(0,v))))};
const point=l=>Number.isFinite(l.lat)&&Number.isFinite(l.lon)&&l.lat>=-56&&l.lat<=-17&&l.lon>=-76&&l.lon<=-66;
// Se exige ficha, nombre y enlace: un local de otra campaña no debe aparecer.
function available(offers,locales,today){
 const live=new Map(offers.filter(o=>core.eligible(o,today)&&(!o.channels?.length||o.channels.includes('presencial'))).map(o=>[o.id,o]));
 return locales.flatMap(l=>{const o=live.get(l.id);return o&&core.norm(o.name)===core.norm(l.name)&&o.url===l.benefitSource&&typeof l.address==='string'&&l.address.trim()?[{l,o}]:[]});
}
function places(rows,f,today,position){
 const q=core.norm(f.query||''),days=new Map(),map=new Map();
 for(const {l,o} of rows){
  if((f.region&&l.region!==f.region)||(f.commune&&l.commune!==f.commune)||(f.offerId&&o.id!==f.offerId))continue;
  if(f.mine&&!(f.banks.includes(o.bank)&&wallet.matchesWallet(o,f.banks,f.cards)))continue;
  if(q&&!core.norm([l.name,l.address,l.commune,o.bank].join(' ')).includes(q))continue;
  if(f.onlyToday){if(!days.has(o.id))days.set(o.id,core.availability(o,today).today);if(!days.get(o.id))continue}
  const km=position&&point(l)?distance(position,l):null;
  if(f.radius&&(km===null||km>f.radius))continue;
  const key=core.norm(l.address);
  if(!map.has(key))map.set(key,{key,name:l.name.split(' — ')[0].trim(),address:l.address,commune:l.commune,lat:point(l)?l.lat:null,lon:point(l)?l.lon:null,km,offers:[]});
  const place=map.get(key);
  if(!place.offers.some(x=>x.id===o.id))place.offers.push(o);
 }
 return [...map.values()].sort((a,b)=>position?(a.km??Infinity)-(b.km??Infinity)||a.name.localeCompare(b.name,'es'):a.name.localeCompare(b.name,'es')||a.address.localeCompare(b.address,'es'));
}
// Agrupa pines que se taparían. La celda depende del zoom, así que al acercar se separan.
function clusters(items,region,max=60){
 const w=region.longitudeDelta/5,h=region.latitudeDelta/7,map=new Map();
 for(const x of items){
  if(x.lat===null||Math.abs(x.lat-region.latitude)>region.latitudeDelta*.75||Math.abs(x.lon-region.longitude)>region.longitudeDelta*.75)continue;
  const key=Math.floor(x.lat/h)+','+Math.floor(x.lon/w);
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(x);
 }
 return [...map.values()].sort((a,b)=>b.length-a.length).slice(0,max).map(places=>({key:places[0].key+'|'+places.length,places,lat:places.reduce((n,x)=>n+x.lat,0)/places.length,lon:places.reduce((n,x)=>n+x.lon,0)/places.length}));
}
function fit(points,min=.02){
 if(!points.length)return null;
 const lat=points.map(x=>x.lat),lon=points.map(x=>x.lon),a=Math.min(...lat),b=Math.max(...lat),c=Math.min(...lon),d=Math.max(...lon);
 return {latitude:(a+b)/2,longitude:(c+d)/2,latitudeDelta:Math.max(min,(b-a)*1.3),longitudeDelta:Math.max(min,(d-c)*1.3)};
}
const SANTIAGO={latitude:-33.45,longitude:-70.64,latitudeDelta:.32,longitudeDelta:.32};
// Sin filtro no conviene mostrar Chile completo: se parte en Santiago o cerca de la persona.
function start(items,position,filtered){
 const shown=items.filter(x=>x.lat!==null);
 if(position)return fit([position,...shown.slice(0,filtered?shown.length:12)])||SANTIAGO;
 return filtered&&shown.length?fit(shown):SANTIAGO;
}
const distanceLabel=km=>km===null?'':km<1?'a '+Math.max(10,Math.round(km*100)*10)+' m':'a '+km.toFixed(1).replace('.',',')+' km';
const names=(rows,key)=>[...new Set(rows.map(x=>x.l[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
module.exports={available,places,clusters,fit,start,distance,distanceLabel,names,SANTIAGO};
