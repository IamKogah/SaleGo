import React,{useState} from 'react';
import {Pressable,View} from 'react-native';
import {Alert} from './alert';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,Input,Choice,Segments,NavigationRow} from './ReferenceUI';
import {core} from './types';
import {screenCore} from './screens-types';
import {dailyCore,DailyState,ShoppingItem,Notice} from './daily-types';

type Patch=React.Dispatch<React.SetStateAction<DailyState>>;
const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
const options=screenCore.CATEGORIES.map(v=>({id:v,label:v}));
export function DailyOverview({p,daily,unread,actual,onList,onNotices,onSavings,weekSaved,weekCount,onWeekly,assistantPending,onAssistant}:{assistantPending:number;onAssistant:()=>void;p:Palette;daily:DailyState;unread:number;actual:number;onList:()=>void;onNotices:()=>void;onSavings:()=>void;weekSaved:number;weekCount:number;onWeekly:()=>void}){
 const pending=daily.items.filter(x=>!x.done).length,g=dailyCore.goalProgress(daily.goal,actual);
 return <Panel p={p} style={{gap:5}}>
  <Head p={p}>Tu día</Head>
  <NavigationRow p={p} icon="cart" title="Lista de compras" subtitle={daily.items.length?pending+' de '+daily.items.length+' pendientes':'Organiza lo que necesitas comprar'} onPress={onList}/>
  <View style={{height:1,backgroundColor:p.line}}/>
  <NavigationRow p={p} icon="bell" title="Tus avisos" subtitle={unread?unread+' sin leer':'Estás al día'} onPress={onNotices}/>
  <View style={{height:1,backgroundColor:p.line}}/>
  <NavigationRow p={p} icon="assistant" title="Asistente de ahorro" subtitle={assistantPending?assistantPending+' artículos programados pendientes':'Planifica compras y revisa tus hábitos'} onPress={onAssistant}/>
  <View style={{height:1,backgroundColor:p.line}}/>
  <NavigationRow p={p} icon="calendar" title="Resumen semanal" subtitle={weekCount?core.money(weekSaved)+' de ahorro registrado':'Consulta tu ahorro de la semana'} onPress={onWeekly}/>
  {g.target!==null&&<><View style={{height:1,backgroundColor:p.line}}/><NavigationRow p={p} icon="wallet" title="Mi meta de ahorro" subtitle={core.money(g.saved)+' de '+core.money(g.target)+' · '+g.percent+'%'} onPress={onSavings}/></>}
 </Panel>;
}
export function ShoppingScreen({p,daily,patch,onBrowse,onEdit}:{p:Palette;daily:DailyState;patch:Patch;onBrowse:(category:string)=>void;onEdit:()=>void}){
 const [filter,setFilter]=useState('pending'),[editing,setEditing]=useState<string|null>(null);
 const [name,setName]=useState(''),[quantity,setQuantity]=useState(''),[category,setCategory]=useState('Súper');
 const items=daily.items,pending=items.filter(x=>!x.done).length;
 const shown=items.filter(x=>filter==='all'||(filter==='pending'?!x.done:x.done));
 const begin=(x?:ShoppingItem)=>{setEditing(x?.id||'');setName(x?.name||'');setQuantity(x?.quantity||'');setCategory(x?.category||'Súper');onEdit()};
 const store=()=>{
  if(editing===null)return;
  const id=editing||newId(),input={name,quantity,category};
  if(!dailyCore.upsert(items,input,id)){Alert.alert('Revisa el artículo','Ingresa un nombre o elimina algún artículo si la lista está llena.');return}
  patch(v=>({...v,items:dailyCore.upsert(v.items,input,id)||v.items}));setEditing(null);setFilter('all');
 };
 return <>
  <Panel p={p}>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>{pending} pendientes</Head><Hint p={p}>{items.length-pending} de {items.length} completados</Hint></View><RButton p={p} title="Añadir" primary icon="cart" onPress={()=>begin()}/></Row>
   <Progress p={p} percent={items.length?Math.round((items.length-pending)/items.length*100):0}/>
   {editing!==null&&<View style={{gap:10,borderTopWidth:1,borderColor:p.line,paddingTop:12}}>
    <Head p={p}>{editing?'Editar artículo':'Nuevo artículo'}</Head>
    <Input p={p} label="¿Qué necesitas?" value={name} onChange={setName} placeholder="Ej. detergente" maxLength={100}/>
    <Input p={p} label="Cantidad (opcional)" value={quantity} onChange={setQuantity} placeholder="Ej. 2 unidades" maxLength={30}/>
    <Choice p={p} label="Rubro" options={options} value={category} onChange={setCategory}/>
    <Row><RButton p={p} primary title="Guardar" style={{flex:1}} onPress={store}/><RButton p={p} title="Cancelar" style={{flex:1}} onPress={()=>setEditing(null)}/></Row>
   </View>}
   <Segments p={p} value={filter} options={[{id:'pending',label:'Pendientes'},{id:'all',label:'Todos'},{id:'done',label:'Listos'}]} onChange={setFilter}/>
  </Panel>
  {options.map(({id:cat})=>{
   const group=shown.filter(x=>x.category===cat);if(!group.length)return null;
   return <Panel key={cat} p={p} style={{gap:10}}>
    <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>{cat}</Head><RButton p={p} title="Ver descuentos" icon="arrow" onPress={()=>onBrowse(cat)}/></Row>
    {group.map(x=><Row key={x.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:7}}>
     <Pressable accessibilityRole="checkbox" accessibilityState={{checked:x.done}} onPress={()=>patch(v=>({...v,items:dailyCore.toggle(v.items,x.id)}))} style={{flex:1,flexDirection:'row',alignItems:'center',gap:10,minHeight:44}}>
      <View style={{width:24,height:24,borderRadius:8,borderWidth:1,borderColor:x.done?p.gold:p.line,backgroundColor:x.done?p.gold:p.bg,alignItems:'center',justifyContent:'center'}}>{x.done&&<RefIcon name="check" size={17} color={p.onAccent}/>}</View>
      <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700',color:x.done?p.muted:p.ink,textDecorationLine:x.done?'line-through':'none'}}>{x.name}</RText>{!!x.quantity&&<Hint p={p}>{x.quantity}</Hint>}</View>
     </Pressable>
     <RButton p={p} title="Editar" onPress={()=>begin(x)}/>
     <Pressable accessibilityRole="button" accessibilityLabel={'Eliminar '+x.name} onPress={()=>Alert.alert('Eliminar artículo',x.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>{patch(v=>({...v,items:v.items.filter(y=>y.id!==x.id)}));if(editing===x.id)setEditing(null)}}])} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><RText p={p} style={{fontSize:22,color:p.muted}}>×</RText></Pressable>
    </Row>)}
   </Panel>
  })}
  {!shown.length&&<Panel p={p}><Head p={p}>{items.length?'No hay artículos en esta vista':'Tu lista está vacía'}</Head><Hint p={p}>{items.length?'Cambia el filtro para consultar tus artículos.':'Añade lo que necesitas y consulta las ofertas de cada rubro.'}</Hint></Panel>}
  {!!items.length&&pending<items.length&&<RButton p={p} title="Reutilizar lista" icon="check" onPress={()=>Alert.alert('Reutilizar lista','Conserva todos los artículos y vuelve a marcarlos como pendientes.',[{text:'Cancelar',style:'cancel'},{text:'Reutilizar',onPress:()=>{patch(v=>({...v,items:dailyCore.reuse(v.items)}));setFilter('pending')}}])}/>}
  <Hint p={p}>La lista se guarda en este dispositivo. Los descuentos corresponden al rubro, no necesariamente al artículo anotado.</Hint>
 </>;
}
function Progress({p,percent}:{p:Palette;percent:number}){
 return <View style={{height:8,borderRadius:5,backgroundColor:p.active,overflow:'hidden'}}><View style={{height:8,width:(percent+'%') as `${number}%`,backgroundColor:p.gold,borderRadius:5}}/></View>;
}
export function GoalCard({p,target,actual,setGoal}:{p:Palette;target:number|null;actual:number;setGoal:(n:number|null)=>void}){
 const [editing,setEditing]=useState(false),[value,setValue]=useState('');
 const g=dailyCore.goalProgress(target,actual);
 return <Panel p={p} style={{gap:10}}>
  <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>Mi meta mensual</Head><RButton p={p} title={target?'Editar meta':'Definir meta'} onPress={()=>{setValue(target?String(target):'');setEditing(true)}}/></Row>
  {g.target!==null?<><Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.gold}}>{core.money(g.saved)}</RText><Hint p={p}>de {core.money(g.target)} · {g.percent}%</Hint></Row><Progress p={p} percent={g.percent}/><Hint p={p}>{g.reached?'¡Meta alcanzada!':core.money(g.remaining)+' restantes para tu meta.'}</Hint></>:<Hint p={p}>Fija un objetivo opcional de ahorro para cada mes.</Hint>}
  {editing&&<><Input p={p} label="Meta de ahorro (CLP)" value={value} onChange={setValue} numeric maxLength={10}/><Row><RButton p={p} title="Guardar" primary style={{flex:1}} onPress={()=>{const n=screenCore.parseMoney(value);if(n===null||n<=0){Alert.alert('Ingresa un monto válido mayor a cero');return}setGoal(n);setEditing(false)}}/><RButton p={p} title="Cancelar" style={{flex:1}} onPress={()=>setEditing(false)}/></Row>{target!==null&&<RButton p={p} title="Quitar meta" onPress={()=>{setGoal(null);setEditing(false)}}/>}</>}
  <Hint p={p}>Mes actual · solo ahorro real registrado, no estimaciones. No necesitas comprar para cumplirla.</Hint>
 </Panel>;
}
export function NoticeCenter({p,alerts,unreadIds,paused,onSettings,onReadAll,onOpen}:{p:Palette;alerts:Notice[];unreadIds:string[];paused:boolean;onSettings?:()=>void;onReadAll:()=>void;onOpen:(n:Notice)=>void}){
 const [filter,setFilter]=useState('all'),[limit,setLimit]=useState(15);
 const visible=alerts.filter(n=>filter==='all'||(filter==='personal'?n.kind==='watch':n.kind!=='watch'));
 return <>
  <Hint p={p}>Avisos locales de SaleGo. No son notificaciones push.</Hint>
  {onSettings&&<RButton p={p} title="Configurar avisos" icon="settings" onPress={onSettings}/>}
  {paused?<Panel p={p}><Head p={p}>Avisos en pausa</Head><Hint p={p}>Puedes reactivarlos desde Configurar avisos.</Hint></Panel>:<>
   <Segments p={p} options={[{id:'all',label:'Todos'},{id:'personal',label:'Para ti'},{id:'other',label:'Guardados y planes'}]} value={filter} onChange={v=>{setFilter(v);setLimit(15)}}/>
   <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>{unreadIds.length} sin leer</Head>{!!unreadIds.length&&<RButton p={p} title="Marcar todo como leído" icon="check" onPress={onReadAll}/>}</Row>
   {visible.length?visible.slice(0,limit).map(n=><Panel p={p} key={n.id} style={{paddingVertical:5,borderColor:unreadIds.includes(n.id)?p.gold:p.line}}>
    <NavigationRow p={p} icon={n.kind==='watch'?'bell':n.kind==='plans'||n.kind==='agenda'?'calendar':n.kind==='offer'?'heart':'card'} title={n.title} subtitle={n.description} onPress={()=>onOpen(n)}/>
   </Panel>):<Panel p={p}><Head p={p}>Estás al día</Head><Hint p={p}>{filter==='personal'?'Sigue comercios o activa rubros de interés para recibir avisos de fichas revisadas.':'No tienes avisos en esta vista.'}</Hint></Panel>}
   {visible.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+15)}/>}
  </>}
 </>;
}
