import React,{useState} from 'react';
import {Linking,Pressable,Share,Text,TextInput,View} from 'react-native';
import {Alert} from './alert';
import {Columns,Grid} from './layout';
import {core,Benefit} from './types';
import {wallet,WalletCard,programs,programCampaigns,publishedConvenios} from './wallet-types';
import {Extra,Entry,Plan,screenCore} from './screens-types';
import SubscriptionPanel from './SubscriptionPanel';
import {store} from './build-mode';
import {LegalRow} from './LegalTexts';
import AccountAccess from './AccountAccess';
import type {Audience} from './onboarding-types';
import BusinessAccount from './BusinessAccount';
import type {BusinessWorkspace} from './business-types';
import type {AuthProfile} from './auth-types';
import {ThemeId,themeCore} from './theme-types';
import {Subscriptions,subscriptionCore} from './subscription-types';
import {experience,OfferContext} from './experience-types';
import type {PlanSeed} from './discovery-types';
import type {FavoriteView} from './daily-types';
import MemberBenefitCard from './MemberBenefitCard';
import {Palette,RefIcon,RText,Head,Hint,Row,Panel,RButton,Input,Choice,ui,Segments,NavigationRow} from './ReferenceUI';
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
const monthLabel=(m:string)=>new Date(m+'-01T12:00:00Z').toLocaleDateString('es-CL',{month:'long',year:'numeric',timeZone:'UTC'});
const opts=(a:string[])=>a.map(v=>({id:v,label:v}));
type Patch=(f:(x:Extra)=>Extra)=>void;
const baseSite='https://salego-empresas-beta.matiasmonza-m21.workers.dev/';
const web=(suffix='')=>Linking.openURL(baseSite+suffix).catch(()=>Alert.alert('No se pudo abrir la beta web'));
function Check({p,checked,onPress,label}:{p:Palette;checked:boolean;onPress:()=>void;label:string}){
 return <Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={onPress} style={[ui.row,{flexShrink:1,minHeight:44}]}>
  <View style={{width:17,height:17,borderRadius:6,borderWidth:1,borderColor:checked?p.gold:p.line,backgroundColor:checked?p.gold:p.bg,alignItems:'center',justifyContent:'center'}}>{checked&&<RefIcon name="check" color={p.onAccent} size={15}/>}</View><RText p={p} style={{fontSize:13,flexShrink:1}}>{label}</RText>
 </Pressable>
}
export function FavoritesScreen({p,all,saved,banks,cards,today,extra,patch,renderCoupon,seed,clearSeed,openOffer,memberSaved,toggleMember,goDiscover,goBenefits,goAgenda,initialView='bank'}:{initialView?:FavoriteView;p:Palette;all:Benefit[];saved:string[];banks:string[];cards:WalletCard[];today:string;extra:Extra;patch:Patch;renderCoupon:(o:Benefit)=>React.ReactNode;seed:PlanSeed|null;clearSeed:()=>void;openOffer:(o:Benefit,date?:string)=>void;goAgenda:()=>void;memberSaved:string[];toggleMember:(id:string)=>void;goDiscover:()=>void;goBenefits:()=>void}){
 const [q,setQ]=useState(''),[period,setPeriod]=useState('all'),[only,setOnly]=useState(false),[filters,setFilters]=useState(false),[bank,setBank]=useState(''),[cat,setCat]=useState('');
 const [view,setView]=useState<string>(seed?'plans':initialView),[limit,setLimit]=useState(15);
 const [editor,setEditor]=useState(!!seed),[editing,setEditing]=useState(''),[name,setName]=useState(seed?all.find(o=>o.id===seed.offerId)?.name.trim().slice(0,60)||'':''),[date,setDate]=useState(seed?.date||today),[chosen,setChosen]=useState<string[]>(seed?[seed.offerId]:[]);
 const reset=()=>{setQ('');setPeriod('all');setOnly(false);setBank('');setCat('');setFilters(false)};
 const favs=all.filter(o=>saved.includes(o.id));
 const rows=experience.favoriteView(favs.filter(o=>core.norm(q).split(/\s+/).filter(Boolean).every(token=>core.norm([o.name,o.bank,o.category,o.discount,o.card].join(' ')).includes(token))&&(!only||wallet.matchesWallet(o,banks,cards))&&(!bank||o.bank===bank)&&(!cat||o.category===cat)),period,today);
 const memberships=experience.memberFavorites(memberSaved,programs,programCampaigns,publishedConvenios,today);
 const memberKind=view==='municipal'?'municipal':'telefonia';
 const memberLive=memberships.live.filter(x=>x.program.kind===memberKind),memberArchived=memberships.archived.filter(x=>x.kind===memberKind);
 React.useEffect(()=>setLimit(15),[q,period,only,bank,cat,view]);
 const edit=(plan?:Plan,preset='')=>{setEditing(plan?.id||'');setName(plan?.name||preset);setDate(plan?.date||today);setChosen(plan?.offerIds||[]);setEditor(true)};
 const candidates=screenCore.planChoices(all,[...new Set([...saved,...chosen])],date,today);
 const savePlan=()=>{
  if(!name.trim()||!screenCore.validDate(date)||date<today){Alert.alert('Revisa el nombre y la fecha','Usa AAAA-MM-DD y una fecha desde hoy.');return}
  const offerIds=candidates.filter(o=>chosen.includes(o.id)).map(o=>o.id);
  if(!offerIds.length){Alert.alert('Agrega beneficios con fecha confirmada','Selecciona al menos una ficha con calendario respaldado para la fecha.');return}
  patch(x=>({...x,plans:[...x.plans.filter(v=>v.id!==editing),{id:editing||id(),name:name.trim().slice(0,60),date,offerIds}]}));setEditor(false);clearSeed();
 };
 return <>
  <Segments p={p} value={view} options={[{id:'bank',label:'Bancos ('+favs.length+')'},{id:'municipal',label:'Vecinales'},{id:'telefonia',label:'Telefonía'},{id:'plans',label:'Mis planes'}]} onChange={setView}/>
  {view==='plans'&&<Panel p={p} style={{gap:14}}>
   <Row style={{justifyContent:'space-between'}}><Head p={p}>Mis planes</Head><RButton p={p} title="Crear plan" primary onPress={()=>edit()}/></Row>
   <Hint p={p}>Agrupa favoritos por ocasión o agrega beneficios desde su ficha. Revisa las condiciones antes de pagar.</Hint>
   <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Reposición mensual" onPress={()=>edit(undefined,'Reposición mensual')}/><RButton p={p} title="Salida rápida" onPress={()=>edit(undefined,'Salida rápida')}/></Row>
   {!extra.plans.length&&!editor&&<Hint p={p}>Todavía no tienes planes. Crea uno con tus favoritos bancarios.</Hint>}
   {extra.plans.map(plan=><View key={plan.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:10,gap:8}}>
    <Head p={p}>{plan.name}</Head><Hint p={p}>{plan.date} · {screenCore.planChoices(all,plan.offerIds,plan.date,today).length} de {plan.offerIds.length} con calendario confirmado</Hint>
    {screenCore.planChoices(all,plan.offerIds,plan.date,today).map(o=><RButton key={o.id} p={p} title={o.name+' · '+o.discount} onPress={()=>openOffer(o,plan.date)}/>)}
    <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Editar" onPress={()=>edit(plan)}/><RButton p={p} title="Compartir" onPress={()=>Share.share({message:plan.name+' · '+plan.date+'\n'+screenCore.planChoices(all,plan.offerIds,plan.date,today).map(o=>o.name+' · '+o.discount+' · '+o.bank).join('\n')}).catch(()=>{})}/><RButton p={p} title="Eliminar" onPress={()=>Alert.alert('Eliminar plan',plan.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>patch(x=>({...x,plans:x.plans.filter(v=>v.id!==plan.id)}))}])}/></Row>
   </View>)}
   {editor&&<View style={{gap:10,borderTopWidth:1,borderColor:p.line,paddingTop:12}}><Head p={p}>Organizar plan</Head><Input p={p} label="Nombre" value={name} onChange={setName} maxLength={60}/><Input p={p} label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} maxLength={10}/><Hint p={p}>Elige beneficios confirmados para ese día. Los requisitos y cupos se verifican en la fuente.</Hint>{candidates.length?candidates.map(o=><Check key={o.id} p={p} label={o.name+' · '+o.discount} checked={chosen.includes(o.id)} onPress={()=>setChosen(v=>v.includes(o.id)?v.filter(x=>x!==o.id):[...v,o.id])}/>):<Hint p={p}>No hay favoritos disponibles para esta fecha.</Hint>}<RButton p={p} title="Guardar plan" primary onPress={savePlan}/><RButton p={p} title="Cancelar" onPress={()=>{setEditor(false);clearSeed()}}/></View>}
  </Panel>}
  {(view==='municipal'||view==='telefonia')&&<>
   {memberLive.map(({program,item})=>{const k=experience.memberKey(program.id,item.id);return <MemberBenefitCard p={p} day={today} key={k} program={program} item={item} saved onSave={()=>toggleMember(k)}/>})}
   {!!memberArchived.length&&<Panel p={p}><Head p={p}>Por verificar</Head><Hint p={p}>Estas fichas guardadas ya no tienen una revisión reciente o publicada.</Hint>{memberArchived.map(item=><Row key={item.key}><View style={{flex:1}}><RText p={p}>{item.name}</RText><Hint p={p}>{item.provider}</Hint></View><RButton p={p} title="Quitar" onPress={()=>toggleMember(item.key)}/></Row>)}</Panel>}
   {!memberLive.length&&!memberArchived.length&&<Panel p={p}><Head p={p}>Guarda tus convenios favoritos</Head><Hint p={p}>{view==='municipal'?'Toca el corazón de una ficha vecinal.':'Toca el corazón de una ficha de telecomunicaciones.'}</Hint><RButton p={p} title="Ver mis beneficios" primary onPress={goBenefits}/></Panel>}
  </>}
  {view==='bank'&&!favs.length&&<Panel p={p} style={{borderStyle:'dashed',alignItems:'center',paddingVertical:29,gap:14}}><RefIcon name="heart" color={p.gold} size={33}/><Head p={p}>Aún no tienes favoritos</Head><RText p={p} style={{fontSize:13,lineHeight:19,color:p.muted,textAlign:'center'}}>Toca el corazón en un descuento para guardarlo aquí.</RText><RButton p={p} title="Explorar beneficios" primary onPress={goDiscover}/></Panel>}
  {view==='bank'&&favs.length>0&&<>
  <RButton p={p} title="Agenda de mis favoritos" icon="calendar" onPress={goAgenda}/>
  <Row style={{justifyContent:'space-between',marginTop:4}}><Head p={p}>Tu lista de beneficios</Head><Hint p={p}>{rows.length} {rows.length===1?'beneficio':'beneficios'}</Hint></Row>
  <Panel p={p} style={{gap:12,padding:10}}>
   <Row style={{paddingHorizontal:10,minHeight:47}}><RefIcon name="search" color={p.muted} size={20}/><TextInput accessibilityLabel="Buscar favoritos" value={q} onChangeText={setQ} placeholder="Buscar beneficios" placeholderTextColor={p.muted} style={{flex:1,color:p.ink,fontSize:13.5}}/></Row>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{[['all','Todos'],['today','Hoy'],['week','7 días'],['month','Este mes'],['archived','Por verificar']].map(([v,t])=><RButton key={v} p={p} title={t} active={period===v} onPress={()=>setPeriod(v)}/>)}</View>
   <Hint p={p}>Los períodos muestran días de calendario confirmados; «Todos» conserva también fichas por verificar.</Hint>
   <Row style={{justifyContent:'space-between',gap:5,flexWrap:'wrap'}}><Check p={p} label={'Solo mis bancos ('+banks.length+')'} checked={only} onPress={()=>setOnly(!only)}/><Row style={{gap:5}}><RButton p={p} title={'Filtros'+(only||bank||cat||period!=='all'?' · activos':'')} icon="filter" onPress={()=>setFilters(!filters)}/><Pressable onPress={reset}><RText p={p} style={{fontSize:13,color:p.gold,fontWeight:'700'}}>Limpiar</RText></Pressable></Row></Row>
   {filters&&<><Choice p={p} label="Banco" options={[{id:'',label:'Todos'},...opts([...new Set(favs.map(o=>o.bank))])]} value={bank} onChange={setBank}/><Choice p={p} label="Rubro" options={[{id:'',label:'Todos'},...opts([...new Set(favs.map(o=>o.category))])]} value={cat} onChange={setCat}/></>}
  </Panel>
  {rows.length?<Grid>{rows.slice(0,limit).map(renderCoupon)}</Grid>:<Panel p={p} style={{borderStyle:'dashed',alignItems:'center',paddingVertical:29,gap:14}}><RefIcon name="search" color={p.muted} size={33}/><Head p={p}>Sin beneficios para mostrar</Head><Hint p={p}>Prueba otro período o cambia los filtros.</Hint><RButton p={p} title="Restablecer filtros" primary onPress={reset}/></Panel>}
  {rows.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+15)}/>}
  </>}
  {saved.length>favs.length&&<Hint p={p}>Algunos favoritos ya no están presentes en el catálogo local.</Hint>}
 </>
}
export function SavingsScreen({initialMonth,importLink,p,today,entries,setEntries,extra,patch,onJump,seed,startPurchase,openOffer,all,goalCard,weeklyLink,assistantLink}:{initialMonth?:string;importLink?:React.ReactNode;assistantLink?:React.ReactNode;weeklyLink?:React.ReactNode;goalCard?:React.ReactNode;p:Palette;today:string;entries:Entry[];startPurchase?:boolean;setEntries:React.Dispatch<React.SetStateAction<Entry[]>>;extra:Extra;patch:Patch;onJump:(y:number)=>void;seed:OfferContext|null;openOffer:(o:Benefit)=>void;all:Benefit[]}){
 const [view,setView]=useState(seed?.mode==='simulate'?'simulator':'summary');
 const [context,setContext]=useState<OfferContext|null>(seed);
 const [month,setMonth]=useState(initialMonth||today.slice(0,7)),[historyLimit,setHistoryLimit]=useState(20),[incomeLimit,setIncomeLimit]=useState(20),[editor,setEditor]=useState<'purchase'|'budget'|'income'|null>(seed?.mode==='purchase'||startPurchase?'purchase':null);
 const [name,setName]=useState(seed?.mode==='purchase'?seed.name:''),[date,setDate]=useState(today),[category,setCategory]=useState(seed?.category||'Otros'),[paid,setPaid]=useState(''),[saved,setSaved]=useState(''),[budget,setBudget]=useState(''),[estimate,setEstimate]=useState<number|undefined>();
 const [editingEntryId,setEditingEntryId]=useState('');
 const [suggestedPaid,setSuggestedPaid]=useState<number|undefined>(),[income,setIncome]=useState(''),[incomeName,setIncomeName]=useState('');
 const [kind,setKind]=useState('direct'),[amount,setAmount]=useState(''),[prior,setPrior]=useState('0'),[rate,setRate]=useState(seed?.mode==='simulate'?seed.rate:''),[minimum,setMinimum]=useState(''),[mode,setMode]=useState('unknown'),[scope,setScope]=useState(''),[capPeriod,setCapPeriod]=useState(''),[cap,setCap]=useState(''),[confirm,setConfirm]=useState(false);
 const [result,setResult]=useState<ReturnType<typeof screenCore.smartDiscount69>|null>(null);
 const summary=screenCore.summarize(entries,extra.budgets,extra.incomes,month);
 const recent=(a:{date:string},b:{date:string})=>b.date.localeCompare(a.date);
 const monthEntries=entries.filter(e=>e.date.slice(0,7)===month).sort(recent),monthIncomes=extra.incomes.filter(x=>x.date.slice(0,7)===month).sort(recent);
 React.useEffect(()=>{setHistoryLimit(20);setIncomeLimit(20)},[month]);
 const money=core.money;
 const begin=(est?:number,final?:number,fromOffer=false)=>{setEditingEntryId('');if(!fromOffer)setContext(null);setName(fromOffer?context?.name||'':'');setDate(today);setCategory(fromOffer?context?.category||'Otros':'Otros');setPaid('');setSaved('');setEstimate(est);setSuggestedPaid(final);setView('summary');setEditor('purchase');onJump(0)};
 const editPurchase=(entry:Entry)=>{setContext(null);setEditingEntryId(entry.id);setName(entry.name);setDate(entry.date);setCategory(screenCore.bucket(entry.category||'Otros'));setPaid(entry.paid===undefined?'':String(entry.paid));setSaved(String(entry.amount));setEstimate(entry.estimate);setSuggestedPaid(undefined);setView('summary');setEditor('purchase');onJump(0)};
 const record=()=>{
  const input={name,date,paid,saved,category};
  const previous=editingEntryId?entries.find(e=>e.id===editingEntryId):undefined;
  const entry=editingEntryId?(previous?screenCore.revisePurchase(previous,input,today):null):screenCore.purchaseEntry({...input,estimate,offerId:context?.offerId},id(),today);
  if(!entry){Alert.alert('Revisa los datos','Confirma comercio, montos reales y fecha no futura.');return}
  setEntries(v=>editingEntryId?v.map(e=>e.id===editingEntryId?entry:e):[entry,...v]);setMonth(date.slice(0,7));setEditor(null);setEditingEntryId('');setEstimate(undefined);setSuggestedPaid(undefined);setContext(null)
 };
 const addIncome=()=>{const value=screenCore.parseMoney(income);if(!value||!incomeName.trim()||!screenCore.validDate(date)||date>today){Alert.alert('Revisa descripción, monto y fecha');return}patch(x=>({...x,incomes:[{id:id(),name:incomeName.trim().slice(0,100),amount:value,date},...x.incomes]}));setMonth(date.slice(0,7));setEditor(null);setIncome('');setIncomeName('')};
 const saveLimit=()=>{const v=screenCore.parseMoney(budget);if(v===null||v<=0){Alert.alert('Ingresa un límite superior a cero');return}patch(x=>({...x,budgets:[...x.budgets.filter(b=>b.month!==month||b.category!==category),{month,category,limit:v}]}));setEditor(null)};
 const simInput={kind,amount,prior,rate,minimum,capMode:mode,scope,period:capPeriod,cap,confirm};
 const linkedOffer=context?.mode==='simulate'?all.find(o=>o.id===context.offerId):undefined;
 const staleSource=context?.mode==='simulate'&&(!linkedOffer||!core.eligible(linkedOffer,today));
 const validCalc=staleSource?{reason:'La ficha de origen requiere revisión. Quita el origen para realizar una simulación manual con condiciones confirmadas.'}:screenCore.smartDiscount69(simInput);
 const simKey=JSON.stringify([simInput,staleSource]);React.useEffect(()=>{setResult(null)},[simKey]);
 React.useEffect(()=>setConfirm(false),[kind,amount,prior,rate,minimum,mode,scope,capPeriod,cap]);
 return <>
  <Segments p={p} value={view} options={[{id:'summary',label:'Mi registro'},{id:'simulator',label:'Simulador'}]} onChange={v=>{if(v==='simulator'&&context?.mode==='purchase'){setContext(null);setRate('');setConfirm(false)}setView(v);onJump(0)}}/>
  {view==='summary'&&<>
  <Columns left={<>
   {!!editor&&<Panel p={p} style={{gap:12,borderColor:p.gold}}><Head p={p}>{editor==='budget'?'Definir límite':editor==='income'?'Registrar ingreso':editingEntryId?'Editar compra real':'Registrar compra real'}</Head>{editor==='purchase'&&<>{context&&<Hint p={p}>Beneficio de origen: {context.name} · {context.bank}. Completa los montos reales; no se presupone el descuento.</Hint>}{editingEntryId&&<Hint p={p}>Corrige los montos de esta compra. Al guardar, se actualiza el mismo registro y se conserva su origen.</Hint>}<Input p={p} label="Comercio o descripción" value={name} onChange={setName} maxLength={100}/><Input p={p} label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} maxLength={10}/><Input p={p} label="Total pagado ($)" value={paid} onChange={setPaid} numeric/><Input p={p} label="Ahorro real ($)" value={saved} onChange={setSaved} numeric/>{estimate!==undefined&&<Hint p={p}>Estimación previa: {money(estimate)} de ahorro{suggestedPaid!==undefined?' · '+money(suggestedPaid)+' a pagar':''}. Ingresa los montos reales de tu compra.</Hint>}</>}
    {editor==='income'?<><Input p={p} label="Descripción del ingreso" value={incomeName} onChange={setIncomeName} maxLength={100}/><Input p={p} label="Monto ($)" value={income} onChange={setIncome} numeric/><Input p={p} label="Fecha (AAAA-MM-DD)" value={date} onChange={setDate} maxLength={10}/></>:<Choice p={p} label="Rubro" options={opts(screenCore.CATEGORIES)} value={category} onChange={setCategory}/>}
    {editor==='budget'&&<><Hint p={p}>{monthLabel(month)}</Hint><Input p={p} label="Límite mensual ($)" value={budget} onChange={setBudget} numeric/></>}
    <RButton p={p} title="Guardar" primary onPress={editor==='budget'?saveLimit:editor==='income'?addIncome:record}/><RButton p={p} title="Cancelar" onPress={()=>{setEditor(null);setContext(null);setEditingEntryId('');setEstimate(undefined);setSuggestedPaid(undefined)}}/></Panel>}
  {!editor&&importLink}
  {!editor&&assistantLink}
  {!editor&&weeklyLink}
  {!editor&&goalCard}
  </>} right={<>
  <Panel p={p} style={{gap:15}}>
   <Head p={p}>Tu mes</Head>
   <Row style={{justifyContent:'space-between'}}><RButton p={p} title="Anterior" onPress={()=>setMonth(v=>screenCore.monthShift(v,-1))}/><RText p={p} style={{fontWeight:'700',fontSize:14.5}}>{monthLabel(month)}</RText>{month<today.slice(0,7)&&<RButton p={p} title="Siguiente" onPress={()=>setMonth(v=>screenCore.monthShift(v,1))}/>}</Row>
   <Row><View style={{flex:1,gap:4}}><Hint p={p}>Ahorro registrado</Hint><RText p={p} style={{fontSize:27,fontWeight:'800',color:p.gold}}>{money(summary.saved)}</RText></View><View style={{flex:1,gap:4}}><Hint p={p}>Pagos registrados</Hint><RText p={p} style={{fontSize:21,fontWeight:'800'}}>{money(summary.paid)}</RText></View></Row>
   <Row><View style={{flex:1,gap:4}}><Hint p={p}>Ingresos registrados</Hint><Head p={p}>{money(summary.income)}</Head></View><View style={{flex:1,gap:4}}><Hint p={p}>Saldo de registros</Hint><Head p={p}>{money(summary.balance)}</Head></View></Row>
   <Hint p={p}>Suma lo que anotas y las cartolas que subes. No es tu saldo bancario.</Hint>
   {summary.missing>0&&<Hint p={p}>El gasto excluye registros anteriores sin monto pagado.</Hint>}
   <View style={{borderLeftColor:p.gold,borderLeftWidth:4,borderRadius:10,backgroundColor:p.active,padding:12,gap:4}}><RText p={p} style={{fontSize:14,fontWeight:'700'}}>Real vs. simulador</RText><RText p={p} style={{fontSize:12,lineHeight:18}}>{summary.count?('Ahorraste '+money(summary.paired)+' de '+money(summary.estimate)+' estimados en '+summary.count+' compras.'): 'Simula una compra y registra los montos reales para comparar.'}</RText></View>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><Head p={p}>Presupuesto por rubro</Head></View><RButton p={p} title="Definir límite" onPress={()=>{setContext(null);setEditingEntryId('');setEstimate(undefined);setCategory('Otros');setBudget('');setEditor('budget');onJump(0)}}/></Row>
   <Hint p={p}>El límite mensual se aplica a lo que pagaste. El ahorro ya está descontado.</Hint>
   {summary.groups.length?summary.groups.map(g=><View key={g.category} style={{gap:5}}><Row style={{justifyContent:'space-between'}}><RText p={p} style={{fontWeight:'600'}}>{g.category}</RText><RText p={p}>{money(g.paid)}{g.limit?' / '+money(g.limit):''}</RText></Row>{g.limit&&<View style={{height:7,borderRadius:5,backgroundColor:p.bg,overflow:'hidden'}}><View style={{width:(Math.min(100,g.paid/g.limit*100)+'%') as `${number}%`,height:7,backgroundColor:g.paid>g.limit?'#EA886A':p.gold}}/></View>}</View>):<RText p={p} style={{fontSize:14}}>Aún no hay compras ni límites este mes.</RText>}
   <Row style={{gap:7,flexWrap:'wrap'}}><RButton p={p} primary title="Registrar compra" onPress={()=>begin()} style={{flex:1}}/><RButton p={p} title="Registrar ingreso" onPress={()=>{setContext(null);setEditingEntryId('');setEstimate(undefined);setDate(today);setIncome('');setIncomeName('');setEditor('income');onJump(0)}} style={{flex:1}}/></Row>
   <Hint p={p}>Compras, límites y planes se guardan solo en este dispositivo.</Hint>

  </Panel>
  </>}/>
  <Columns left={<>
  <Panel p={p}><Head p={p}>Historial de compras</Head>
   {monthEntries.length?monthEntries.slice(0,historyLimit).map(e=><View key={e.id} style={{gap:8,borderTopWidth:1,borderColor:p.line,paddingTop:10}}>
    <Row style={{alignItems:'flex-start'}}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{e.name}</RText><Hint p={p}>{e.date} · {screenCore.bucket(e.category||'Otros')}{e.batchId?' · Cartola':''}</Hint><Hint p={p}>{e.paid===undefined?'Sin monto pagado registrado':'Pagaste '+money(e.paid)}</Hint></View><View style={{alignItems:'flex-end',gap:3}}><RText p={p} style={{color:p.gold,fontWeight:'800'}}>{money(e.amount)}</RText><Hint p={p}>Ahorro real</Hint></View></Row>
    {e.offerId&&all.some(o=>o.id===e.offerId)&&<RButton p={p} title="Ver beneficio original" onPress={()=>{const offer=all.find(o=>o.id===e.offerId);if(offer)openOffer(offer)}}/>}
    <Row><RButton p={p} title="Editar" onPress={()=>editPurchase(e)} style={{flex:1}}/><RButton p={p} title="Quitar" onPress={()=>Alert.alert('Eliminar compra',e.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>{setEntries(v=>v.filter(x=>x.id!==e.id));if(editingEntryId===e.id){setEditor(null);setEditingEntryId('');setEstimate(undefined);setSuggestedPaid(undefined)}}}])} style={{flex:1}}/></Row>
   </View>):<Hint p={p}>Todavía no hay compras registradas este mes.</Hint>}
   {monthEntries.length>historyLimit&&<RButton p={p} title={'Mostrar más ('+historyLimit+' de '+monthEntries.length+')'} onPress={()=>setHistoryLimit(v=>v+30)}/>}
  </Panel>
  </>} right={<>
  <Panel p={p}><Head p={p}>Ingresos del mes</Head>{monthIncomes.length?monthIncomes.slice(0,incomeLimit).map(x=><Row key={x.id}><View style={{flex:1}}><RText p={p}>{x.name}</RText><Hint p={p}>{x.date}{x.batchId?' · Cartola':''}</Hint></View><RText p={p} style={{fontWeight:'700'}}>{money(x.amount)}</RText><RButton p={p} title="Quitar" onPress={()=>Alert.alert('Eliminar ingreso',x.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>patch(v=>({...v,incomes:v.incomes.filter(i=>i.id!==x.id)}))}])}/></Row>):<Hint p={p}>No hay ingresos registrados este mes.</Hint>}{monthIncomes.length>incomeLimit&&<RButton p={p} title={'Mostrar más ('+incomeLimit+' de '+monthIncomes.length+')'} onPress={()=>setIncomeLimit(v=>v+30)}/>}</Panel>
  </>}/>
  </>}
  {view==='simulator'&&<View>
   <Panel p={p} style={{gap:13}}><Head p={p}>Calcula antes de comprar</Head>{context&&<Panel p={p} style={{gap:6,backgroundColor:p.active}}><RText p={p} style={{fontWeight:'800'}}>{context.name} · {context.bank}</RText><Hint p={p}>{context.discount} publicado. Confirma tope, mínimo y condiciones en la fuente.</Hint><RButton p={p} title="Ver condiciones del beneficio" onPress={()=>{const offer=all.find(o=>o.id===context.offerId);if(offer)openOffer(offer)}}/><RButton p={p} title="Quitar beneficio de origen" onPress={()=>{setContext(null);setRate('');setConfirm(false);setResult(null)}}/></Panel>}
    <Hint p={p}>Simulación manual, no certifica elegibilidad ni disponibilidad. Ingresa solo productos elegibles, sin envío ni cargos excluidos. Solo se guarda la compra si confirmas el registro.</Hint>
    <Choice p={p} label="Tipo de descuento" options={[{id:'direct',label:'Directo'},{id:'additional',label:'Adicional sobre subtotal rebajado'}]} value={kind} onChange={v=>{setKind(v);if(v!=='direct')setContext(null)}}/>
    <Input p={p} label="Monto original elegible ($)" value={amount} onChange={setAmount} numeric/>{kind==='additional'&&<Input p={p} label="Rebaja anterior ($)" value={prior} onChange={setPrior} numeric/>}
    <Input p={p} label="Descuento nuevo (%)" value={rate} onChange={v=>{setRate(v);if(context&&v!==context.rate)setContext(null)}} numeric/>
    <Input p={p} label="Compra mínima aplicable ($)" value={minimum} onChange={setMinimum} numeric placeholder="0 solo si no hay mínimo"/>
    <Choice p={p} label="Tope" options={[{id:'unknown',label:'No confirmado'},{id:'confirmed',label:'Tope o saldo restante confirmado'},{id:'unlimited',label:'Sin tope, confirmado en la fuente'}]} value={mode} onChange={setMode}/>
    {mode==='confirmed'&&<><Choice p={p} label="El tope se aplica por" options={[{id:'',label:'Sin confirmar'},{id:'transaction',label:'Transacción'},{id:'mesa',label:'Mesa completa'},{id:'account',label:'Cuenta'},{id:'card',label:'Tarjeta'},{id:'holder',label:'Titular'}]} value={scope} onChange={setScope}/><Choice p={p} label="Período del tope" options={[{id:'',label:'Sin confirmar'},{id:'purchase',label:'Compra'},{id:'daily',label:'Día'},{id:'weekly',label:'Semana'},{id:'monthly',label:'Mes'},{id:'campaign',label:'Campaña'}]} value={capPeriod} onChange={setCapPeriod}/><Input p={p} label="Tope o saldo disponible ($)" value={cap} onChange={setCap} numeric/></>}
    <Check p={p} checked={confirm} onPress={()=>setConfirm(!confirm)} label="Confirmé tarjeta, canal, vigencia, cupos y condiciones oficiales."/>
    <RButton p={p} primary title="Simular descuento" onPress={()=>setResult(validCalc)}/>
    {result&&('reason' in result?<Hint p={p}>{result.reason}</Hint>:<><Row style={{justifyContent:'space-between'}}><View><Hint p={p}>Ahorro estimado</Hint><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.gold}}>{money(result.totalSaving)}</RText></View><View><Hint p={p}>Pagarías</Hint><RText p={p} style={{fontSize:24,fontWeight:'800'}}>{money(result.final)}</RText></View></Row><RButton p={p} title="Registrar compra real" onPress={()=>begin(result.totalSaving,result.final,!!context)}/></>)}
   </Panel>
  </View>}

 </>
}
function Disclosure({p,title,children,sub}:{p:Palette;title:string;children:React.ReactNode;sub?:string}){
 const [open,setOpen]=useState(false);
 return <View style={{gap:12}}><Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)} style={[ui.row,{minHeight:44}]}><View style={{flex:1}}><RText p={p} style={{fontSize:14,fontWeight:'700'}}>{title}</RText>{sub&&<Hint p={p}>{sub}</Hint>}</View><RefIcon name={open?'down':'right'} color={p.muted} size={18}/></Pressable>{open&&children}</View>;
}
export function AccountScreen({p,today,entries,extra,patch,theme,openAppearance,goSavings,build,subscriptions,updateSubscriptions,goBenefits,goWallet,goWatch,authProfile,setAuthProfile,businessWorkspace,updateBusiness,audience,setAudience,openOnboarding,onBusinessJump,authRestoring,authIssue,retryAuth}:{p:Palette;today:string;entries:Entry[];extra:Extra;patch:Patch;theme:ThemeId;openAppearance:()=>void;goSavings:()=>void;build:string;subscriptions:Subscriptions;updateSubscriptions:(f:(value:Subscriptions)=>Subscriptions)=>void;goBenefits:()=>void;goWallet:()=>void;goWatch?:()=>void;authProfile:AuthProfile|null;setAuthProfile:(v:AuthProfile|null)=>void;businessWorkspace:BusinessWorkspace;updateBusiness:(f:(v:BusinessWorkspace)=>BusinessWorkspace)=>void;audience:Audience;setAudience:(v:Audience)=>void;openOnboarding?:()=>void;onBusinessJump:(y:number)=>void;authRestoring:boolean;authIssue:string;retryAuth:()=>void}){
 const [name,setName]=useState(extra.name),[editingName,setEditingName]=useState(false),[showPlans,setShowPlans]=useState(false),[feedback,setFeedback]=useState(false);
 const summary=screenCore.summarize(entries,extra.budgets,extra.incomes,today.slice(0,7));
 const person=subscriptionCore.subscriptionView(subscriptions,'personas',today);
 const divide=<View style={{height:1,backgroundColor:p.line}}/>;
 return <>
  <Segments p={p} value={audience} options={[{id:'personas',label:'Personas'},{id:'negocios',label:'Empresas'}]} onChange={v=>{setAudience(v as 'personas'|'negocios');setShowPlans(false);setFeedback(false);setEditingName(false)}}/>
  <Panel p={p} style={{paddingVertical:3,gap:3}}>
   {!!openOnboarding&&<><NavigationRow p={p} icon="user" title="Personalizar mi espacio" subtitle="Bancos, membresías e intereses" onPress={openOnboarding}/>{divide}</>}
   <NavigationRow p={p} icon="settings" title="Apariencia" subtitle={themeCore.themeLabel(theme)} onPress={openAppearance}/>
  </Panel>
  <AccountAccess p={p} profile={authProfile} onProfile={setAuthProfile} restoring={authRestoring} restoreIssue={authIssue} retryRestore={retryAuth} compact={audience==='negocios'}/>
  {audience==='negocios'?<BusinessAccount p={p} today={today} authProfile={authProfile} workspace={businessWorkspace} update={updateBusiness} subscriptions={subscriptions} updateSubscriptions={updateSubscriptions} openWeb={()=>web('?empresas')} onJump={onBusinessJump}/>:<>
  <Panel p={p} style={{gap:14}}>
   <Row style={{gap:13}}><View style={{width:58,height:58,borderRadius:20,backgroundColor:p.active,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:25,fontWeight:'800',color:p.gold}}>{extra.name.trim().slice(0,1).toUpperCase()||'S'}</Text></View><View style={{flex:1,gap:4}}><RText p={p} style={{fontSize:22,fontWeight:'800'}}>{extra.name||'Tu perfil'}</RText><Hint p={p}>Perfil de este dispositivo</Hint></View></Row>
   {divide}
   {editingName?<View style={{gap:10}}>
    <Input p={p} label="Nombre visible" value={name} onChange={setName} maxLength={60}/>
    <Hint p={p}>Así te saludamos en Inicio. No cambia tu identidad ni tu correo de acceso.</Hint>
    <RButton p={p} primary title="Guardar perfil" onPress={()=>{patch(x=>({...x,name:name.trim()}));setEditingName(false)}}/>
    <RButton p={p} title="Cancelar" onPress={()=>setEditingName(false)}/>
   </View>:<NavigationRow p={p} icon="user" title="Editar perfil" onPress={()=>{setName(extra.name);setEditingName(true)}}/>}
  </Panel>
  <Panel p={p} style={{gap:3}}>
   <NavigationRow p={p} icon="benefits" title="Mis beneficios" subtitle="Bancos, tarjetas vecinales y telefonía" onPress={goBenefits}/>
   {!!goWatch&&<>{divide}<NavigationRow p={p} icon="bell" title="Comercios y avisos" subtitle="Configura tus avisos personalizados" onPress={goWatch}/></>}
   {divide}<NavigationRow p={p} icon="card" title="Mi billetera" subtitle="Administra tus tarjetas y membresías" onPress={goWallet}/>
   {divide}<NavigationRow p={p} icon="wallet" title="Mi ahorro" subtitle={core.money(summary.saved)+' de ahorro registrado este mes'} onPress={goSavings}/>
  </Panel>
  {!store&&<Panel p={p} style={{gap:11,borderColor:p.gold}}>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>Suscripción</Head><RText p={p} style={{fontWeight:'800',color:p.gold}}>SaleGo Free · local</RText><Hint p={p}>Planes desde $1.990 / mes</Hint></View><RefIcon name="card" color={p.gold} size={30}/></Row>
   {person?.demo&&<Hint p={p}>Personas: {subscriptionCore.plan(person.demo.planId)?.name} · {person.demoStatus==='expired'?'simulación finalizada':'simulación guardada'}</Hint>}
   <RButton p={p} title={showPlans?'Ocultar planes':'Ver y gestionar suscripción'} primary onPress={()=>setShowPlans(v=>!v)}/>
   {!showPlans&&<Hint p={p}>Sin sesión de pago ni cobros reales vinculados.</Hint>}
  </Panel>}
  {!store&&showPlans&&<SubscriptionPanel p={p} today={today} subscriptions={subscriptions} update={updateSubscriptions} openWeb={()=>web()} audience="personas"/>}
  </>}
  <Panel p={p} style={{gap:14}}>
   <Head p={p}>Preferencias</Head>
   {audience==='personas'&&<><Disclosure p={p} title="Intereses" sub="Personaliza el orden de tus beneficios"><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{screenCore.CATEGORIES.map(v=><RButton key={v} p={p} title={v} active={extra.interests.includes(v)} onPress={()=>patch(x=>({...x,interests:x.interests.includes(v)?x.interests.filter(i=>i!==v):[...x.interests,v]}))}/>)}</View><Hint p={p}>Los intereses priorizan resultados en Inicio sin ocultar otros descuentos.</Hint></Disclosure>{divide}</>}
   <Disclosure p={p} title="Privacidad y sesión" sub="Datos almacenados en este dispositivo"><Hint p={p}>Tu billetera, favoritos, ahorro, borradores comerciales y preferencias no se sincronizan ni se vinculan al correo. {store?'La cuenta usa Firebase Authentication, de Google.':'El acceso de pruebas usa Firebase Authentication.'} Recordar sesión usa almacenamiento cifrado opcional; nunca vincula tus datos de la app a la identidad. No pedimos credenciales bancarias ni números de tarjeta.</Hint><Hint p={p}>Versión del catálogo {build}</Hint></Disclosure>
  </Panel>
  <Panel p={p} style={{gap:10}}>
   <Head p={p}>Ayuda y más</Head>
   {!store&&<><NavigationRow p={p} icon="arrow" title="Abrir beta web" subtitle="Acceso independiente" onPress={()=>web()}/>{divide}</>}
   <LegalRow p={p}/>
   {divide}<NavigationRow p={p} icon="settings" title="Críticas y mejoras" onPress={()=>setFeedback(v=>!v)}/>
   {feedback&&<><Hint p={p}>Tu opinión se guarda como borrador local. Puedes compartirla manualmente.</Hint><Input p={p} label="Tu sugerencia" value={extra.feedback} onChange={v=>patch(x=>({...x,feedback:v}))} maxLength={800}/><RButton p={p} title="Compartir borrador" onPress={()=>extra.feedback.trim()?Share.share({message:extra.feedback}).catch(()=>{}):Alert.alert('Escribe tu sugerencia')}/></>}
  </Panel>
 </>
}
