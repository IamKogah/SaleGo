import React,{useEffect,useRef,useState} from 'react';
import {View} from 'react-native';
import {Text} from './text';
import type {MapProps,Region} from './nearby-types';
// La web usa Leaflet y OpenStreetMap, que ya sirve la beta desde el mismo sitio.
let library:Promise<any>|null=null;
const load=()=>{
 const g=globalThis as any;
 if(g.L)return Promise.resolve(g.L);
 return library??=new Promise<any>((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='/vendor/leaflet/leaflet.css';document.head.append(css);
  const s=document.createElement('script');s.src='/vendor/leaflet/leaflet.js';s.onload=()=>g.L?resolve(g.L):reject(Error());s.onerror=()=>reject(Error());document.head.append(s);
 }).catch(e=>{library=null;throw e});
};
const bounds=(r:Region)=>[[r.latitude-r.latitudeDelta/2,r.longitude-r.longitudeDelta/2],[r.latitude+r.latitudeDelta/2,r.longitude+r.longitudeDelta/2]];
export default function NearbyMap(props:MapProps){
 const {clusters,target,targetKey,position,selected,accent,onAccent}=props;
 const box=useRef<React.ComponentRef<typeof View>>(null),map=useRef<any>(null),layer=useRef<any>(null),calls=useRef(props),[state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{calls.current=props});
 useEffect(()=>{
  let active=true;
  load().then(L=>{
   if(!active||!box.current)return;
   const m=L.map(box.current as unknown as HTMLElement,{scrollWheelZoom:false,zoomAnimation:false}).fitBounds(bounds(calls.current.target),{animate:false});
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{referrerPolicy:'origin',maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(m);
   layer.current=L.layerGroup().addTo(m);map.current=m;
   const report=()=>{const b=m.getBounds(),c=b.getCenter();calls.current.onRegion({latitude:c.lat,longitude:c.lng,latitudeDelta:b.getNorth()-b.getSouth(),longitudeDelta:b.getEast()-b.getWest()})};
   m.on('moveend',report);setState('ready');report();
  }).catch(()=>{if(active)setState('error')});
  return()=>{active=false;map.current?.remove();map.current=null};
 },[]);
 useEffect(()=>{map.current?.fitBounds(bounds(target),{animate:false})},[targetKey]);
 useEffect(()=>{
  const L=(globalThis as any).L,group=layer.current;
  if(state!=='ready'||!group)return;
  group.clearLayers();
  for(const c of clusters){
   const on=c.key===selected,pin=document.createElement('span');
   pin.textContent=c.places.length>1?String(c.places.length):'%';
   pin.style.cssText='display:flex;box-sizing:border-box;width:100%;height:100%;align-items:center;justify-content:center;border-radius:18px;font:800 13px system-ui,sans-serif;background:'+(on?onAccent:accent)+';color:'+(on?accent:onAccent)+';border:2px solid '+(on?accent:onAccent);
   L.marker([c.lat,c.lon],{icon:L.divIcon({className:'',html:pin,iconSize:[c.places.length>99?46:36,36]}),title:c.places.length>1?c.places.length+' locales':c.places[0].name}).on('click',()=>calls.current.onSelect(c)).addTo(group);
  }
  if(position)L.circleMarker([position.lat,position.lon],{radius:8,color:'#fff',weight:3,fillColor:'#2F7BF6',fillOpacity:1}).addTo(group);
 },[clusters,position,selected,accent,onAccent,state]);
 return <View style={{flex:1,zIndex:0}}><View ref={box} style={{flex:1}}/>{state!=='ready'&&<View style={{position:'absolute',inset:0,alignItems:'center',justifyContent:'center',padding:20}}><Text style={{color:accent,textAlign:'center'}}>{state==='error'?'El mapa no está disponible aquí. Usa la lista de abajo.':'Cargando mapa…'}</Text></View>}</View>;
}
