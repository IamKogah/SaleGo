import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Pressable,View} from './drawn';
import {Linking,Platform} from 'react-native';

import {TextInput} from './text';
import * as Location from 'expo-location';
import {Alert} from './alert';
import {Columns,useWide} from './layout';
import {Palette,Panel,Head,Hint,RText,RButton,Row,Segments,Choice,RefIcon,ui} from './ReferenceUI';
import {Benefit,core,dataset} from './types';
import type {WalletCard} from './wallet-types';
import {nearbyCore,Cluster,Place,Position,Region} from './nearby-types';
import NearbyMap from './NearbyMap';

type Props={p:Palette;today:string;rows:Benefit[];banks:string[];cards:WalletCard[];focus:Benefit|null;onOpen:(o:Benefit)=>void;onWallet:()=>void};
const directions=(x:Place)=>Platform.OS==='ios'?'https://maps.apple.com/?daddr='+encodeURIComponent(x.address):'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(x.address);
export default function NearbyScreen({p,today,rows,banks,cards,focus,onOpen,onWallet}:Props){
 const [mode,setMode]=useState('all'),[query,setQuery]=useState(''),[region,setRegion]=useState(''),[commune,setCommune]=useState(''),[radius,setRadius]=useState(''),[offerId,setOfferId]=useState(focus?.id||''),[filters,setFilters]=useState(false);
 const [position,setPosition]=useState<Position|null>(null),[locating,setLocating]=useState(false),[message,setMessage]=useState('');
 const [view,setView]=useState<Region|null>(null),[selected,setSelected]=useState<Cluster|null>(null),[limit,setLimit]=useState(12);
 const alive=useRef(true),wide=useWide();
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const available=useMemo(()=>nearbyCore.available(rows,dataset.locales,today),[rows,today]);
 const places=useMemo(()=>nearbyCore.places(available,{query,region,commune,offerId,radius:Number(radius),onlyToday:mode==='today',mine:mode==='mine',banks,cards},today,position),[available,query,region,commune,offerId,radius,mode,banks,cards,today,position]);
 const filtered=!!(query.trim()||region||commune||offerId||radius);
 const signature=[query.trim(),region,commune,offerId,radius,mode,position?.lat,position?.lon].join('|');
 const [target,setTarget]=useState<{region:Region;key:number}>(()=>({region:nearbyCore.start(places,null,filtered),key:0}));
 const previous=useRef(signature);
 useEffect(()=>{if(previous.current===signature)return;previous.current=signature;setSelected(null);setLimit(12);setTarget(v=>({region:nearbyCore.start(places,position,filtered),key:v.key+1}))},[signature]);
 const current=view||target.region,clusters=useMemo(()=>nearbyCore.clusters(places,current),[places,current]);
 const locate=async()=>{
  if(locating)return;
  setLocating(true);setMessage('');
  try{
   const permission=await Location.requestForegroundPermissionsAsync();
   if(!permission.granted){if(alive.current)setMessage('Sin permiso de ubicación. Puedes buscar por comuna o activarlo en los ajustes del teléfono.');return}
   const found=await Location.getLastKnownPositionAsync({maxAge:300000}).catch(()=>null)||await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
   if(alive.current)setPosition({lat:found.coords.latitude,lon:found.coords.longitude});
  }catch{if(alive.current)setMessage('No se pudo obtener tu ubicación. Puedes buscar por comuna.')}
  finally{if(alive.current)setLocating(false)}
 };
 const select=useCallback((c:Cluster)=>{
  const box=nearbyCore.fit(c.places,.004);
  if(c.places.length>1&&box&&current.latitudeDelta>.012&&current.latitudeDelta>box.latitudeDelta*1.15){setSelected(null);setTarget(v=>({region:box,key:v.key+1}));return}
  setSelected(c);
 },[current]);
 const clear=()=>{setQuery('');setRegion('');setCommune('');setRadius('');setOfferId('');setMode('all')};
 const pick=(v:string)=>{if(v==='mine'&&!banks.length){onWallet();return}setMode(v)};
 const options=(items:string[],all:string)=>[{id:'',label:all},...items.map(x=>({id:x,label:x}))];
 const card=(x:Place)=><View key={x.key} style={{gap:8,borderTopWidth:1,borderColor:p.line,paddingTop:12}}>
  <Row style={{alignItems:'flex-start'}}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800',fontSize:15}}>{x.name}</RText><Hint p={p}>{x.address}</Hint></View>{x.km!==null&&<RText p={p} style={{fontWeight:'700',color:p.gold}}>{nearbyCore.distanceLabel(x.km)}</RText>}</Row>
  {x.offers.map(o=><Pressable key={o.id} accessibilityRole="button" onPress={()=>onOpen(o)} style={{flexDirection:'row',alignItems:'center',gap:8,minHeight:44}}><View style={{flex:1,gap:2}}><RText p={p} style={{fontWeight:'800',color:p.gold}}>{o.discount}</RText><Hint p={p}>{o.bank} · {core.availability(o,today).label}</Hint></View><RefIcon name="right" size={17} color={p.muted}/></Pressable>)}
  <RButton p={p} title="Cómo llegar" onPress={()=>Linking.openURL(directions(x)).catch(()=>Alert.alert('No se pudo abrir el mapa'))}/>
 </View>;
 const mapped=places.filter(x=>x.lat!==null).length;
 return <>
  <Columns ratio={1.35} left={<>
  <View style={[ui.input,ui.row,{borderColor:p.line,backgroundColor:p.surface,paddingVertical:0}]}><RefIcon name="search" size={18} color={p.muted}/><TextInput accessibilityLabel="Buscar comercio, comuna o banco" value={query} onChangeText={setQuery} placeholder="Comercio, comuna o banco" placeholderTextColor={p.muted} returnKeyType="search" style={{flex:1,minHeight:44,color:p.ink,fontSize:15}}/></View>
  <Segments p={p} value={mode} options={[{id:'all',label:'Todos'},{id:'today',label:'Hoy'},{id:'mine',label:'Mis bancos'}]} onChange={pick}/>
  <Row><RButton p={p} icon="pin" primary={!position} title={locating?'Buscando…':position?'Quitar mi ubicación':'Usar mi ubicación'} onPress={()=>{if(position){setPosition(null);setRadius('')}else void locate()}} style={{flex:1}}/><RButton p={p} icon="filter" title="Filtros" active={filters||!!(region||commune||radius)} onPress={()=>setFilters(v=>!v)} style={{flex:1}}/></Row>
  {!!message&&<View accessibilityLiveRegion="polite"><Hint p={p}>{message}</Hint></View>}
  {filters&&<Panel p={p}><Choice p={p} label="Región" options={options(nearbyCore.names(available,'region'),'Todas')} value={region} onChange={v=>{setRegion(v);setCommune('')}}/><Choice p={p} label="Comuna" options={options(nearbyCore.names(available.filter(x=>!region||x.l.region===region),'commune'),'Todas')} value={commune} onChange={setCommune}/>{position&&<Choice p={p} label="Distancia" options={[{id:'',label:'Cualquiera'},{id:'1',label:'Hasta 1 km'},{id:'3',label:'Hasta 3 km'},{id:'10',label:'Hasta 10 km'}]} value={radius} onChange={setRadius}/>}</Panel>}
  {!!offerId&&<Hint p={p}>Mostrando solo {rows.find(o=>o.id===offerId)?.name.trim()||'un beneficio'}.</Hint>}
  {(filtered||mode!=='all')&&<RButton p={p} title="Limpiar filtros" onPress={clear}/>}
  <View style={{height:wide?560:390,borderRadius:20,overflow:'hidden',borderWidth:1,borderColor:p.line,backgroundColor:p.surface}}><NearbyMap clusters={clusters} target={target.region} targetKey={target.key} position={position} selected={selected?.key||''} accent={p.gold} onAccent={p.onAccent} dark={p.dark} onRegion={setView} onSelect={select}/></View>
  </>} right={<>
  {selected&&<Panel p={p} style={{borderColor:p.gold}}><Row style={{justifyContent:'space-between'}}><Head p={p}>{selected.places.length>1?selected.places.length+' locales en este punto':'Local seleccionado'}</Head><RButton p={p} title="Cerrar" onPress={()=>setSelected(null)}/></Row>{selected.places.slice(0,10).map(card)}</Panel>}
  <Panel p={p}><Head p={p}>{places.length===1?'1 local':places.length+' locales'}</Head><Hint p={p}>{places.length?mapped+' en el mapa'+(places.length>mapped?' y '+(places.length-mapped)+' solo en esta lista':'')+'. Confirma que la sucursal participa antes de pagar.'+(position?' La distancia es en línea recta.':''):'No hay locales con estos filtros. Solo mostramos sucursales con dirección comprobada.'}</Hint>
   {places.slice(0,limit).map(card)}
   {places.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
  </Panel>
  </>}/>
  <Hint p={p}>Tu ubicación se usa solo mientras ves esta pantalla. SaleGo no la guarda.</Hint>
  <Pressable accessibilityRole="link" onPress={()=>Linking.openURL('https://www.openstreetmap.org/copyright').catch(()=>{})} style={{minHeight:36,justifyContent:'center'}}><Hint p={p}>Datos de ubicación: MINSAL y © colaboradores de OpenStreetMap (ODbL)</Hint></Pressable>
 </>;
}
