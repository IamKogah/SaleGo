import React,{useState} from 'react';
import {View} from 'react-native';
import {core,Benefit} from './types';
import {screenCore,Entry} from './screens-types';
import {personalCore,Recommendation,Reason,Comparison,Weekly,WeekOffset} from './personal-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,Input,Choice,Segments,NavigationRow} from './ReferenceUI';

const reasons:Record<Reason,string>={wallet:'Tu billetera',list:'Rubro de tu lista',favorite:'Tu favorito',interest:'Tu interés'};
const short=(day:string)=>day.slice(8)+'/'+day.slice(5,7);
const dateLabel=(date:string,today:string)=>date===today?'Hoy · '+short(date):'Próx. '+short(date);
const money=core.money;
const why=(r:Recommendation)=>r.reasons.map(x=>reasons[x]).join(' · ');
type Open=(o:Benefit,date?:string)=>void;
type Toggle=(id:string)=>void;

export function PersonalOverview({p,items,today,compareCount,onOpen,onRecommendations,onCompare}:{p:Palette;items:Recommendation[];today:string;compareCount:number;onOpen:Open;onRecommendations:()=>void;onCompare:()=>void}){
 const first=items[0];
 return <Panel p={p} style={{gap:9}}>
  <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>Para ti</Head><RButton p={p} title="Ver recomendaciones" onPress={onRecommendations}/></Row>
  {first?<NavigationRow p={p} icon="ranking" title={first.offer.name.trim()+' · '+first.offer.discount} subtitle={first.offer.bank+' · '+dateLabel(first.date,today)+' · '+why(first)} onPress={()=>onOpen(first.offer,first.date)}/>:<Hint p={p}>Personaliza tu selección de bancos, intereses o lista de compras para descubrir beneficios afines.</Hint>}
  <View style={{height:1,backgroundColor:p.line}}/>
  <NavigationRow p={p} icon="grid" title="Comparar beneficios" subtitle={compareCount?compareCount+' de '+personalCore.MAX_COMPARE+' seleccionados':'Revisa diferencias de condiciones y tarjetas'} onPress={onCompare}/>
 </Panel>;
}

