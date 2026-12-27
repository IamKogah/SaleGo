import React,{useEffect,useState} from 'react';
import {Pressable,View} from './drawn';

import {core,Benefit} from './types';
import {discovery,AgendaDay,AgendaItem,AgendaScope} from './discovery-types';
import {copy} from './copy-types';
import {Grid,useWide} from './layout';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,RefIconName,Segments,IconAction,Empty,ListRow,pressed} from './ReferenceUI';

export function HomeDiscovery({p,day,total,hasBanks,mark,onOpen,onToday}:{p:Palette;day?:AgendaDay;total:number;hasBanks:boolean;mark:(bank:string)=>React.ReactNode;onOpen:(o:Benefit)=>void;onToday:()=>void}){
 const featured=day?discovery.highlight(day.items):null,count=day?.items.length||0;
 const mine=day?discovery.scopeItems(day.items,'wallet').length:0,notice=copy.catalogNotice(total);
 return <Panel p={p} style={{backgroundColor:p.active,borderColor:p.gold,gap:14,...(useWide()?{flexGrow:1,justifyContent:'space-between' as const}:{})}}>
  <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:2}}><Head p={p}>{featured?'Lo mejor de hoy':notice?.title||'Descuentos de hoy'}</Head><Hint p={p}>{!featured&&notice?'Vuelve en unos días':copy.todayCount(count)}{count>0&&hasBanks?' · '+copy.mineCount(mine):''}</Hint></View><RefIcon name="ranking" color={p.gold} size={26}/></Row>
  {featured?<>
   <Pressable accessibilityRole="button" accessibilityLabel={featured.offer.name.trim()+', '+featured.offer.discount+', '+featured.offer.bank} onPress={()=>onOpen(featured.offer)} style={pressed({gap:10})}>
    <Row style={{gap:12}}><View style={{flex:1,gap:6}}><RText p={p} style={{fontSize:21,lineHeight:26,fontWeight:'800',letterSpacing:-.5}}>{featured.offer.name.trim()}</RText><Row style={{gap:7}}>{mark(featured.offer.bank)}<RText p={p} style={{flex:1,fontSize:13.5}}>{featured.offer.bank}{featured.wallet?' · Está en tu billetera':''}</RText></Row></View><RText p={p} style={{maxWidth:'46%',fontSize:featured.offer.discount.length>6?22:46,lineHeight:featured.offer.discount.length>6?27:50,fontWeight:'800',color:p.gold,letterSpacing:-1.5,textAlign:'right'}}>{featured.offer.discount}</RText></Row>
    <RText p={p} style={{fontSize:13,lineHeight:19}}>{copy.limits(featured.offer)}</RText>
   </Pressable>
   <Row><RButton p={p} title="Ver beneficio" primary onPress={()=>onOpen(featured.offer)} style={{flex:1}}/><RButton p={p} title={'Ver los '+count+' de hoy'} onPress={onToday} style={{flex:1}}/></Row>
  </>:<Hint p={p}>{notice?.text||'Puedes consultar otros días en la agenda o revisar el catálogo y las fuentes oficiales.'}</Hint>}
  {!!featured&&!!notice&&<Hint p={p}>{notice.text}</Hint>}
 </Panel>;
}
export function QuickActions({p,items}:{p:Palette;items:{icon:RefIconName;title:string;onPress:()=>void}[]}){
 const wide=useWide();
 return <Row style={{gap:4,alignItems:'flex-start'}}>{items.map(x=><IconAction key={x.title} p={p} tone={wide?p.surface:undefined} {...x}/>)}</Row>;
}

const weekday=(date:string)=>['dom','lun','mar','mié','jue','vie','sáb'][new Date(date+'T12:00:00Z').getUTCDay()];
const fullDate=(date:string)=>{const v=new Date(date+'T12:00:00Z').toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).replace(',','');return v[0].toUpperCase()+v.slice(1)};
export function AgendaScreen({p,week,initialScope,renderItem,onWallet,onBenefits,onExplore}:{p:Palette;week:AgendaDay[];initialScope:AgendaScope;renderItem:(item:AgendaItem,date:string)=>React.ReactNode;onWallet:()=>void;onBenefits:()=>void;onExplore:()=>void}){
 const [scope,setScope]=useState<AgendaScope>(initialScope),[selected,setSelected]=useState(week[0]?.date||''),[limit,setLimit]=useState(12);
 const day=week.find(d=>d.date===selected)||week[0];
 const date=day?.date||'';
 const items=discovery.scopeItems(day?.items||[],scope);
 useEffect(()=>setLimit(12),[date,scope]);
 return <>
  <View style={{gap:12}}>
   <Segments p={p} value={scope} options={[{id:'all',label:'Todos'},{id:'wallet',label:'Mis bancos'},{id:'favorites',label:'Favoritos'}]} onChange={v=>setScope(v as AgendaScope)}/>
   <Row style={{gap:3,alignItems:'stretch'}}>
    {week.map((d,i)=>{const active=d.date===date,count=discovery.scopeItems(d.items,scope).length;return <Pressable key={d.date} accessibilityRole="button" accessibilityState={{selected:active}} accessibilityLabel={fullDate(d.date)+', '+copy.plural(count,'descuento','descuentos')} onPress={()=>setSelected(d.date)} style={{flex:1,minWidth:0,minHeight:66,borderRadius:12,borderWidth:1,borderColor:active?p.gold:p.line,backgroundColor:active?p.gold:p.surface,alignItems:'center',justifyContent:'center',gap:3,paddingVertical:5}}>
     <RText p={p} style={{fontSize:10,fontWeight:'700',color:active?p.onAccent:p.muted}}>{i===0?'Hoy':weekday(d.date)}</RText>
     <RText p={p} style={{fontSize:16,fontWeight:'800',color:active?p.onAccent:p.ink}}>{Number(d.date.slice(8))}</RText>
     <RText p={p} style={{fontSize:10,color:active?p.onAccent:p.gold}}>{count}</RText>
    </Pressable>})}
   </Row>
  </View>
  <Row style={{justifyContent:'space-between',alignItems:'flex-start'}}><View style={{flex:1}}><Head p={p}>{date?fullDate(date):'Calendario'}</Head></View><Hint p={p}>{copy.plural(items.length,'descuento','descuentos')}</Hint></Row>
  <Grid>{items.slice(0,limit).map(item=>renderItem(item,date))}</Grid>
  {items.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+12)}/>}
  {!items.length&&(scope==='wallet'?<Empty p={p} icon="card" title="Nada de tus bancos este día" text="Prueba otro día o agrega más bancos a tu billetera." action="Ir a mi billetera" onPress={onWallet}/>:scope==='favorites'?<Empty p={p} icon="heart" title="Sin favoritos para este día" text="Prueba otro día o mira los descuentos de todos los bancos." action="Ver todos" onPress={()=>setScope('all')}/>:<Empty p={p} icon="calendar" title="Sin descuentos confirmados" text="No encontramos descuentos revisados para este día. Prueba con otro." action="Ir a Inicio" onPress={onExplore}/>)}
  <Panel p={p} style={{paddingVertical:3}}><ListRow p={p} first icon="benefits" title="Vecinales y telefonía" detail="Con requisitos" onPress={onBenefits}/></Panel>
  <Hint p={p}>Solo mostramos días que el banco publicó. Los próximos días pueden cambiar.</Hint>
 </>;
}
