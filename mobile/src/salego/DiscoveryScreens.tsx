import React,{useEffect,useState} from 'react';
import {Pressable,View} from 'react-native';
import {core,Benefit} from './types';
import {discovery,AgendaDay,AgendaItem,AgendaScope} from './discovery-types';
import {copy} from './copy-types';
import {Grid} from './layout';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,RefIconName,Segments,IconAction,pressed} from './ReferenceUI';

export function HomeDiscovery({p,day,hasBanks,mark,onOpen,onToday}:{p:Palette;day?:AgendaDay;hasBanks:boolean;mark:(bank:string)=>React.ReactNode;onOpen:(o:Benefit)=>void;onToday:()=>void}){
 const featured=day?.items[0],count=day?.items.length||0;
 const mine=day?discovery.scopeItems(day.items,'wallet').length:0;
 return <Panel p={p} style={{backgroundColor:p.active,borderColor:p.gold,gap:14}}>
  <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:2}}><Head p={p}>{featured?'Lo mejor de hoy':'Descuentos de hoy'}</Head><Hint p={p}>{copy.todayCount(count)}{count>0&&hasBanks?' · '+copy.mineCount(mine):''}</Hint></View><RefIcon name="ranking" color={p.gold} size={26}/></Row>
  {featured?<>
   <Pressable accessibilityRole="button" accessibilityLabel={featured.offer.name.trim()+', '+featured.offer.discount+', '+featured.offer.bank} onPress={()=>onOpen(featured.offer)} style={pressed({gap:10})}>
    <Row style={{gap:12}}><View style={{flex:1,gap:6}}><RText p={p} style={{fontSize:21,lineHeight:26,fontWeight:'800',letterSpacing:-.5}}>{featured.offer.name.trim()}</RText><Row style={{gap:7}}>{mark(featured.offer.bank)}<RText p={p} style={{flex:1,fontSize:13.5}}>{featured.offer.bank}{featured.wallet?' · Está en tu billetera':''}</RText></Row></View><RText p={p} style={{maxWidth:'46%',fontSize:featured.offer.discount.length>6?22:46,lineHeight:featured.offer.discount.length>6?27:50,fontWeight:'800',color:p.gold,letterSpacing:-1.5,textAlign:'right'}}>{featured.offer.discount}</RText></Row>
    <RText p={p} style={{fontSize:13,lineHeight:19}}>{copy.limits(featured.offer)}</RText>
   </Pressable>
   <Row><RButton p={p} title="Ver beneficio" primary onPress={()=>onOpen(featured.offer)} style={{flex:1}}/><RButton p={p} title={'Ver los '+count+' de hoy'} onPress={onToday} style={{flex:1}}/></Row>
  </>:<Hint p={p}>Puedes consultar otros días en la agenda o revisar el catálogo y las fuentes oficiales.</Hint>}
 </Panel>;
}
export function QuickActions({p,items}:{p:Palette;items:{icon:RefIconName;title:string;onPress:()=>void}[]}){
 return <Row style={{gap:4,alignItems:'flex-start'}}>{items.map(x=><IconAction key={x.title} p={p} {...x}/>)}</Row>;
}

const weekday=(date:string)=>['dom','lun','mar','mié','jue','vie','sáb'][new Date(date+'T12:00:00Z').getUTCDay()];
const fullDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
export function AgendaScreen({p,week,initialScope,renderItem,onWallet,onBenefits,onExplore}:{p:Palette;week:AgendaDay[];initialScope:AgendaScope;renderItem:(item:AgendaItem,date:string)=>React.ReactNode;onWallet:()=>void;onBenefits:()=>void;onExplore:()=>void}){
 const [scope,setScope]=useState<AgendaScope>(initialScope),[selected,setSelected]=useState(week[0]?.date||''),[limit,setLimit]=useState(12);
 const day=week.find(d=>d.date===selected)||week[0];
 const date=day?.date||'';
 const items=discovery.scopeItems(day?.items||[],scope);
 useEffect(()=>setLimit(12),[date,scope]);
 return <>
  <Panel p={p} style={{gap:12}}>
   <Segments p={p} value={scope} options={[{id:'all',label:'Todos'},{id:'wallet',label:'Mis bancos'},{id:'favorites',label:'Favoritos'}]} onChange={v=>setScope(v as AgendaScope)}/>
   <Row style={{gap:3,alignItems:'stretch'}}>
    {week.map((d,i)=>{const active=d.date===date,count=discovery.scopeItems(d.items,scope).length;return <Pressable key={d.date} accessibilityRole="button" accessibilityState={{selected:active}} accessibilityLabel={fullDate(d.date)+', '+count+' fichas'} onPress={()=>setSelected(d.date)} style={{flex:1,minWidth:0,minHeight:66,borderRadius:12,borderWidth:1,borderColor:active?p.gold:p.line,backgroundColor:active?p.gold:p.surface,alignItems:'center',justifyContent:'center',gap:3,paddingVertical:5}}>
     <RText p={p} style={{fontSize:10,fontWeight:'700',color:active?p.onAccent:p.muted}}>{i===0?'Hoy':weekday(d.date)}</RText>
     <RText p={p} style={{fontSize:16,fontWeight:'800',color:active?p.onAccent:p.ink}}>{Number(d.date.slice(8))}</RText>
     <RText p={p} style={{fontSize:10,color:active?p.onAccent:p.gold}}>{count}</RText>
    </Pressable>})}
   </Row>
   <Hint p={p}>Días bancarios respaldados por las fichas y fechas de revisión del catálogo local. Excluye días u horarios sin confirmar.</Hint>
  </Panel>
  <Row style={{justifyContent:'space-between',alignItems:'flex-start'}}><View style={{flex:1}}><Head p={p}>{date?fullDate(date):'Calendario'}</Head><Hint p={p}>{date===week[0]?.date?'Calendario de hoy':'Proyección con la evidencia disponible actualmente'}</Hint></View><RText p={p} style={{color:p.gold,fontWeight:'800'}}>{items.length} fichas</RText></Row>
  <Grid>{items.slice(0,limit).map(item=>renderItem(item,date))}</Grid>
  {items.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
  {!items.length&&<Panel p={p} style={{gap:10}}><Head p={p}>Sin fichas confirmadas para este día</Head><Hint p={p}>Prueba otra fecha o consulta el catálogo. No se asume que no existan descuentos fuera de las fichas revisadas.</Hint>{scope!=='all'&&<RButton p={p} title="Ver todos los bancos" primary onPress={()=>setScope('all')}/>}<RButton p={p} title={scope==='wallet'?'Editar billetera':'Explorar catálogo'} onPress={scope==='wallet'?onWallet:onExplore}/></Panel>}
  <Panel p={p}><Head p={p}>Tarjetas vecinales y telefonía</Head><Hint p={p}>Sus campañas y convenios tienen requisitos propios y no se contabilizan como días bancarios confirmados.</Hint><RButton p={p} title="Ver mis beneficios" icon="benefits" onPress={onBenefits}/></Panel>
 </>;
}
