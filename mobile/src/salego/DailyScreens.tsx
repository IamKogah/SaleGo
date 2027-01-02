import React,{useState} from 'react';
import {Pressable,View} from './drawn';

import {TextInput} from './text';
import {Alert} from './alert';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,Input,Choice,Segments,NavigationRow,ListRow,Empty,pressed} from './ReferenceUI';
import {Columns,useWide} from './layout';
import {core} from './types';
import {screenCore} from './screens-types';
import {dailyCore,DailyState,ShoppingItem,Notice} from './daily-types';
import {copy} from './copy-types';
import {shoppingCore} from './shopping-types';

type Patch=React.Dispatch<React.SetStateAction<DailyState>>;
const newId=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
const options=screenCore.CATEGORIES.map(v=>({id:v,label:v}));
// Un solo bloque al final de Inicio. Avisos ya tiene su campana y Gogo su botón: aquí solo aparecen si hacen falta.
export function DailyOverview({p,daily,actual,onList,onSavings,weekSaved,weekCount,onWeekly,assistantPending,onAssistant,onRecommendations,compareCount,onCompare}:{assistantPending:number;onAssistant:()=>void;p:Palette;daily:DailyState;actual:number;onList:()=>void;onSavings:()=>void;weekSaved:number;weekCount:number;onWeekly:()=>void;onRecommendations:()=>void;compareCount:number;onCompare:()=>void}){
 const pending=daily.items.filter(x=>!x.done).length,g=dailyCore.goalProgress(daily.goal,actual);
 const rows=[
  {icon:'cart' as const,title:'Lista de compras',detail:pending?copy.plural(pending,'pendiente','pendientes'):'',go:onList},
  {icon:'ranking' as const,title:'Para ti',detail:'',go:onRecommendations},
  ...(g.target!==null?[{icon:'wallet' as const,title:'Mi meta de ahorro',detail:g.percent+'%',go:onSavings}]:[]),
  {icon:'calendar' as const,title:'Resumen semanal',detail:weekCount?core.money(weekSaved):'',go:onWeekly},
  ...(assistantPending?[{icon:'gogo' as const,title:'Compras programadas',detail:String(assistantPending),go:onAssistant}]:[]),
  ...(compareCount?[{icon:'grid' as const,title:'Comparador',detail:compareCount+' de 3',go:onCompare}]:[]),
 ];
 const wide=useWide(),item=(x:typeof rows[number],n:number)=><ListRow key={x.title} p={p} first={!n} icon={x.icon} title={x.title} detail={x.detail} onPress={x.go}/>;
 if(wide)return <Row style={{gap:12,alignItems:'stretch'}}>{rows.map(x=><Panel key={x.title} p={p} style={{flex:1,minWidth:0,gap:0,paddingVertical:3}}>{item(x,0)}</Panel>)}</Row>;
 return <Panel p={p} style={{gap:0,paddingVertical:3}}>{rows.map(item)}</Panel>;
}
export function ShoppingScreen({p,daily,patch,onBrowse,onEdit}:{p:Palette;daily:DailyState;patch:Patch;onBrowse:(category:string)=>void;onEdit:()=>void}){
 const [filter,setFilter]=useState('all'),[quick,setQuick]=useState(''),[editing,setEditing]=useState<string|null>(null);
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
 const add=(text:string)=>{
  const input=shoppingCore.parse(text);if(!input)return;
  const id=newId();
  if(!dailyCore.upsert(items,input,id)){Alert.alert('Tu lista está llena','Quita algún artículo para agregar otro.');return}
  patch(v=>({...v,items:dailyCore.upsert(v.items,input,id)||v.items}));setQuick('');if(filter==='done')setFilter('all');
 };
 const ideas=['Pan','Leche','Huevos','Arroz','Detergente','Papel higiénico'].filter(x=>!items.some(y=>core.norm(y.name)===core.norm(x)));
 return <Columns left={
  <Panel p={p}>
   <Row style={{gap:8}}><TextInput accessibilityLabel="Agregar a la lista" value={quick} onChangeText={setQuick} onSubmitEditing={()=>add(quick)} submitBehavior="submit" returnKeyType="done" placeholder="Agrega algo. Ej.: 2 kg de arroz" placeholderTextColor={p.muted} maxLength={130} style={{flex:1,minWidth:0,minHeight:48,borderRadius:14,borderWidth:1,borderColor:p.line,backgroundColor:p.input,color:p.ink,fontSize:15,paddingHorizontal:14}}/><Pressable accessibilityRole="button" accessibilityLabel="Agregar" accessibilityState={{disabled:!quick.trim()}} disabled={!quick.trim()} onPress={()=>add(quick)} style={pressed({width:48,height:48,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:p.gold,opacity:quick.trim()?1:.45})}><RefIcon name="plus" size={22} color={p.onAccent}/></Pressable></Row>
   {items.length<3&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{ideas.map(x=><RButton key={x} p={p} title={x} icon="plus" onPress={()=>add(x)}/>)}</View>}
   {items.length>0&&<Row style={{justifyContent:'space-between'}}><Head p={p}>{pending?copy.plural(pending,'pendiente','pendientes'):'¡Lista completa!'}</Head><Hint p={p}>{items.length-pending} de {items.length}</Hint></Row>}
   {items.length>0&&<Progress p={p} percent={items.length?Math.round((items.length-pending)/items.length*100):0}/>}
   {editing!==null&&<View style={{gap:10,borderTopWidth:1,borderColor:p.line,paddingTop:12}}>
    <Head p={p}>{editing?'Editar artículo':'Nuevo artículo'}</Head>
    <Input p={p} label="¿Qué necesitas?" value={name} onChange={setName} placeholder="Ej. detergente" maxLength={100}/>
    <Input p={p} label="Cantidad (opcional)" value={quantity} onChange={setQuantity} placeholder="Ej. 2 unidades" maxLength={30}/>
    <Choice p={p} label="Rubro" options={options} value={category} onChange={setCategory}/>
    <Row><RButton p={p} primary title="Guardar" style={{flex:1}} onPress={store}/><RButton p={p} title="Cancelar" style={{flex:1}} onPress={()=>setEditing(null)}/></Row>
   </View>}
   {items.length>4&&<Segments p={p} value={filter} options={[{id:'all',label:'Todos'},{id:'pending',label:'Pendientes'},{id:'done',label:'Listos'}]} onChange={setFilter}/>}
  </Panel>} right={<>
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
     <Pressable accessibilityRole="button" accessibilityLabel={'Eliminar '+x.name} onPress={()=>Alert.alert('Eliminar artículo',x.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>{patch(v=>({...v,items:v.items.filter(y=>y.id!==x.id)}));if(editing===x.id)setEditing(null)}}])} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><RefIcon name="trash" size={20} color={p.muted}/></Pressable>
    </Row>)}
   </Panel>
  })}
  {!shown.length&&(items.length?<Empty p={p} icon="check" title={filter==='pending'?'No te falta nada':'Aún no marcas nada'} text="Mira todos los artículos de tu lista." action="Ver todos" onPress={()=>setFilter('all')}/>:<Empty p={p} icon="cart" title="Tu lista está vacía" text="Escribe lo que necesitas y te mostramos los descuentos de ese rubro."/>)}
  {!!items.length&&pending<items.length&&<RButton p={p} title="Reutilizar lista" icon="check" onPress={()=>Alert.alert('Reutilizar lista','Conserva todos los artículos y vuelve a marcarlos como pendientes.',[{text:'Cancelar',style:'cancel'},{text:'Reutilizar',onPress:()=>{patch(v=>({...v,items:dailyCore.reuse(v.items)}));setFilter('pending')}}])}/>}
  <Hint p={p}>Se guarda en este dispositivo. Los descuentos son del rubro, no de cada artículo.</Hint>
 </>}/>;
}
function Progress({p,percent}:{p:Palette;percent:number}){
 return <View style={{height:8,borderRadius:5,backgroundColor:p.active,overflow:'hidden'}}><View style={{height:8,width:(percent+'%') as `${number}%`,backgroundColor:p.gold,borderRadius:5}}/></View>;
}
export function GoalCard({p,target,actual,setGoal,first=false}:{first?:boolean;p:Palette;target:number|null;actual:number;setGoal:(n:number|null)=>void}){
 const [editing,setEditing]=useState(false),[value,setValue]=useState('');
 const g=dailyCore.goalProgress(target,actual);
 const form=editing&&<><Input p={p} label="¿Cuánto quieres ahorrar al mes?" value={value} onChange={setValue} money/><Row><RButton p={p} title="Guardar" primary style={{flex:1}} onPress={()=>{const n=screenCore.parseMoney(value);if(n===null||n<=0){Alert.alert('Ingresa un monto válido mayor a cero');return}setGoal(n);setEditing(false)}}/><RButton p={p} title="Cancelar" style={{flex:1}} onPress={()=>setEditing(false)}/></Row>{target!==null&&<RButton p={p} title="Quitar meta" onPress={()=>{setGoal(null);setEditing(false)}}/>}</>;
 // Sin meta es solo una línea más de la lista; la tarjeta aparece cuando hay avance que mostrar.
 if(target===null)return editing?<View style={{gap:10,paddingVertical:12,borderTopWidth:first?0:1,borderColor:p.line}}>{form}</View>:<ListRow p={p} first={first} icon="wallet" title="Ponerme una meta" onPress={()=>{setValue('');setEditing(true)}}/>;
 return <Panel p={p} style={{gap:10}}>
  <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>Mi meta mensual</Head><RButton p={p} title={target?'Editar meta':'Definir meta'} onPress={()=>{setValue(target?String(target):'');setEditing(true)}}/></Row>
  {g.target!==null?<><Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.gold}}>{core.money(g.saved)}</RText><Hint p={p}>de {core.money(g.target)} · {g.percent}%</Hint></Row><Progress p={p} percent={g.percent}/><Hint p={p}>{g.reached?'¡Meta alcanzada!':core.money(g.remaining)+' restantes para tu meta.'}</Hint></>:<Hint p={p}>Fija un objetivo opcional de ahorro para cada mes.</Hint>}
  {form}
 </Panel>;
}
export function NoticeCenter({p,alerts,unreadIds,paused,onSettings,onReadAll,onOpen}:{p:Palette;alerts:Notice[];unreadIds:string[];paused:boolean;onSettings?:()=>void;onReadAll:()=>void;onOpen:(n:Notice)=>void}){
 const [filter,setFilter]=useState('all'),[limit,setLimit]=useState(15);
 const visible=alerts.filter(n=>filter==='all'||(filter==='personal'?n.kind==='watch':n.kind!=='watch'));
 return <>
  {paused?<Panel p={p}><Head p={p}>Avisos en pausa</Head><Hint p={p}>Puedes reactivarlos desde Configurar avisos.</Hint></Panel>:<>
   {alerts.length>3&&<Segments p={p} options={[{id:'all',label:'Todos'},{id:'personal',label:'Para ti'},{id:'other',label:'Guardados'}]} value={filter} onChange={v=>{setFilter(v);setLimit(15)}}/>}
   {!!alerts.length&&<Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>{unreadIds.length?unreadIds.length+' sin leer':'Todo leído'}</Head>{!!unreadIds.length&&<RButton p={p} title="Marcar como leído" icon="check" onPress={onReadAll}/>}</Row>}
   {visible.length?visible.slice(0,limit).map(n=><Panel p={p} key={n.id} style={{paddingVertical:5,borderColor:unreadIds.includes(n.id)?p.gold:p.line}}>
    <NavigationRow p={p} icon={n.kind==='watch'?'bell':n.kind==='plans'||n.kind==='agenda'?'calendar':n.kind==='offer'?'heart':'card'} title={n.title} subtitle={n.description} onPress={()=>onOpen(n)}/>
   </Panel>):<Empty p={p} icon="bell" title="Estás al día" text="Sigue comercios o guarda favoritos y te avisamos aquí cuando tengan descuento o estén por terminar."/>}
   {visible.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+15)}/>}
  </>}
  {onSettings&&<RButton p={p} title="Configurar avisos" icon="settings" onPress={onSettings}/>}
  <Hint p={p}>Los avisos aparecen dentro de la app, no como notificaciones del teléfono.</Hint>
 </>;
}
