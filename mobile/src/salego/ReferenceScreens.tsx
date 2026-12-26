import React,{useState} from 'react';
import {Alert,Linking,Pressable,Share,Text,TextInput,View} from 'react-native';
import {core,Benefit} from './types';
import {wallet,WalletCard} from './wallet-types';
import {Extra,Entry,Plan,screenCore} from './screens-types';
import SubscriptionPanel from './SubscriptionPanel';
import {Subscriptions} from './subscription-types';
import {Palette,RefIcon,RText,Head,Hint,Row,Panel,RButton,Input,Choice,ui} from './ReferenceUI';
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
const monthLabel=(m:string)=>new Date(m+'-01T12:00:00Z').toLocaleDateString('es-CL',{month:'long',year:'numeric',timeZone:'UTC'});
const opts=(a:string[])=>a.map(v=>({id:v,label:v}));
type Patch=(f:(x:Extra)=>Extra)=>void;
const baseSite='https://salego-empresas-beta.matiasmonza-m21.workers.dev/';
const web=(suffix='')=>Linking.openURL(baseSite+suffix).catch(()=>Alert.alert('No se pudo abrir la beta web'));
function Check({p,checked,onPress,label}:{p:Palette;checked:boolean;onPress:()=>void;label:string}){
 return <Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={onPress} style={[ui.row,{flexShrink:1}]}>
  <View style={{width:17,height:17,borderRadius:6,borderWidth:1,borderColor:checked?'#EFB536':p.line,backgroundColor:checked?'#EFB536':p.bg,alignItems:'center',justifyContent:'center'}}>{checked&&<RefIcon name="check" color="#FFFFFF" size={15}/>}</View><RText p={p} style={{fontSize:11.5,flexShrink:1}}>{label}</RText>
 </Pressable>
}
export function FavoritesScreen({p,all,saved,banks,cards,today,extra,patch,renderCoupon,seed,clearSeed,openOffer}:{p:Palette;all:Benefit[];saved:string[];banks:string[];cards:WalletCard[];today:string;extra:Extra;patch:Patch;renderCoupon:(o:Benefit)=>React.ReactNode;seed:string;clearSeed:()=>void;openOffer:(o:Benefit)=>void}){
 const [q,setQ]=useState(''),[period,setPeriod]=useState('month'),[only,setOnly]=useState(banks.length>0),[filters,setFilters]=useState(false),[bank,setBank]=useState(''),[cat,setCat]=useState('');
 const [editor,setEditor]=useState(!!seed),[editing,setEditing]=useState(''),[name,setName]=useState(''),[date,setDate]=useState(today),[chosen,setChosen]=useState<string[]>(seed?[seed]:[]);
 const reset=()=>{setQ('');setPeriod('month');setOnly(false);setBank('');setCat('');setFilters(false)};
 const favs=all.filter(o=>saved.includes(o.id));
 const rows=screenCore.favoriteOrder(favs.filter(o=>(!q||core.norm([o.name,o.bank,o.category].join(' ')).includes(core.norm(q)))&&(!only||wallet.matchesWallet(o,banks,cards))&&(!bank||o.bank===bank)&&(!cat||o.category===cat)),period,today);
 const edit=(plan?:Plan,preset='')=>{setEditing(plan?.id||'');setName(plan?.name||preset);setDate(plan?.date||today);setChosen(plan?.offerIds||[]);setEditor(true)};
 const candidates=screenCore.planChoices(all,[...new Set([...saved,...chosen])],date,today);
 const savePlan=()=>{
  if(!name.trim()||!screenCore.validDate(date)||date<today){Alert.alert('Revisa el nombre y la fecha','Usa AAAA-MM-DD y una fecha desde hoy.');return}
  const offerIds=candidates.filter(o=>chosen.includes(o.id)).map(o=>o.id);
  if(!offerIds.length){Alert.alert('Agrega beneficios disponibles','Selecciona al menos un beneficio vigente para la fecha.');return}
  patch(x=>({...x,plans:[...x.plans.filter(v=>v.id!==editing),{id:editing||id(),name:name.trim().slice(0,60),date,offerIds}]}));setEditor(false);clearSeed();
 };
 return <>
  <Panel p={p} style={{gap:14}}>
   <Row style={{justifyContent:'space-between'}}><Head p={p}>Mis planes</Head><RButton p={p} title="Crear plan" primary onPress={()=>edit()}/></Row>
   <Hint p={p}>Agrupa favoritos por ocasión o agrega beneficios desde su ficha. Revisa las condiciones antes de pagar.</Hint>
   <Row style={{justifyContent:'space-between'}}><RButton p={p} title="Reposición mensual" onPress={()=>edit(undefined,'Reposición mensual')}/><RButton p={p} title="Salida rápida" onPress={()=>edit(undefined,'Salida rápida')}/></Row>
   {extra.plans.map(plan=><View key={plan.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:10,gap:8}}>
    <Head p={p}>{plan.name}</Head><Hint p={p}>{plan.date} · {screenCore.planChoices(all,plan.offerIds,plan.date,today).length} de {plan.offerIds.length} disponibles</Hint>
    {screenCore.planChoices(all,plan.offerIds,plan.date,today).map(o=><RButton key={o.id} p={p} title={o.name+' · '+o.discount} onPress={()=>openOffer(o)}/>)}
    <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Editar" onPress={()=>edit(plan)}/><RButton p={p} title="Compartir" onPress={()=>Share.share({message:plan.name+' · '+plan.date+'\n'+screenCore.planChoices(all,plan.offerIds,plan.date,today).map(o=>o.name+' · '+o.discount+' · '+o.bank).join('\n')}).catch(()=>{})}/><RButton p={p} title="Eliminar" onPress={()=>Alert.alert('Eliminar plan',plan.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>patch(x=>({...x,plans:x.plans.filter(v=>v.id!==plan.id)}))}])}/></Row>
   </View>)}
   {editor&&<View style={{gap:10,borderTopWidth:1,borderColor:p.line,paddingTop:12}}><Head p={p}>Organizar plan</Head><Input p={p} label="Nombre" value={name} onChange={setName} maxLength={60}/><Input p={p} label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} maxLength={10}/><Hint p={p}>Elige beneficios confirmados para ese día. Los requisitos y cupos se verifican en la fuente.</Hint>{candidates.length?candidates.map(o=><Check key={o.id} p={p} label={o.name+' · '+o.discount} checked={chosen.includes(o.id)} onPress={()=>setChosen(v=>v.includes(o.id)?v.filter(x=>x!==o.id):[...v,o.id])}/>):<Hint p={p}>No hay favoritos disponibles para esta fecha.</Hint>}<RButton p={p} title="Guardar plan" primary onPress={savePlan}/><RButton p={p} title="Cancelar" onPress={()=>{setEditor(false);clearSeed()}}/></View>}
  </Panel>
  <Row style={{justifyContent:'space-between',marginTop:4}}><Head p={p}>Tu lista de beneficios</Head><Hint p={p}>{rows.length} beneficios</Hint></Row>
  <Panel p={p} style={{gap:12,padding:10}}>
   <Row style={{paddingHorizontal:10,minHeight:47}}><RefIcon name="search" color={p.muted} size={20}/><TextInput accessibilityLabel="Buscar favoritos" value={q} onChangeText={setQ} placeholder="Buscar beneficios" placeholderTextColor={p.muted} style={{flex:1,color:p.ink,fontSize:13.5}}/></Row>
   <Hint p={p}>Los favoritos incluyen beneficios vencidos o fuera del período seleccionado.</Hint>
   <Row style={{gap:1,borderRadius:13,backgroundColor:p.active,padding:3}}>{[['today','Hoy'],['week','Esta semana'],['month','Este mes'],['next','Próximos']].map(([v,t])=><Pressable key={v} onPress={()=>setPeriod(v)} accessibilityRole="button" accessibilityState={{selected:period===v}} style={{flex:1,borderRadius:10,backgroundColor:period===v?'#E8BC70':'transparent',alignItems:'center',paddingVertical:13}}><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:11.3,color:period===v?'#251A0A':p.muted,fontWeight:'700'}}>{t}</Text></Pressable>)}</Row>
   <Row style={{justifyContent:'space-between',gap:5}}><Check p={p} label={'Solo mis bancos ('+banks.length+')'} checked={only} onPress={()=>setOnly(!only)}/><Row style={{gap:5}}><RButton p={p} title={'Filtros'+(only||bank||cat||period!=='month'?' · activos':'')} icon="settings" onPress={()=>setFilters(!filters)}/><Pressable onPress={reset}><RText p={p} style={{fontSize:11,color:p.gold,fontWeight:'700'}}>Limpiar</RText></Pressable></Row></Row>
   {filters&&<><Choice p={p} label="Banco" options={[{id:'',label:'Todos'},...opts([...new Set(favs.map(o=>o.bank))])]} value={bank} onChange={setBank}/><Choice p={p} label="Rubro" options={[{id:'',label:'Todos'},...opts([...new Set(favs.map(o=>o.category))])]} value={cat} onChange={setCat}/></>}
  </Panel>
  {rows.length?rows.map(renderCoupon):<Panel p={p} style={{borderStyle:'dashed',alignItems:'center',paddingVertical:29,gap:14}}><RefIcon name="search" color={p.muted} size={33}/><Head p={p}>Sin beneficios para mostrar</Head><Hint p={p}>Prueba otro período, cambia los filtros o actualiza el catálogo.</Hint><RButton p={p} title="Restablecer filtros" onPress={reset}/></Panel>}
  {saved.length>favs.length&&<Hint p={p}>Algunos favoritos ya no están presentes en el catálogo local.</Hint>}
 </>
}
export function SavingsScreen({p,today,entries,setEntries,extra,patch,onJump}:{p:Palette;today:string;entries:Entry[];setEntries:React.Dispatch<React.SetStateAction<Entry[]>>;extra:Extra;patch:Patch;onJump:(y:number)=>void}){
 const [month,setMonth]=useState(today.slice(0,7)),[editor,setEditor]=useState<'purchase'|'budget'|null>(null),[simY,setSimY]=useState(0);
 const [name,setName]=useState(''),[date,setDate]=useState(today),[category,setCategory]=useState('Otros'),[paid,setPaid]=useState(''),[saved,setSaved]=useState(''),[budget,setBudget]=useState(''),[estimate,setEstimate]=useState<number|undefined>();
 const [kind,setKind]=useState('direct'),[amount,setAmount]=useState(''),[prior,setPrior]=useState('0'),[rate,setRate]=useState(''),[minimum,setMinimum]=useState(''),[mode,setMode]=useState('unknown'),[scope,setScope]=useState(''),[capPeriod,setCapPeriod]=useState(''),[cap,setCap]=useState(''),[confirm,setConfirm]=useState(false);
 const [result,setResult]=useState<ReturnType<typeof screenCore.smartDiscount69>|null>(null);
 const summary=screenCore.summarize(entries,extra.budgets,extra.incomes,month);
 const money=core.money;
 const begin=(est?:number,final?:number)=>{setName('');setDate(today);setCategory('Otros');setPaid(final===undefined?'':String(final));setSaved(est===undefined?'':String(est));setEstimate(est);setEditor('purchase');onJump(0)};
 const record=()=>{const x=screenCore.parseMoney(paid),y=screenCore.parseMoney(saved);if(!name.trim()||x===null||y===null||!screenCore.validDate(date)||date>today){Alert.alert('Revisa los datos','Confirma comercio, montos reales y fecha no futura.');return}setEntries(v=>[{id:id(),name:name.trim(),amount:y,paid:x,category,date,...(estimate===undefined?{}:{estimate})},...v]);setMonth(date.slice(0,7));setEditor(null);setEstimate(undefined)};
 const saveLimit=()=>{const v=screenCore.parseMoney(budget);if(v===null||v<=0){Alert.alert('Ingresa un límite superior a cero');return}patch(x=>({...x,budgets:[...x.budgets.filter(b=>b.month!==month||b.category!==category),{month,category,limit:v}]}));setEditor(null)};
 const simInput={kind,amount,prior,rate,minimum,capMode:mode,scope,period:capPeriod,cap,confirm};
 const validCalc=screenCore.smartDiscount69(simInput);
 const simKey=JSON.stringify(simInput);React.useEffect(()=>{setResult(null)},[simKey]);
 return <>
  <Panel p={p} style={{gap:15}}>
   <RText p={p} style={{fontSize:9.5,letterSpacing:2.3,fontWeight:'800',color:p.muted}}>MI AHORRO · REGISTRO REAL</RText>
   <Row style={{justifyContent:'space-between'}}><RButton p={p} title="Anterior" onPress={()=>setMonth(v=>screenCore.monthShift(v,-1))}/><RText p={p} style={{fontWeight:'700',fontSize:14.5}}>{monthLabel(month)}</RText>{month<today.slice(0,7)&&<RButton p={p} title="Siguiente" onPress={()=>setMonth(v=>screenCore.monthShift(v,1))}/>}</Row>
   <Row><View style={{flex:1,gap:4}}><RText p={p}>Ahorraste</RText><RText p={p} style={{fontSize:21,fontWeight:'800',color:p.gold}}>{money(summary.saved)}</RText></View><View style={{flex:1,gap:4}}><RText p={p}>Pagaste</RText><RText p={p} style={{fontSize:21,fontWeight:'800'}}>{money(summary.paid)}</RText></View></Row>
   {summary.missing>0&&<Hint p={p}>El gasto excluye registros anteriores sin monto pagado.</Hint>}
   <View style={{borderLeftColor:'#E8B751',borderLeftWidth:4,borderRadius:10,backgroundColor:p.active,padding:12,gap:4}}><RText p={p} style={{fontSize:14,fontWeight:'700'}}>Real vs. simulador</RText><RText p={p} style={{fontSize:12,lineHeight:18}}>{summary.count?('Ahorraste '+money(summary.paired)+' de '+money(summary.estimate)+' estimados en '+summary.count+' compras.'): 'Simula una compra y toca «Marcar como usado» para comparar el ahorro real.'}</RText></View>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><Head p={p}>Presupuesto por rubro</Head></View><RButton p={p} title="Definir límite" onPress={()=>{setCategory('Otros');setBudget('');setEditor('budget')}}/></Row>
   <Hint p={p}>El límite mensual se aplica a lo que pagaste. El ahorro ya está descontado.</Hint>
   {summary.groups.length?summary.groups.map(g=><View key={g.category} style={{gap:5}}><Row style={{justifyContent:'space-between'}}><RText p={p} style={{fontWeight:'600'}}>{g.category}</RText><RText p={p}>{money(g.paid)}{g.limit?' / '+money(g.limit):''}</RText></Row>{g.limit&&<View style={{height:7,borderRadius:5,backgroundColor:p.bg,overflow:'hidden'}}><View style={{width:(Math.min(100,g.paid/g.limit*100)+'%') as `${number}%`,height:7,backgroundColor:g.paid>g.limit?'#EA886A':p.gold}}/></View>}</View>):<RText p={p} style={{fontSize:14}}>Aún no hay compras ni límites este mes.</RText>}
   <Row style={{justifyContent:'space-between'}}><RButton p={p} primary title="Registrar compra" onPress={()=>begin()}/><RButton p={p} title="Ir al simulador" onPress={()=>onJump(simY)}/></Row>
   <Hint p={p}>Compras, límites y planes se guardan solo en este dispositivo.</Hint>
   {!!editor&&<View style={{borderTopWidth:1,borderColor:p.line,paddingTop:10,gap:10}}><Head p={p}>{editor==='budget'?'Definir límite':'Registrar compra real'}</Head>{editor==='purchase'&&<><Input p={p} label="Comercio o descripción" value={name} onChange={setName} maxLength={100}/><Input p={p} label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} maxLength={10}/><Input p={p} label="Total pagado ($)" value={paid} onChange={setPaid} numeric/><Input p={p} label="Ahorro real ($)" value={saved} onChange={setSaved} numeric/>{estimate!==undefined&&<Hint p={p}>Estimación previa: {money(estimate)}. Corrige los montos antes de registrar.</Hint>}</>}
    <Choice p={p} label="Rubro" options={opts(screenCore.CATEGORIES)} value={category} onChange={setCategory}/>
    {editor==='budget'&&<Input p={p} label="Límite mensual ($)" value={budget} onChange={setBudget} numeric/>}
    <RButton p={p} title="Guardar" primary onPress={editor==='budget'?saveLimit:record}/><RButton p={p} title="Cancelar" onPress={()=>setEditor(null)}/></View>}
  </Panel>
  <View onLayout={e=>setSimY(e.nativeEvent.layout.y)}>
   <Panel p={p} style={{gap:13}}><View style={{gap:3}}><RText p={p} style={{fontSize:9.5,letterSpacing:2.3,fontWeight:'800',color:p.muted}}>SMART DISCOUNTS · 7.0</RText><Head p={p}>Simula descuentos y condiciones</Head></View>
    <Hint p={p}>Simulación manual, no certifica elegibilidad ni disponibilidad. Ingresa solo productos elegibles, sin envío ni cargos excluidos. Solo se guarda la compra si confirmas el registro.</Hint>
    <Choice p={p} label="Tipo de descuento" options={[{id:'direct',label:'Directo'},{id:'additional',label:'Adicional sobre subtotal rebajado'}]} value={kind} onChange={setKind}/>
    <Input p={p} label="Monto original elegible ($)" value={amount} onChange={setAmount} numeric/>{kind==='additional'&&<Input p={p} label="Rebaja anterior ($)" value={prior} onChange={setPrior} numeric/>}
    <Input p={p} label="Descuento nuevo (%)" value={rate} onChange={setRate} numeric/>
    <Input p={p} label="Compra mínima aplicable ($)" value={minimum} onChange={setMinimum} numeric placeholder="0 solo si no hay mínimo"/>
    <Choice p={p} label="Tope" options={[{id:'unknown',label:'No confirmado'},{id:'confirmed',label:'Tope o saldo restante confirmado'},{id:'unlimited',label:'Sin tope, confirmado en la fuente'}]} value={mode} onChange={setMode}/>
    {mode==='confirmed'&&<><Choice p={p} label="El tope se aplica por" options={[{id:'',label:'Sin confirmar'},{id:'transaction',label:'Transacción'},{id:'mesa',label:'Mesa completa'},{id:'account',label:'Cuenta'},{id:'card',label:'Tarjeta'},{id:'holder',label:'Titular'}]} value={scope} onChange={setScope}/><Choice p={p} label="Período del tope" options={[{id:'',label:'Sin confirmar'},{id:'purchase',label:'Compra'},{id:'daily',label:'Día'},{id:'weekly',label:'Semana'},{id:'monthly',label:'Mes'},{id:'campaign',label:'Campaña'}]} value={capPeriod} onChange={setCapPeriod}/><Input p={p} label="Tope o saldo disponible ($)" value={cap} onChange={setCap} numeric/></>}
    <Check p={p} checked={confirm} onPress={()=>setConfirm(!confirm)} label="Confirmé tarjeta, canal, vigencia, cupos y condiciones oficiales."/>
    <RButton p={p} primary title="Simular descuento" onPress={()=>setResult(validCalc)}/>
    {result&&('reason' in result?<Hint p={p}>{result.reason}</Hint>:<><Row style={{justifyContent:'space-between'}}><View><Hint p={p}>Ahorro estimado</Hint><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.gold}}>{money(result.totalSaving)}</RText></View><View><Hint p={p}>Pagarías</Hint><RText p={p} style={{fontSize:24,fontWeight:'800'}}>{money(result.final)}</RText></View></Row><RButton p={p} title="Marcar como usado" onPress={()=>begin(result.totalSaving,result.final)}/></>)}
   </Panel>
  </View>
  <Panel p={p}><Head p={p}>Historial de compras</Head>{entries.filter(e=>e.date.slice(0,7)===month).length?entries.filter(e=>e.date.slice(0,7)===month).map(e=><Row key={e.id}><View style={{flex:1}}><RText p={p}>{e.name}</RText><Hint p={p}>{e.date}{e.paid===undefined?' · Sin monto pagado':' · Pagaste '+money(e.paid)}</Hint></View><RText p={p} style={{color:p.gold}}>{money(e.amount)}</RText><Pressable onPress={()=>Alert.alert('Eliminar compra',e.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>setEntries(v=>v.filter(x=>x.id!==e.id))}])}><RText p={p} style={{color:p.muted}}>Quitar</RText></Pressable></Row>):<Hint p={p}>Todavía no hay compras registradas este mes.</Hint>}</Panel>
 </>
}
function Disclosure({p,title,children,sub}:{p:Palette;title:string;children:React.ReactNode;sub?:string}){
 const [open,setOpen]=useState(false);
 return <View style={{gap:12}}><Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)} style={ui.row}><View style={{flex:1}}><RText p={p} style={{fontSize:14,fontWeight:'700'}}>{sub?'':open?'▾ ':'▸ '}{title}</RText>{sub&&<Hint p={p}>{sub}</Hint>}</View>{sub&&<RefIcon name={open?'down':'right'} color={p.ink} size={18}/>}</Pressable>{open&&children}</View>;
}
export function AccountScreen({p,today,entries,extra,patch,theme,setTheme,goSavings,build,subscriptions,updateSubscriptions,goBenefits}:{p:Palette;today:string;entries:Entry[];extra:Extra;patch:Patch;theme:'dark'|'light'|'system';setTheme:(v:'dark'|'light'|'system')=>void;goSavings:()=>void;build:string;subscriptions:Subscriptions;updateSubscriptions:(f:(value:Subscriptions)=>Subscriptions)=>void;goBenefits:()=>void}){
 const [name,setName]=useState(extra.name),[feedback,setFeedback]=useState(false),[beta,setBeta]=useState(false),[income,setIncome]=useState(''),[incomeName,setIncomeName]=useState('');
 const summary=screenCore.summarize(entries,extra.budgets,extra.incomes,today.slice(0,7));
 const divide=<View style={{height:1,backgroundColor:p.line}}/>;
 return <>
  <Panel p={p} style={{gap:13}}>
   <Row style={{gap:11}}><View style={{width:52,height:52,borderRadius:26,backgroundColor:'#FFDE7B',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:22,fontWeight:'800',color:'#332305'}}>{extra.name.trim().slice(0,1).toUpperCase()||'?'}</Text></View><View style={{flex:1,gap:5}}><RText p={p} style={{fontSize:20,fontWeight:'800'}}>{extra.name||'Tu perfil'}</RText><Hint p={p}>Personas Free · local</Hint></View><RButton p={p} title="Empresas →" onPress={()=>web('?empresas')}/></Row>
   {divide}<Disclosure p={p} title="Editar perfil"><Input p={p} label="Nombre" value={name} onChange={setName} maxLength={60}/><RButton p={p} primary title="Guardar perfil" onPress={()=>patch(x=>({...x,name:name.trim()}))}/></Disclosure>
   {divide}<Row style={{gap:10}}><RButton p={p} title="Críticas y mejoras" style={{flex:1}} onPress={()=>setFeedback(!feedback)}/><RButton p={p} title="Conocer la beta" style={{flex:1}} onPress={()=>setBeta(!beta)}/></Row>
   {feedback&&<><Hint p={p}>Tu opinión se guarda como borrador local. Puedes compartirla manualmente; todavía no se envía al equipo de SaleGo.</Hint><Input p={p} label="Tu sugerencia" value={extra.feedback} onChange={v=>patch(x=>({...x,feedback:v}))} maxLength={800}/><RButton p={p} title="Compartir borrador" onPress={()=>extra.feedback.trim()?Share.share({message:extra.feedback}).catch(()=>{}):Alert.alert('Escribe tu sugerencia')}/></>}
   {beta&&<><Hint p={p}>Beta móvil de SaleGo: catálogo local, preferencias, favoritos y simulación de ahorro. La cuenta y el piloto web requieren acceso independiente.</Hint><RButton p={p} title="Abrir beta web" onPress={()=>web()}/></>}
   {divide}<Disclosure p={p} title="Privacidad y sesión"><Hint p={p}>Sin sesión vinculada. Los datos están en este dispositivo y no se guardan en Firebase. No se solicitan números de tarjeta ni claves.</Hint><Row style={{flexWrap:'wrap'}}>{(['dark','light','system'] as const).map(v=><RButton key={v} p={p} title={v==='dark'?'Oscuro':v==='light'?'Claro':'Sistema'} active={theme===v} onPress={()=>setTheme(v)}/>)}</Row><Hint p={p}>Catálogo web {build}</Hint></Disclosure>
  </Panel>
  <Panel p={p}><Head p={p}>Mis beneficios</Head><Hint p={p}>Consulta los descuentos y ventajas de las tarjetas que guardaste.</Hint><RButton p={p} title="Ver mis beneficios" onPress={goBenefits}/></Panel>
  <SubscriptionPanel p={p} today={today} subscriptions={subscriptions} update={updateSubscriptions} openWeb={()=>web()}/>
  <Panel p={p} style={{paddingVertical:18}}><Disclosure p={p} title="Resumen financiero" sub="Ingresos, gastos y ahorros">
   <Row style={{justifyContent:'space-between'}}><Hint p={p}>Ingresos</Hint><RText p={p}>{core.money(summary.income)}</RText></Row><Row style={{justifyContent:'space-between'}}><Hint p={p}>Pagos registrados</Hint><RText p={p}>{core.money(summary.paid)}</RText></Row><Row style={{justifyContent:'space-between'}}><Hint p={p}>Ahorros</Hint><RText p={p} style={{color:p.gold}}>{core.money(summary.saved)}</RText></Row><Row style={{justifyContent:'space-between'}}><Hint p={p}>Saldo de registros</Hint><RText p={p}>{core.money(summary.balance)}</RText></Row>{summary.missing>0&&<Hint p={p}>Faltan montos pagados en registros anteriores.</Hint>}
   <Input p={p} label="Descripción del ingreso" value={incomeName} onChange={setIncomeName}/><Input p={p} label="Monto ($)" value={income} onChange={setIncome} numeric/><RButton p={p} title="Registrar ingreso" onPress={()=>{const amount=screenCore.parseMoney(income);if(!amount||!incomeName.trim()){Alert.alert('Completa descripción y monto');return}patch(x=>({...x,incomes:[{id:id(),name:incomeName.trim(),amount,date:today},...x.incomes]}));setIncome('');setIncomeName('')}}/><RButton p={p} title="Ver mi ahorro" onPress={goSavings}/>
  </Disclosure></Panel>
  <Panel p={p} style={{paddingVertical:20}}><Disclosure p={p} title="Intereses y presupuesto"><Hint p={p}>Selecciona los rubros que te interesan.</Hint><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{screenCore.CATEGORIES.map(v=><RButton key={v} p={p} title={v} active={extra.interests.includes(v)} onPress={()=>patch(x=>({...x,interests:x.interests.includes(v)?x.interests.filter(i=>i!==v):[...x.interests,v]}))}/>)}</View><RButton p={p} title="Definir presupuesto" onPress={goSavings}/></Disclosure></Panel>
 </>
}