export function RecommendationsScreen({p,today,items,hasPreferences,membershipCount,compareIds,interests,onOpen,onToggle,onInterest,onWallet,onExplore,onBenefits,onCompare}:{p:Palette;today:string;items:Recommendation[];hasPreferences:boolean;membershipCount:number;compareIds:string[];interests:string[];onOpen:Open;onToggle:Toggle;onInterest:(interest:string)=>void;onWallet:()=>void;onExplore:()=>void;onBenefits:()=>void;onCompare:()=>void}){
 const [period,setPeriod]=useState('all'),[reason,setReason]=useState('all'),[limit,setLimit]=useState(10),[editing,setEditing]=useState(false);
 const rows=items.filter(x=>(period==='all'||x.date===today)&&(reason==='all'||x.reasons.includes(reason as Reason)));
 return <>
  <Panel p={p}>
   <Head p={p}>Descuentos según tus preferencias</Head>
   <Hint p={p}>Utiliza tu billetera, intereses, favoritos y categorías pendientes de tu lista. No implica que cumplas los requisitos de una oferta.</Hint>
   <Segments p={p} value={period} options={[{id:'today',label:'Hoy'},{id:'all',label:'Próximos 7 días'}]} onChange={v=>{setPeriod(v);setLimit(10)}}/>
   <Choice p={p} label="Coincidencias" options={[{id:'all',label:'Todas'},...Object.entries(reasons).map(([id,label])=>({id,label}))]} value={reason} onChange={v=>{setReason(v);setLimit(10)}}/>
   <Row><RButton p={p} title={editing?'Cerrar intereses':'Editar intereses'} active={editing} style={{flex:1}} onPress={()=>setEditing(v=>!v)}/><RButton p={p} title="Mi billetera" style={{flex:1}} onPress={onWallet}/></Row>
   {editing&&<View style={{gap:8}}><Hint p={p}>Elige o quita los rubros que te interesan. Los cambios se aplican al momento.</Hint><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{screenCore.CATEGORIES.map(c=><RButton key={c} p={p} title={c} active={interests.includes(c)} onPress={()=>{onInterest(c);setLimit(10)}}/>)}</View></View>}
   <RButton p={p} title={'Comparar ('+compareIds.length+'/'+personalCore.MAX_COMPARE+')'} icon="grid" onPress={onCompare}/>
  </Panel>
  {rows.slice(0,limit).map(r=><Panel p={p} key={r.offer.id} style={{gap:9}}>
   <Row style={{alignItems:'flex-start',justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Hint p={p}>{r.offer.bank} · {dateLabel(r.date,today)}</Hint><Head p={p}>{r.offer.name.trim()}</Head></View><RText p={p} style={{color:p.gold,fontWeight:'800',fontSize:21,flexShrink:1}}>{r.offer.discount}</RText></Row>
   <RText p={p} style={{color:p.gold,fontWeight:'700',fontSize:12}}>{why(r)}</RText>
   <Hint p={p}>{r.offer.card}</Hint>
   <Row><RButton p={p} title="Ver beneficio" primary onPress={()=>onOpen(r.offer,r.date)} style={{flex:1}}/><RButton p={p} title={compareIds.includes(r.offer.id)?'Seleccionado':'Comparar'} active={compareIds.includes(r.offer.id)} onPress={()=>onToggle(r.offer.id)} style={{flex:1}}/></Row>
  </Panel>)}
  {rows.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+10)}/>}
  {!rows.length&&<Panel p={p}><Head p={p}>{hasPreferences?'Sin coincidencias con este filtro':'Personaliza tus recomendaciones'}</Head><Hint p={p}>{hasPreferences?'Prueba otro filtro o revisa beneficios sin calendario confirmado en el catálogo.':'Selecciona bancos e intereses, guarda favoritos o crea tu lista de compras.'}</Hint><RButton p={p} title="Explorar beneficios" primary onPress={onExplore}/></Panel>}
  <Panel p={p}><Head p={p}>Tus otras membresías</Head><Hint p={p}>{membershipCount?membershipCount+' fichas vecinales o de telefonía en tus programas guardados.':'Agrega tus tarjetas vecinales y telecomunicaciones desde la billetera.'} Sus requisitos y calendarios se consultan por separado.</Hint><RButton p={p} title="Ver mis beneficios" icon="benefits" onPress={onBenefits}/></Panel>
  <Hint p={p}>Las fechas futuras son proyecciones de la revisión local. No confirman stock, cupos ni elegibilidad individual.</Hint>
 </>;
}
function ComparisonMatrix({p,details}:{p:Palette;details:Comparison[]}){
 const fields:{label:string;value:(d:Comparison)=>string}[]=[
  {label:'Beneficio publicado',value:d=>d.offer.discount},
  {label:'Calendario',value:d=>d.status},
  {label:'Tarjeta / pago',value:d=>d.offer.card},
  {label:'Vigencia informada',value:d=>short(d.offer.start)+'/'+d.offer.start.slice(0,4)+' – '+short(d.offer.end)+'/'+d.offer.end.slice(0,4)},
  {label:'Compra mínima',value:d=>d.minimum},
  {label:'Tope informado',value:d=>d.cap}
 ];
 return <Panel p={p} style={{gap:9}}>
  <Head p={p}>Comparación de fichas</Head>
  <Row style={{alignItems:'stretch',gap:6}}>{details.map(d=><View key={d.offer.id} style={{flex:1,minWidth:0,padding:7,borderRadius:10,backgroundColor:p.active,gap:4}}><RText p={p} style={{fontWeight:'800',fontSize:13}}>{d.offer.name.trim()}</RText><Hint p={p}>{d.offer.bank}</Hint>{!d.fresh&&<Hint p={p}>Histórica</Hint>}</View>)}</Row>
  {fields.map(f=><View key={f.label} style={{gap:5,borderTopWidth:1,borderColor:p.line,paddingTop:8}}><Hint p={p}>{f.label}</Hint><Row style={{alignItems:'flex-start',gap:6}}>{details.map(d=><View key={d.offer.id} style={{flex:1,minWidth:0,paddingHorizontal:7}}><RText p={p} style={{fontSize:13,fontWeight:'700',color:f.label==='Beneficio publicado'&&d.fresh?p.gold:p.ink}}>{f.value(d)}</RText></View>)}</Row></View>)}
  <Hint p={p}>Una ficha histórica requiere revisión; sus condiciones no son una oferta vigente confirmada. “No precisado” no significa sin límites.</Hint>
 </Panel>;
}
export function CompareScreen({p,rows,today,ids,details,onToggle,onOpen,onClear}:{p:Palette;rows:Benefit[];today:string;ids:string[];details:Comparison[];onToggle:Toggle;onOpen:Open;onClear:()=>void}){
 const [q,setQ]=useState(''),[onlyRelated,setOnlyRelated]=useState(true),[limit,setLimit]=useState(10);
 const category=details[0]?screenCore.bucket(details[0].offer.category):'';
 const candidates=core.select(rows,{q,bank:'',categories:[],mine:false,banks:[],onlyToday:false,ranking:false,card:''},today)
  .filter(o=>!ids.includes(o.id)&&(!category||!onlyRelated||screenCore.bucket(o.category)===category));
 return <>
  <Panel p={p}>
   <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>{ids.length} de {personalCore.MAX_COMPARE} seleccionados</Head>{ids.length>0&&<RButton p={p} title="Limpiar" onPress={onClear}/>}</Row>
   <Hint p={p}>Compara fichas bancarias por sus condiciones, no solo por porcentaje. No se calcula una opción ganadora ni ahorro garantizado.</Hint>
   {!!ids.length&&<Hint p={p}>La selección queda guardada en este dispositivo.</Hint>}
  </Panel>
  {!!details.length&&<ComparisonMatrix p={p} details={details}/>}
  {details.map(d=><Panel p={p} key={d.offer.id} style={{gap:10,borderColor:d.fresh?p.line:p.gold}}>
   <Row style={{justifyContent:'space-between',alignItems:'flex-start'}}><View style={{flex:1,gap:4}}><Hint p={p}>{d.offer.bank} · {d.offer.category}</Hint><Head p={p}>{d.offer.name.trim()}</Head></View><RButton p={p} title="Quitar" onPress={()=>onToggle(d.offer.id)}/></Row>
   {!d.fresh&&<Hint p={p}>Ficha guardada, requiere revisión. Condiciones históricas.</Hint>}
   <Hint p={p}>Condiciones de la ficha</Hint><RText p={p} style={{fontSize:13,lineHeight:19}}>{d.offer.terms}</RText>
   <RButton p={p} title="Ver ficha y fuente oficial" icon="arrow" onPress={()=>onOpen(d.offer)}/>
  </Panel>)}
  {details.length>1&&<Panel p={p} style={{backgroundColor:p.active}}><Head p={p}>Antes de elegir</Head><Hint p={p}>{details.some(d=>!d.fresh)?'Hay fichas por verificar. ':''}{new Set(details.map(d=>core.norm(d.offer.name))).size>1?'Los comercios pueden ser distintos. ':''}{details.some(d=>d.directPercent===null)?'Hay formatos de beneficio que no se comparan como porcentajes directos. ':''}Verifica producto, precio base, tarjeta, canal, vigencia y cupos. Un tope o mínimo no precisado no significa que no exista.</Hint></Panel>}
  {ids.length<personalCore.MAX_COMPARE&&<Panel p={p}>
   <Head p={p}>{ids.length?'Añadir otra ficha':'Seleccionar beneficios'}</Head>
   <Input p={p} label="Buscar comercio, banco o rubro" value={q} onChange={v=>{setQ(v);setLimit(10)}} placeholder="Ej. supermercado Bci" maxLength={100}/>
   {!!category&&<Segments p={p} value={onlyRelated?'related':'all'} options={[{id:'related',label:'Mismo rubro'},{id:'all',label:'Todos'}]} onChange={v=>{setOnlyRelated(v==='related');setLimit(10)}}/>}
   {candidates.slice(0,limit).map(o=><Row key={o.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:9,alignItems:'center'}}>
    <View style={{flex:1,gap:4}}><RText p={p} style={{fontWeight:'700'}}>{o.name.trim()}</RText><Hint p={p}>{o.bank} · {o.discount} · {o.card}</Hint></View><RButton p={p} title="Añadir" onPress={()=>onToggle(o.id)}/>
   </Row>)}
   {!candidates.length&&<Hint p={p}>No hay fichas recientes con estos filtros. Prueba otra búsqueda.</Hint>}
   {candidates.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+10)}/>}
  </Panel>}
 </>;
}

