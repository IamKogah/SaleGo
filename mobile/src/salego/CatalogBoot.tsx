import React,{useEffect,useState} from 'react';
import {ActivityIndicator,useColorScheme,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {core,dataset,Benefit,Catalog} from './types';
const daily:{status:{failed:boolean};behind:(snapshot:Catalog,today:string)=>boolean;SOURCE:string;MAX_BYTES:number;clean:(raw:unknown,today:string)=>Benefit[]|null;apply:(snapshot:Catalog,rows:Benefit[])=>boolean;stale:(snapshot:Catalog,today:string)=>boolean}=require('./catalog-daily-core');
const KEY='salego.catalog.v1',WAIT=2500;
async function download(today:string){
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),12000);
 try{
  const response=await fetch(daily.SOURCE,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'} as RequestInit);
  if(!response.ok)return null;
  const text=await response.text();
  if(text.length>daily.MAX_BYTES)return null;
  const rows=daily.clean(JSON.parse(text),today);
  if(rows)await AsyncStorage.setItem(KEY,JSON.stringify(rows)).catch(()=>{});
  return rows;
 }catch{return null}finally{clearTimeout(timer)}
}
// Primero lo guardado; luego, a lo más 2,5 s por lo nuevo. Si tarda más, queda listo para la próxima vez.
async function prepare(){
 const today=core.day();
 try{const saved=await AsyncStorage.getItem(KEY),rows=saved?daily.clean(JSON.parse(saved),today):null;if(rows)daily.apply(dataset,rows)}catch{}
 if(!daily.stale(dataset,today))return;
 let open=true;
 await Promise.race([download(today).then(rows=>{if(open&&rows)daily.apply(dataset,rows)}),new Promise<void>(done=>setTimeout(done,WAIT))]);
 open=false;daily.status.failed=daily.behind(dataset,today);
}
let ready=false,pending:Promise<void>|null=null;
export default function CatalogBoot(){
 const [show,setShow]=useState(ready),dark=useColorScheme()==='dark';
 useEffect(()=>{if(show)return;let active=true;(pending??=prepare().catch(()=>{})).then(()=>{ready=true;if(active)setShow(true)});return()=>{active=false}},[show]);
 if(!show)return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:dark?'#181612':'#FAF5EC'}}><ActivityIndicator accessibilityLabel="Cargando descuentos" color="#C98A2B"/></View>;
 // Se carga después de preparar el catálogo: SaleGo.tsx lo lee al importarse.
 const SaleGo=(require('./SaleGo') as {default:React.ComponentType}).default;
 return <SaleGo/>;
}
