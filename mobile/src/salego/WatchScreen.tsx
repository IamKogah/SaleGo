import React,{useMemo,useState} from 'react';
import {View} from 'react-native';
import {core,Benefit} from './types';
import {screenCore} from './screens-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,Input,Segments,NavigationRow} from './ReferenceUI';
import {WatchState,WatchPrefs,WatchBuckets,MerchantGroup,watchCore} from './watch-types';
import {WatchEvent} from './daily-types';

export type WatchMode='following'|'explore'|'settings'|'alert';
type Props={p:Palette;today:string;state:WatchState;rows:Benefit[];buckets:WatchBuckets;initialMode:WatchMode;event:WatchEvent|null;interests:string[];bankCount:number;onToggle:(key:string)=>void;onPref:(key:keyof WatchPrefs,value:boolean)=>void;onInterest:(rubric:string)=>void;onWallet:()=>void;onNotices:()=>void;renderCoupon:(offer:Benefit)=>React.ReactNode};
const options=[{id:'following',label:'Siguiendo'},{id:'explore',label:'Explorar'},{id:'settings',label:'Avisos'}];
export default function WatchScreen({p,today,state,rows,buckets,initialMode,event,interests,bankCount,onToggle,onPref,onInterest,onWallet,onNotices,renderCoupon}:Props){
 const [mode,setMode]=useState<WatchMode>(initialMode),[query,setQuery]=useState(''),[opened,setOpened]=useState(''),[limit,setLimit]=useState(12);
 const groups=useMemo(()=>watchCore.directory(rows,state,today),[rows,state,today]);
 const active=groups.find(x=>x.key===opened);
 const following=groups.filter(g=>g.followed),tokens=core.norm(query).split(/\s+/).filter(Boolean);
 const shown=groups.filter(g=>(mode==='following'?g.followed:g.rows.length>0)&&tokens.every(t=>core.norm(g.label).includes(t)));
 const change=(next:WatchMode)=>{setMode(next);setOpened('');setQuery('');setLimit(12)};
 const pref=(key:keyof WatchPrefs,title:string,description:string)=><View key={key} style={{gap:6,borderTopWidth:1,borderColor:p.line,paddingTop:9}}>
  <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{title}</RText><Hint p={p}>{description}</Hint></View><RButton p={p} title={state.prefs[key]?'Activado':'Desactivado'} active={state.prefs[key]} onPress={()=>onPref(key,!state.prefs[key])}/></Row>
 </View>;
 const card=(g:MerchantGroup)=><Panel p={p} key={g.key} style={{gap:7}}>
  <Row><View style={{width:42,height:42,borderRadius:12,backgroundColor:p.active,alignItems:'center',justifyContent:'center'}}><RefIcon name="store" color={p.gold} size={22}/></View>
   <View style={{flex:1,gap:3}}><RText p={p} style={{fontSize:15,fontWeight:'800'}}>{g.label}</RText><Hint p={p}>{g.rows.length?g.rows.length+' '+(g.rows.length===1?'ficha revisada':'fichas revisadas'):'Sin fichas con revisión reciente'}</Hint></View>
   <RButton p={p} title={g.followed?'Siguiendo':'Seguir'} active={g.followed} icon={g.followed?'check':'bell'} onPress={()=>onToggle(g.key)}/>
  </Row>
  {opened!==g.key&&!!g.rows.length&&<NavigationRow p={p} icon="benefits" title="Ver beneficios" subtitle={[...new Set(g.rows.map(o=>o.bank))].join(' · ')} onPress={()=>{setOpened(g.key);setLimit(12)}}/>}
 </Panel>;
 if(mode==='alert'&&event){
  const items=buckets[event];
  return <><Panel p={p}><Head p={p}>{watchCore.eventTitle[event]}</Head><Hint p={p}>{items.length} descuentos según tus preferencias actuales. {event==='new'?'Descuentos detectados al cargar el catálogo local, no fecha de lanzamiento.':event==='ending'?'Vigencia publicada hasta hoy o los próximos tres días.':'Calendario publicado para hoy.'}</Hint></Panel>
   {items.slice(0,limit).map(x=><View key={x.offer.id} style={{gap:5}}><Hint p={p}>{x.reasons.join(' · ')}</Hint>{renderCoupon(x.offer)}</View>)}
   {items.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
   {!items.length&&<Panel p={p}><Head p={p}>No quedan coincidencias</Head><Hint p={p}>La fecha o tus preferencias pudieron cambiar.</Hint></Panel>}
  </>;
 }
 return <>
  <Segments p={p} options={options} value={mode} onChange={v=>change(v as WatchMode)}/>
  {mode==='settings'?<>
   <Panel p={p}><Head p={p}>Avisos personalizados</Head><Hint p={p}>Se calculan dentro de SaleGo al abrir la app y consultar el catálogo de este dispositivo. No son notificaciones push.</Hint>
    {pref('paused','Pausar todos los avisos','Conserva tus comercios, favoritos, planes y preferencias.')}
    {pref('followed','Comercios seguidos','Avisos para fichas bancarias de tus comercios.')}
    {pref('interests','Rubros de interés','Usa los mismos intereses de Para ti.')}
    {pref('mine','Solo mi billetera','Limita los avisos personalizados a coincidencias bancarias; no confirma elegibilidad.')}
    {state.prefs.mine&&!bankCount&&<RButton p={p} title="Configurar mi billetera" onPress={onWallet}/>}
   </Panel>
   {state.prefs.interests&&<Panel p={p}><Head p={p}>Mis intereses</Head><Hint p={p}>Selecciona los rubros que te gustaría seguir.</Hint><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{screenCore.CATEGORIES.map(r=><RButton p={p} key={r} title={r} active={interests.includes(r)} onPress={()=>onInterest(r)}/>)}</View></Panel>}
   <Panel p={p}><Head p={p}>Cuándo avisarme</Head>
    {pref('today','Calendario de hoy','Solo días publicados; las fichas con horario limitado se consultan por separado.')}
    {pref('ending','Próximos a vencer','Fecha final informada hoy o en los próximos tres días.')}
    {pref('new','Fichas nuevas del catálogo','IDs detectados al cargar otra versión local; no son novedades en tiempo real.')}
   </Panel>
   <Panel p={p}><Head p={p}>Otros avisos</Head>{pref('favorites','Favoritos y membresías','Calendario y vencimientos de tus beneficios guardados.')}{pref('plans','Planes de compra','Recordatorios de hoy y mañana.')}</Panel>
   <RButton p={p} title="Ver mis avisos" icon="bell" primary onPress={onNotices}/>
  </>:<>
   {active?<><RButton p={p} title="‹ Comercios" onPress={()=>{setOpened('');setLimit(12)}}/>{card(active)}<Hint p={p}>Variantes de la ficha bancaria por nombre publicado. Revisa la fuente oficial antes de usar un beneficio.</Hint>{active.rows.slice(0,limit).map(renderCoupon)}{active.rows.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}</>:<>
    <Panel p={p}><Head p={p}>{mode==='following'?following.length+' / '+watchCore.MAX_FOLLOWS+' comercios seguidos':'Encuentra tus comercios'}</Head><Hint p={p}>{mode==='following'?'El comercio permanece en tu lista aunque no tenga descuentos recientes.':'Agrupados por nombre publicado; conserva cada ficha y sus requisitos.'}</Hint><Input p={p} label="Buscar comercio" value={query} onChange={v=>{setQuery(v);setLimit(12)}} placeholder="Ej. Copec o Cruz Verde" maxLength={100}/></Panel>
    {mode==='following'&&!following.length&&<Panel p={p}><Head p={p}>Aún no sigues comercios</Head><Hint p={p}>Sigue tus tiendas habituales para consultar sus descuentos y recibir avisos dentro de SaleGo.</Hint><RButton p={p} title="Explorar comercios" primary onPress={()=>change('explore')}/></Panel>}
    {shown.slice(0,limit).map(card)}
    {shown.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
    {!shown.length&&(mode==='explore'||following.length>0)&&<Panel p={p}><Head p={p}>Sin coincidencias</Head><Hint p={p}>Prueba otro nombre o borra la búsqueda.</Hint><RButton p={p} title="Limpiar búsqueda" onPress={()=>setQuery('')}/></Panel>}
    {mode==='following'&&following.length>0&&<RButton p={p} title="Seguir más comercios" icon="store" onPress={()=>change('explore')}/>}
   </>}
   <Hint p={p}>Seguimiento guardado solo en este dispositivo; no confirma disponibilidad, cupos ni elegibilidad.</Hint>
  </>}
 </>;
}