export function WeeklyLink({p,week,onPress}:{p:Palette;week:Weekly|null;onPress:()=>void}){
 return <Panel p={p} style={{gap:0}}><NavigationRow p={p} icon="calendar" title="Resumen semanal" subtitle={week?.count?money(week.saved)+' de ahorro registrado · '+week.count+' compras':'Consulta tus compras de la semana'} onPress={onPress}/></Panel>;
}
export function WeeklyScreen({p,today,entries,onSavings,onPurchase}:{p:Palette;today:string;entries:Entry[];onSavings:()=>void;onPurchase:()=>void}){
 const [offset,setOffset]=useState<WeekOffset>(0);
 const week=personalCore.weekly(entries,today,offset);
 if(!week)return <Hint p={p}>No se pudo calcular el período.</Hint>;
 const max=Math.max(1,...week.days.map(d=>d.saved||0));
 return <>
  <Panel p={p} style={{gap:13,borderColor:p.gold}}>
   <Segments p={p} value={String(offset)} options={[{id:'0',label:'Esta semana'},{id:'-1',label:'Anterior'},{id:'-2',label:'Hace 2 sem.'}]} onChange={v=>setOffset(Number(v) as WeekOffset)}/>
   <Hint p={p}>{short(week.start)} al {short(week.through)} · {offset===0?'hasta hoy':'semana completa'} · {week.through.slice(0,4)}</Hint>
   <Hint p={p}>Ahorro real registrado</Hint><RText p={p} style={{fontSize:34,fontWeight:'800',color:p.gold}}>{money(week.saved)}</RText>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><Hint p={p}>Compras registradas</Hint><Head p={p}>{week.count}</Head></View><View style={{flex:1}}><Hint p={p}>Total pagado registrado</Hint><Head p={p}>{money(week.paid)}</Head></View></Row>
   {week.missing>0&&<Hint p={p}>{week.missing} registros sin monto pagado; se excluyen del total pagado.</Hint>}
   {week.delta!==null?<View style={{backgroundColor:p.active,borderRadius:12,padding:12,gap:5}}><RText p={p} style={{fontWeight:'700'}}>{week.delta===0?'Mismo ahorro registrado':money(Math.abs(week.delta))+(week.delta>0?' más':' menos')+' de ahorro registrado'}</RText><Hint p={p}>En comparación con el mismo tramo de la semana anterior ({short(week.previous.start)}–{short(week.previous.through)}). No es una meta de gasto.</Hint></View>:<Hint p={p}>No hay suficientes compras registradas en ambos períodos para compararlos.</Hint>}
  </Panel>
  <Panel p={p}>
   <Head p={p}>Ahorro por día</Head>
   {week.days.map((d,i)=><Row key={d.date} style={{gap:8}}>
    <RText p={p} style={{width:55,fontWeight:'600',fontSize:12}}>{['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'][i]} {d.date.slice(8)}</RText>
    <View style={{flex:1,height:9,borderRadius:5,backgroundColor:p.active,overflow:'hidden'}}>{d.saved!==null&&<View style={{height:9,width:(d.saved/max*100+'%') as `${number}%`,backgroundColor:p.gold,borderRadius:5}}/>}</View>
    <RText p={p} style={{minWidth:70,textAlign:'right',fontSize:12,color:p.muted}}>{d.saved===null?'—':money(d.saved)}</RText>
   </Row>)}
   <Hint p={p}>Los días posteriores a hoy no se contabilizan.</Hint>
  </Panel>
  <Panel p={p}><Head p={p}>Ahorro por rubro</Head>
   {week.groups.length?week.groups.map(g=><Row key={g.category} style={{justifyContent:'space-between',borderTopWidth:1,borderColor:p.line,paddingTop:7}}><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>{g.category}</RText><Hint p={p}>{g.count} {g.count===1?'compra':'compras'}</Hint></View><Head p={p}>{money(g.saved)}</Head></Row>):<Hint p={p}>Todavía no hay compras registradas para este período.</Hint>}
   <RButton p={p} title="Registrar compra real" primary onPress={onPurchase}/><RButton p={p} title="Ver historial en Mi ahorro" onPress={onSavings}/>
   <Hint p={p}>Solo datos anotados por ti. Las simulaciones, descuentos no utilizados y saldo bancario no forman parte del resumen.</Hint>
  </Panel>
 </>;
}
