import React,{useMemo,useState} from 'react';
import {Pressable,View} from 'react-native';
import {core,Benefit} from './types';
import {Entry,Plan,screenCore} from './screens-types';
import {ShoppingItem} from './daily-types';
import {assistantCore,AssistantReason,Habit,PersonalDay,ScheduledPurchase,StatsMode} from './assistant-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,Choice,Segments,NavigationRow} from './ReferenceUI';
import {GogoLink,GogoPanel} from './Gogo';
import type {GogoAchievement,GogoMessage,GogoState,GogoSmartTip,GogoMissionId} from './gogo-types';

const short=(date:string)=>date.slice(8)+'/'+date.slice(5,7);
const reasons:Record<AssistantReason,string>={wallet:'Tu billetera',list:'Tu lista',favorite:'Tu favorito',interest:'Tu interés',habit:'Rubro habitual'};
const weekdays=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const months=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const weekDay=(day:string)=>weekdays[new Date(day+'T12:00:00Z').getUTCDay()];
const why=(ids:AssistantReason[])=>ids.map(x=>reasons[x]).join(' · ');
type Open=(o:Benefit,date?:string)=>void;

export function AssistantLink({p,pending,onPress}:{p:Palette;pending:number;onPress:()=>void}){
 return <GogoLink p={p} pending={pending} onPress={onPress}/>;
}

