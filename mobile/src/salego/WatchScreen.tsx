import React,{useMemo,useState} from 'react';
import {View} from './drawn';
import {Platform,Switch} from 'react-native';

import {core,Benefit} from './types';
import {screenCore} from './screens-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,Back,Segments,NavigationRow,Empty,SearchField} from './ReferenceUI';
import {Columns,Grid} from './layout';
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
  <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{title}</RText><Hint p={p}>{description}</Hint></View><Switch {...(Platform.OS==='web'?{activeThumbColor:'#FFFFFF'}:null)} accessibilityLabel={title} value={state.prefs[key]} onValueChange={v=>onPref(key,v)} trackColor={{false:p.line,true:p.gold}} thumbColor="#FFFFFF"/></Row>
 </View>;
 const card=(g:MerchantGroup)=><Panel p={p} key={g.key} style={{gap:7}}>
  <Row><View style={{width:42,height:42,borderRadius:12,backgroundColor:p.active,alignItems:'center',justifyContent:'center'}}><RefIcon name="store" color={p.gold} size={22}/></View>
   <View style={{flex:1,gap:3}}><RText p={p} style={{fontSize:15,fontWeight:'800'}}>{g.label}</RText><Hint p={p}>{g.rows.length?g.rows.length+' '+(g.rows.length===1?'descuento':'descuentos'):'Sin descuentos revisados esta semana'}</Hint></View>
   <RButton p={p} title={g.followed?'Siguiendo':'Seguir'} active={g.followed} icon={g.followed?'check':'bell'} onPress={()=>onToggle(g.key)}/>
  </Row>
  {opened!==g.key&&!!g.rows.length&&<NavigationRow p={p} icon="benefits" title="Ver descuentos" subtitle={[...new Set(g.rows.map(o=>o.bank))].join(' · ')} onPress={()=>{setOpened(g.key);setLimit(12)}}/>}
 </Panel>;
 if(mode==='alert'&&event){
  const items=buckets[event];
  return <><Panel p={p}><Head p={p}>{watchCore.eventTitle[event]}</Head><Hint p={p}>{items.length} según tus preferencias. {event==='new'?'Nuevos en SaleGo, no necesariamente en el banco.':event==='ending'?'Terminan hoy o en los próximos tres días.':'Puedes usarlos hoy.'}</Hint></Panel>
   {items.slice(0,limit).map(x=><View key={x.offer.id} style={{gap:5}}><Hint p={p}>{x.reasons.join(' · ')}</Hint>{renderCoupon(x.offer)}</View>)}
   {items.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
   {!items.length&&<Panel p={p}><Head p={p}>No quedan coincidencias</Head><Hint p={p}>La fecha o tus preferencias pudieron cambiar.</Hint></Panel>}
  </>;
 }
 return <>
  <Segments p={p} options={options} value={mode} onChange={v=>change(v as WatchMode)}/>
  {mode==='settings'?<Columns left={<>
   <Panel p={p}><Head p={p}>Avisos personalizados</Head><Hint p={p}>Aparecen en la campana al abrir la app. No son notificaciones del teléfono.</Hint>
    {pref('paused','Pausar todos los avisos','Conserva tus comercios, favoritos, planes y preferencias.')}
    {pref('followed','Comercios seguidos','Cuando un comercio que sigues tiene descuento.')}
    {pref('interests','Rubros de interés','Usa los mismos intereses de Para ti.')}
    {pref('mine','Solo mi billetera','Solo de los bancos que tienes guardados.')}
    {state.prefs.mine&&!bankCount&&<RButton p={p} title="Configurar mi billetera" onPress={onWallet}/>}
   </Panel>
   {state.prefs.interests&&<Panel p={p}><Head p={p}>Mis intereses</Head><Hint p={p}>Selecciona los rubros que te gustaría seguir.</Hint><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{screenCore.CATEGORIES.map(r=><RButton p={p} key={r} title={r} active={interests.includes(r)} onPress={()=>onInterest(r)}/>)}</View></Panel>}
   </>} right={<>
   <Panel p={p}><Head p={p}>Cuándo avisarme</Head>
    {pref('today','Descuentos de hoy','Los que puedes usar hoy.')}
    {pref('ending','Por terminar','Terminan hoy o en los próximos tres días.')}
    {pref('new','Descuentos nuevos','Nuevos en SaleGo, no necesariamente en el banco.')}
   </Panel>
   <Panel p={p}><Head p={p}>Otros avisos</Head>{pref('favorites','Favoritos y membresías','Días y término de lo que guardaste.')}{pref('plans','Planes de compra','Recordatorios de hoy y mañana.')}</Panel>
   <RButton p={p} title="Ver mis avisos" icon="bell" primary onPress={onNotices}/>
  </>}/>:<>
   {active?<><Back p={p} to="Comercios" onPress={()=>{setOpened('');setLimit(12)}}/>{card(active)}<Grid>{active.rows.slice(0,limit).map(renderCoupon)}</Grid>{active.rows.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}</>:<>
    {(mode==='explore'||following.length>5)&&<SearchField p={p} label="Buscar comercio" value={query} onChange={v=>{setQuery(v);setLimit(12)}} placeholder="Ej. Copec o Cruz Verde"/>}
    {mode==='following'&&following.length>0&&<Hint p={p}>{following.length} de {watchCore.MAX_FOLLOWS} comercios</Hint>}
    {mode==='following'&&!following.length&&<Empty p={p} icon="store" title="Aún no sigues comercios" text="Sigue tus tiendas de siempre y te avisamos en la app cuando tengan descuento." action="Explorar comercios" onPress={()=>change('explore')}/>}
    <Grid>{shown.slice(0,limit).map(card)}</Grid>
    {shown.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
    {!shown.length&&(mode==='explore'||following.length>0)&&<Empty p={p} icon="search" title="No encontramos ese comercio" text="Prueba con otro nombre." action="Borrar búsqueda" onPress={()=>setQuery('')}/>}
    {mode==='following'&&following.length>0&&<RButton p={p} title="Seguir más comercios" icon="store" onPress={()=>change('explore')}/>}
   </>}
   <Hint p={p}>Los comercios que sigues se guardan solo en este dispositivo.</Hint>
  </>}
 </>;
}
