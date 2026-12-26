import React,{useEffect,useState} from 'react';
import {Pressable,View} from 'react-native';
import {core,Benefit} from './types';
import {discovery,AgendaDay,AgendaItem,AgendaScope} from './discovery-types';
import {copy} from './copy-types';
import {Grid} from './layout';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,RefIconName,Segments} from './ReferenceUI';

function Shortcut({p,icon,title,subtitle,onPress}:{p:Palette;icon:RefIconName;title:string;subtitle:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={{flex:1,minWidth:0,minHeight:94,borderRadius:17,borderWidth:1,borderColor:p.line,backgroundColor:p.surface,padding:12,gap:5}}>
  <RefIcon name={icon} color={p.gold} size={21}/>
  <RText p={p} style={{fontSize:14,fontWeight:'800'}}>{title}</RText>
  <Hint p={p}>{subtitle}</Hint>
 </Pressable>;
}
export function HomeDiscovery({p,day,personalCount,hasWallet,hasBanks,saving,onOpen,onToday,onAgenda,onBenefits,onSavings,onPurchase,onNearby,onStatement}:{onNearby:()=>void;onStatement:()=>void;p:Palette;day?:AgendaDay;personalCount:number;hasWallet:boolean;hasBanks:boolean;saving:number;onOpen:(o:Benefit)=>void;onToday:()=>void;onAgenda:()=>void;onBenefits:()=>void;onSavings:()=>void;onPurchase:()=>void}){
 const featured=day?.items[0],count=day?.items.length||0;
 const mine=day?discovery.scopeItems(day.items,'wallet').length:0;
 return <>
  <Panel p={p} style={{backgroundColor:p.active,borderColor:p.gold,gap:12}}>
   <Row style={{justifyContent:'space-between',alignItems:'center'}}><View style={{flex:1}}><Head p={p}>Mejores descuentos del día</Head><Hint p={p}>{copy.todayCount(count)}{count>0&&hasBanks?' · '+copy.mineCount(mine):''}</Hint></View><RefIcon name="ranking" color={p.gold} size={27}/></Row>
   {featured?<><View style={{backgroundColor:p.surface,borderRadius:15,padding:13,gap:9,borderWidth:1,borderColor:p.line}}>
    <Hint p={p}>{featured.offer.bank}{featured.wallet?' · Banco en tu billetera':''}{featured.interest?' · Tu interés':''}</Hint>
    <RText p={p} style={{fontSize:19,fontWeight:'800'}}>{featured.offer.name.trim()}</RText>
    <RText p={p} style={{fontSize:29,fontWeight:'800',color:p.gold,letterSpacing:-.7}}>{featured.offer.discount}</RText>
    <RText p={p} style={{fontSize:13,fontWeight:'700',lineHeight:19}}>{copy.limits(featured.offer)}</RText>
    <Hint p={p}>{featured.offer.card}</Hint>
    <RButton p={p} title="Ver beneficio" primary onPress={()=>onOpen(featured.offer)}/>
   </View><RButton p={p} title="Ver todos los descuentos de hoy" onPress={onToday}/></>:<Hint p={p}>Puedes consultar otros días en la agenda o revisar el catálogo y las fuentes oficiales.</Hint>}
   {!!featured&&<Hint p={p}>Elegido según tus bancos e intereses. Confirma las condiciones antes de pagar.</Hint>}
  </Panel>
  <Row style={{alignItems:'stretch',gap:8}}>
   <Shortcut p={p} icon="calendar" title="Agenda" subtitle="Próximos 7 días" onPress={onAgenda}/>
   <Shortcut p={p} icon="benefits" title="Mis beneficios" subtitle={hasWallet?copy.plural(personalCount,'beneficio','beneficios')+' de tu billetera':'Configura tus programas'} onPress={onBenefits}/>
  </Row>
  <Row style={{alignItems:'stretch',gap:8}}>
   <Shortcut p={p} icon="wallet" title="Mi ahorro" subtitle={core.money(saving)+' registrado este mes'} onPress={onSavings}/>
   <Shortcut p={p} icon="cart" title="Registrar compra" subtitle="Anota lo que pagaste" onPress={onPurchase}/>
  </Row>
  <Row style={{alignItems:'stretch',gap:8}}>
   <Shortcut p={p} icon="pin" title="Cerca de ti" subtitle="Locales con beneficio en el mapa" onPress={onNearby}/>
   <Shortcut p={p} icon="upload" title="Subir cartola" subtitle="Anota ingresos y gastos" onPress={onStatement}/>
  </Row>
 </>;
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