type Props={p:Palette;gogo:GogoState;gogoProgress:GogoAchievement[];gogoTip:GogoMessage;smartTips:GogoSmartTip[];onSmartTip:(tip:GogoSmartTip)=>void;onMission:(id:GogoMissionId)=>void;onGogo:(state:GogoState)=>void;onSavings:()=>void;today:string;items:ShoppingItem[];schedule:ScheduledPurchase[];calendar:PersonalDay[];habits:Habit[];entries:Entry[];plans:Plan[];onSchedule:(id:string,date:string)=>void;onUnschedule:(id:string)=>void;onToggle:(id:string)=>void;onList:()=>void;onPlans:()=>void;onOpen:Open;onPurchase:()=>void;onBenefits:()=>void};
export default function AssistantScreen({p,gogo,gogoProgress,gogoTip,smartTips,onSmartTip,onMission,onGogo,onSavings,today,items,schedule,calendar,habits,entries,plans,onSchedule,onUnschedule,onToggle,onList,onPlans,onOpen,onPurchase,onBenefits}:Props){
 const [view,setView]=useState('planner'),[picked,setPicked]=useState(today),[itemId,setItemId]=useState(''),[category,setCategory]=useState(''),[limit,setLimit]=useState(6),[recLimit,setRecLimit]=useState(6);
 const day=calendar.find(d=>d.date===picked)||calendar[0],date=day?.date||today;
 const pending=items.filter(x=>!x.done);
 const byId=new Map(schedule.map(x=>[x.itemId,x.date]));
 const planned=items.filter(x=>byId.get(x.id)===date);
 const overdue=pending.filter(x=>{const assigned=byId.get(x.id);return !!assigned&&assigned<today});
 const selectedPlans=plans.filter(x=>x.date===date);
 const matching=(day?.items||[]).filter(x=>!category||screenCore.bucket(x.offer.category)===category);
 const repeated=useMemo(()=>assistantCore.recurring(calendar),[calendar]);
 const openCategory=(cat:string)=>{
  const first=calendar.find(d=>d.items.some(x=>screenCore.bucket(x.offer.category)===cat));
  setPicked(first?.date||today);setCategory(cat);setLimit(6);setView('planner');
 };
 return <>
  <GogoPanel p={p} state={gogo} progress={gogoProgress} tip={gogoTip} smartTips={smartTips} onSmartTip={onSmartTip} today={today} onMission={onMission} onChange={onGogo} onList={onList} onBenefits={()=>{setPicked(today);setCategory('');setLimit(6);setView('planner')}} onSavings={onSavings}/>
  <Segments p={p} value={view} options={[{id:'planner',label:'Plan semanal'},{id:'opportunities',label:'Oportunidades'},{id:'stats',label:'Estadísticas'}]} onChange={v=>{setView(v);setLimit(6)}}/>
  {view==='planner'&&<>
   <Panel p={p}>
    <Head p={p}>Organiza tus próximos 7 días</Head>
    <Row style={{alignItems:'stretch',gap:3}}>{calendar.map(d=>{
     const active=d.date===date,n=items.filter(x=>!x.done&&byId.get(x.id)===d.date).length;
     return <Pressable key={d.date} accessibilityRole="button" accessibilityState={{selected:active}} accessibilityLabel={short(d.date)+', '+n+' artículos pendientes, '+d.items.length+' fichas'} onPress={()=>{setPicked(d.date);setLimit(6)}} style={{flex:1,minWidth:0,minHeight:67,borderRadius:11,borderWidth:1,borderColor:active?p.gold:p.line,backgroundColor:active?p.gold:p.surface,alignItems:'center',justifyContent:'center',gap:3}}>
      <RText p={p} style={{fontSize:10,color:active?p.onAccent:p.muted,fontWeight:'700'}}>{d.date===today?'Hoy':weekDay(d.date)}</RText><RText p={p} style={{fontSize:17,color:active?p.onAccent:p.ink,fontWeight:'800'}}>{Number(d.date.slice(8))}</RText><RText p={p} style={{fontSize:11,color:active?p.onAccent:p.gold}}>{n}</RText>
     </Pressable>;
    })}</Row>
    <Hint p={p}>El número inferior muestra artículos pendientes programados.</Hint>
    <Head p={p}>{date===today?'Hoy':weekDay(date)} · {short(date)}</Head>
    {planned.length?planned.map(x=><View key={x.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:8,gap:7}}>
     <Row><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700',textDecorationLine:x.done?'line-through':'none',color:x.done?p.muted:p.ink}}>{x.name}</RText><Hint p={p}>{x.category}{x.quantity?' · '+x.quantity:''}</Hint></View><RButton p={p} title={x.done?'Desmarcar':'Completar'} active={x.done} onPress={()=>onToggle(x.id)} /></Row>
     <RButton p={p} title="Quitar fecha" onPress={()=>onUnschedule(x.id)}/>
    </View>):<Hint p={p}>No tienes artículos programados para este día.</Hint>}
    {pending.length>0&&<><Choice p={p} label="Programar o cambiar fecha" options={[{id:'',label:'Elige un artículo'},...pending.map(x=>({id:x.id,label:x.name+(byId.has(x.id)?' · '+short(byId.get(x.id)!):' · sin fecha')}))]} value={pending.some(x=>x.id===itemId)?itemId:''} onChange={setItemId}/>{pending.some(x=>x.id===itemId)&&<RButton p={p} title={'Programar para '+short(date)} primary onPress={()=>{onSchedule(itemId,date);setItemId('')}}/>}</>}
    <RButton p={p} title="Editar lista de compras" icon="cart" onPress={onList}/>
    {overdue.length>0&&<View style={{gap:8,borderTopWidth:1,borderColor:p.line,paddingTop:8}}><Head p={p}>Pendientes atrasados</Head><Hint p={p}>Selecciona otra fecha para reprogramar o quita solo la fecha.</Hint>{overdue.map(x=><Row key={x.id}><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>{x.name}</RText><Hint p={p}>{short(byId.get(x.id)!)}</Hint></View><RButton p={p} title="Quitar fecha" onPress={()=>onUnschedule(x.id)}/></Row>)}</View>}
    <Hint p={p}>Programar o completar artículos no registra pagos ni ahorros.</Hint>
   </Panel>
   <Panel p={p}><Head p={p}>Mis planes guardados · {short(date)}</Head>
    {selectedPlans.length?selectedPlans.map(x=><View key={x.id} style={{gap:4}}><RText p={p} style={{fontWeight:'700'}}>{x.name}</RText><Hint p={p}>{x.offerIds.length} fichas seleccionadas; consulta sus condiciones.</Hint></View>):<Hint p={p}>Sin planes de beneficios para esta fecha.</Hint>}
    <RButton p={p} title="Ver mis planes" onPress={onPlans}/><Hint p={p}>Al abrir una ficha del calendario, puedes guardarla en un plan para la fecha consultada.</Hint>
   </Panel>
   <Panel p={p}><Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>Mi calendario de beneficios</Head><RText p={p} style={{color:p.gold,fontWeight:'700'}}>{matching.length} fichas</RText></Row>
    {!!category&&<Row style={{justifyContent:'space-between'}}><Hint p={p}>{category}</Hint><RButton p={p} title="Ver todos" onPress={()=>{setCategory('');setLimit(6)}}/></Row>}
    <Hint p={p}>{date===today?'Calendario revisado para hoy.':'Fecha futura proyectada con la evidencia vigente local.'} Coincidencias con tu billetera, favoritos, intereses, lista y rubros habituales.</Hint>
    {matching.slice(0,limit).map(r=><NavigationRow key={r.offer.id} p={p} icon="benefits" title={r.offer.name.trim()+' · '+r.offer.discount} subtitle={r.offer.bank+' · '+why(r.reasons)} onPress={()=>onOpen(r.offer,date)}/>)}
    {matching.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+6)}/>}
    {!matching.length&&<Hint p={p}>Sin coincidencias respaldadas para esta fecha. Prueba otro día o rubro.</Hint>}
   </Panel>
   <RButton p={p} title="Mis beneficios vecinales y de telefonía" icon="benefits" onPress={onBenefits}/>
  </>}
  {view==='opportunities'&&<>
   <Panel p={p}><Head p={p}>Oportunidades según tus hábitos</Head><Hint p={p}>Rubros con compras manuales en al menos dos días distintos durante los últimos 28 días. Busca alternativas solo para compras que ya necesitas.</Hint>
    {habits.length?habits.map(h=>{
     const matchingIds=new Set(calendar.flatMap(d=>d.items.filter(x=>screenCore.bucket(x.offer.category)===h.category).map(x=>x.offer.id)));
     return <View key={h.category} style={{gap:7,borderTopWidth:1,borderColor:p.line,paddingTop:10}}>
      <Row style={{justifyContent:'space-between'}}><Head p={p}>{h.category}</Head><RText p={p} style={{color:p.gold,fontWeight:'800'}}>{core.money(h.saved)}</RText></Row>
      <Hint p={p}>{h.count} compras · {h.days} días con registros · ahorro real anterior</Hint>
      {matchingIds.size?<RButton p={p} title={'Ver '+matchingIds.size+' fichas para este rubro'} onPress={()=>openCategory(h.category)}/>:<Hint p={p}>No hay fechas confirmadas coincidentes en los próximos siete días.</Hint>}
     </View>;
    }):<><Hint p={p}>Todavía no hay suficiente historial repetido por rubro. Puedes consultar la agenda personalizada sin registros de compras.</Hint><RButton p={p} title="Registrar una compra real" onPress={onPurchase}/></>}
   </Panel>
   <Panel p={p}><Head p={p}>Beneficios en varios días</Head><Hint p={p}>Fichas personales con dos o más fechas respaldadas en los próximos siete días. No implica una recurrencia futura indefinida.</Hint>
    {repeated.slice(0,recLimit).map(r=><View key={r.offer.id} style={{gap:7,borderTopWidth:1,borderColor:p.line,paddingTop:10}}>
     <Row style={{justifyContent:'space-between',alignItems:'flex-start'}}><View style={{flex:1,gap:4}}><Head p={p}>{r.offer.name.trim()}</Head><Hint p={p}>{r.offer.bank} · {why(r.reasons)}</Hint></View><RText p={p} style={{fontWeight:'800',fontSize:18,color:p.gold,flexShrink:1}}>{r.offer.discount}</RText></Row>
     <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{r.dates.map(d=><RButton key={d} p={p} title={d===today?'Hoy · '+short(d):weekDay(d)+' '+short(d)} onPress={()=>onOpen(r.offer,d)}/>)}</View>
    </View>)}
    {repeated.length>recLimit&&<RButton p={p} title="Mostrar más" onPress={()=>setRecLimit(v=>v+6)}/>}
    {!repeated.length&&<Hint p={p}>Sin fichas con varias fechas respaldadas para tu selección.</Hint>}
   </Panel>
  </>}
  {view==='stats'&&<Statistics p={p} today={today} entries={entries} onPurchase={onPurchase}/>}
  <Hint p={p}>Observaciones locales, no predicciones. Confirma tarjeta, día, precio, vigencia, disponibilidad y requisitos en la fuente oficial.</Hint>
 </>;
}

function Statistics({p,today,entries,onPurchase}:{p:Palette;today:string;entries:Entry[];onPurchase:()=>void}){
 const [mode,setMode]=useState<StatsMode>('month'),[offset,setOffset]=useState(0);
 const stats=useMemo(()=>assistantCore.statistics(entries,today,mode,offset),[entries,today,mode,offset]);
 if(!stats)return <Hint p={p}>Período no disponible.</Hint>;
 const max=Math.max(1,...stats.bins.map(b=>b.saved||0)),title=mode==='year'?stats.start.slice(0,4):months[Number(stats.start.slice(5,7))-1]+' '+stats.start.slice(0,4);
 return <>
  <Panel p={p} style={{borderColor:p.gold}}>
   <Segments p={p} options={[{id:'month',label:'Mensual'},{id:'year',label:'Anual'}]} value={mode} onChange={v=>{setMode(v as StatsMode);setOffset(0)}}/>
   <Row style={{justifyContent:'space-between'}}>{offset>-(mode==='month'?120:10)?<RButton p={p} title="‹ Anterior" onPress={()=>setOffset(v=>v-1)}/>:<View/>}<Head p={p}>{title}</Head>{offset<0?<RButton p={p} title="Siguiente ›" onPress={()=>setOffset(v=>v+1)}/>:<RButton p={p} title="Actual" active onPress={()=>setOffset(0)}/>}</Row>
   <Hint p={p}>{short(stats.start)} a {short(stats.through)} · {offset===0?'hasta hoy':'período completo'}</Hint>
   <Hint p={p}>Ahorro real registrado</Hint><RText p={p} style={{fontSize:33,fontWeight:'800',color:p.gold}}>{core.money(stats.saved)}</RText>
   <Row><View style={{flex:1}}><Hint p={p}>Compras registradas</Hint><Head p={p}>{stats.count}</Head></View><View style={{flex:1}}><Hint p={p}>Pago registrado</Hint><Head p={p}>{core.money(stats.paid)}</Head></View></Row>
   {!!stats.missing&&<Hint p={p}>Excluye {stats.missing} registros sin monto pagado del total pagado.</Hint>}
  </Panel>
  <Panel p={p}><Head p={p}>{mode==='year'?'Ahorro por mes':'Ahorro por tramos de días'}</Head>
   {stats.bins.map(b=><Row key={b.start} style={{gap:8}}>
    <RText p={p} style={{width:53,fontSize:12,fontWeight:'700'}}>{mode==='year'?months[Number(b.start.slice(5,7))-1]:b.start.slice(8)+'–'+b.end.slice(8)}</RText>
    <View style={{flex:1,height:9,borderRadius:5,backgroundColor:p.active,overflow:'hidden'}}>{b.saved!==null&&<View style={{height:9,width:(b.saved/max*100+'%') as `${number}%`,backgroundColor:p.gold,borderRadius:5}}/>}</View>
    <RText p={p} style={{minWidth:73,textAlign:'right',fontSize:12,color:p.muted}}>{b.saved===null?'—':core.money(b.saved)}</RText>
   </Row>)}
   <Hint p={p}>Los días y meses posteriores a hoy no se proyectan.</Hint>
  </Panel>
  <Panel p={p}><Head p={p}>Por rubro</Head>
   {stats.groups.length?stats.groups.map(g=><Row key={g.category} style={{justifyContent:'space-between',borderTopWidth:1,borderColor:p.line,paddingTop:7}}><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>{g.category}</RText><Hint p={p}>{g.count} compras</Hint></View><Head p={p}>{core.money(g.saved)}</Head></Row>):<Hint p={p}>No tienes compras registradas en este período.</Hint>}
   <RButton p={p} title="Registrar compra real" primary onPress={onPurchase}/>
   <Hint p={p}>No incluye estimaciones, saldo bancario ni promociones que todavía no utilizaste.</Hint>
  </Panel>
 </>;
}

