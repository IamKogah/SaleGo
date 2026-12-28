import React,{useState} from 'react';
import {Pressable,View} from './drawn';
import {Linking,Share} from 'react-native';

import {Text,TextInput} from './text';
import {Alert} from './alert';
import {Columns,Grid,useCols,useWide} from './layout';
import {DateField} from './DateField';
import {copy} from './copy-types';
import {core,Benefit} from './types';
import {wallet,WalletCard,programs,programCampaigns,publishedConvenios} from './wallet-types';
import {Extra,Entry,Plan,screenCore} from './screens-types';
import SubscriptionPanel from './SubscriptionPanel';
import {openAccounts,openBeta,store} from './build-mode';
import {BackupRows} from './Backup';
import type {BackupData} from './backup-types';
import {shareText} from './share';
import {LegalRow} from './LegalTexts';
import {legal} from './legal-types';
import AccountAccess from './AccountAccess';
import type {Audience} from './onboarding-types';
import BusinessAccount from './BusinessAccount';
import type {BusinessWorkspace} from './business-types';
import type {AuthProfile} from './auth-types';
import {ThemeId,themeCore} from './theme-types';
import {Subscriptions,subscriptionCore} from './subscription-types';
import {experience,OfferContext} from './experience-types';
import {discovery,PlanSeed} from './discovery-types';
import type {FavoriteView} from './daily-types';
import MemberBenefitCard from './MemberBenefitCard';
import {pressed,Palette,RefIcon,RText,Head,Hint,Row,Panel,RButton,Input,Choice,ui,Segments,NavigationRow,Empty,ListRow,SearchField} from './ReferenceUI';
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
export function FavoritesScreen({p,all,saved,banks,cards,today,extra,patch,renderCoupon,seed,clearSeed,openOffer,memberSaved,toggleMember,goDiscover,goBenefits,goAgenda,initialView='bank',follows,goFollows,selectedPrograms}:{selectedPrograms:string[];follows?:number;goFollows:()=>void;initialView?:FavoriteView;p:Palette;all:Benefit[];saved:string[];banks:string[];cards:WalletCard[];today:string;extra:Extra;patch:Patch;renderCoupon:(o:Benefit)=>React.ReactNode;seed:PlanSeed|null;clearSeed:()=>void;openOffer:(o:Benefit,date?:string)=>void;goAgenda:()=>void;memberSaved:string[];toggleMember:(id:string)=>void;goDiscover:()=>void;goBenefits:()=>void}){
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
 // Solo en computador: ideas para guardar y los favoritos de la semana, para usar el espacio con algo que sirva.
 const wide=useWide(),cols=useCols();
 const ideas=wide&&view==='bank'&&!favs.length?all.filter(o=>core.eligible(o,today)&&core.availability(o,today).today&&core.percent(o)!==null&&!discovery.isHealth(o)&&(!banks.length||wallet.matchesWallet(o,banks,cards))).sort((a,b)=>(core.percent(b)||0)-(core.percent(a)||0)).slice(0,cols*3):[];
 const memberIdeas=wide&&(view==='municipal'||view==='telefonia')&&!memberLive.length?programs.filter(x=>x.kind===memberKind&&selectedPrograms.includes(x.id)).flatMap(program=>wallet.programConvenios(publishedConvenios,today,program.id).slice(0,cols*2).map(item=>({program,item}))).slice(0,cols*3):[];
 const weekPanel=()=>{const days=Array.from({length:7},(_,i)=>new Date(Date.parse(today+'T12:00:00Z')+i*864e5).toISOString().slice(0,10)).map(d=>({d,list:favs.filter(o=>core.eligible(o,d)&&core.availability(o,d).today)}));
  return <Panel p={p} style={{gap:4}}><Head p={p}>Tus favoritos esta semana</Head>
   {days.map(({d,list},n)=><View key={d} style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:46,borderTopWidth:n?1:0,borderColor:p.line}}>
    <RText p={p} style={{width:62,fontSize:13,fontWeight:'700',color:n?p.ink:p.gold}}>{n===0?'Hoy':n===1?'Mañana':new Date(d+'T12:00:00Z').toLocaleDateString('es-CL',{weekday:'short',day:'numeric',timeZone:'UTC'}).replace(/^./,c=>c.toUpperCase())}</RText>
    <RText p={p} numberOfLines={1} style={{flex:1,fontSize:13,color:list.length?p.ink:p.muted}}>{list.length?list.map(o=>o.name.trim()).join(', '):'Ninguno'}</RText>
    {list.length>0&&<RText p={p} style={{fontWeight:'800',color:p.gold}}>{list.length}</RText>}
   </View>)}
   {favs.length>0&&<RButton p={p} title="Abrir la agenda" icon="calendar" onPress={goAgenda}/>}
  </Panel>};
 const edit=(plan?:Plan,preset='')=>{setEditing(plan?.id||'');setName(plan?.name||preset);setDate(plan?.date||today);setChosen(plan?.offerIds||[]);setEditor(true)};
 const candidates=screenCore.planChoices(all,[...new Set([...saved,...chosen])],date,today);
 const savePlan=()=>{
  if(!name.trim()||!screenCore.validDate(date)||date<today){Alert.alert('Revisa el nombre y la fecha','Elige una fecha desde hoy.');return}
  const offerIds=candidates.filter(o=>chosen.includes(o.id)).map(o=>o.id);
  if(!offerIds.length){Alert.alert('Agrega beneficios con fecha confirmada','Elige al menos un descuento confirmado para ese día.');return}
  patch(x=>({...x,plans:[...x.plans.filter(v=>v.id!==editing),{id:editing||id(),name:name.trim().slice(0,60),date,offerIds}]}));setEditor(false);clearSeed();
 };
 const planEditor=()=><><Head p={p}>Organizar plan</Head><Input p={p} label="Nombre" value={name} onChange={setName} maxLength={60}/><DateField p={p} label="Fecha" value={date} today={today} min={today} onChange={setDate}/><Hint p={p}>Elige beneficios confirmados para ese día. Los requisitos y cupos se verifican en la fuente.</Hint>{candidates.length?candidates.map(o=><Check key={o.id} p={p} label={o.name+' · '+o.discount} checked={chosen.includes(o.id)} onPress={()=>setChosen(v=>v.includes(o.id)?v.filter(x=>x!==o.id):[...v,o.id])}/>):<Hint p={p}>No hay favoritos disponibles para esta fecha.</Hint>}<RButton p={p} title="Guardar plan" primary onPress={savePlan}/><RButton p={p} title="Cancelar" onPress={()=>{setEditor(false);clearSeed()}}/></>;
 return <>
  <Segments p={p} value={view} options={[{id:'bank',label:'Bancos'},{id:'municipal',label:'Vecinales'},{id:'telefonia',label:'Telefonía'},{id:'plans',label:'Mis planes'}]} onChange={setView}/>
  {view==='plans'&&<Columns left={<Panel p={p} style={{gap:14}}>
   <Row style={{justifyContent:'space-between'}}><Head p={p}>Mis planes</Head><RButton p={p} title="Crear plan" primary onPress={()=>edit()}/></Row>
   <Hint p={p}>Agrupa favoritos por ocasión o agrega beneficios desde su ficha. Revisa las condiciones antes de pagar.</Hint>
   <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Reposición mensual" onPress={()=>edit(undefined,'Reposición mensual')}/><RButton p={p} title="Salida rápida" onPress={()=>edit(undefined,'Salida rápida')}/></Row>
   {!extra.plans.length&&!editor&&<Hint p={p}>Todavía no tienes planes. Crea uno con tus favoritos bancarios.</Hint>}
   {extra.plans.map(plan=><View key={plan.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:10,gap:8}}>
    <Head p={p}>{plan.name}</Head><Hint p={p}>{copy.longDate(plan.date,today)} · {screenCore.planChoices(all,plan.offerIds,plan.date,today).length} de {plan.offerIds.length} con calendario confirmado</Hint>
    {screenCore.planChoices(all,plan.offerIds,plan.date,today).map(o=><RButton key={o.id} p={p} title={o.name+' · '+o.discount} onPress={()=>openOffer(o,plan.date)}/>)}
    <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Editar" onPress={()=>edit(plan)}/><RButton p={p} title="Compartir" onPress={()=>Share.share({message:plan.name+' · '+plan.date+'\n'+screenCore.planChoices(all,plan.offerIds,plan.date,today).map(o=>o.name+' · '+o.discount+' · '+o.bank).join('\n')}).catch(()=>{})}/><RButton p={p} title="Eliminar" onPress={()=>Alert.alert('Eliminar plan',plan.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>patch(x=>({...x,plans:x.plans.filter(v=>v.id!==plan.id)}))}])}/></Row>
   </View>)}
   {editor&&!wide&&<View style={{gap:10,borderTopWidth:1,borderColor:p.line,paddingTop:12}}>{planEditor()}</View>}
  </Panel>} right={!wide?null:editor?<Panel p={p} style={{gap:10,borderColor:p.gold}}>{planEditor()}</Panel>:weekPanel()}/>}
  {(view==='municipal'||view==='telefonia')&&<>
   {memberLive.length>0&&<Grid>{memberLive.map(({program,item})=>{const k=experience.memberKey(program.id,item.id);return <MemberBenefitCard p={p} day={today} key={k} program={program} item={item} saved onSave={()=>toggleMember(k)}/>})}</Grid>}
   {!!memberArchived.length&&<Panel p={p}><Head p={p}>Por verificar</Head><Hint p={p}>Los guardaste, pero no los hemos podido revisar esta semana.</Hint>{memberArchived.map(item=><Row key={item.key}><View style={{flex:1}}><RText p={p}>{item.name}</RText><Hint p={p}>{item.provider}</Hint></View><RButton p={p} title="Quitar" onPress={()=>toggleMember(item.key)}/></Row>)}</Panel>}
   {!memberLive.length&&!memberArchived.length&&<Empty p={p} icon="heart" title={view==='municipal'?'Sin favoritos vecinales':'Sin favoritos de telefonía'} text="Toca el corazón en un beneficio para guardarlo aquí." action="Ver mis beneficios" onPress={goBenefits}/>}
   {memberIdeas.length>0&&<><Head p={p}>Ideas para guardar</Head><Grid>{memberIdeas.map(({program,item})=>{const k=experience.memberKey(program.id,item.id);return <MemberBenefitCard p={p} day={today} key={k} program={program} item={item} saved={memberSaved.includes(k)} onSave={()=>toggleMember(k)}/>})}</Grid></>}
  </>}
  {view==='bank'&&!favs.length&&<Empty p={p} icon="heart" title="Aún no tienes favoritos" text="Toca el corazón en un descuento para guardarlo aquí." action="Explorar descuentos" onPress={goDiscover}/>}
  {ideas.length>0&&<><Head p={p}>{banks.length?'Lo mejor de tus bancos hoy':'Ideas para guardar hoy'}</Head><Grid>{ideas.map(renderCoupon)}</Grid></>}
  {view==='bank'&&favs.length>0&&<Columns ratio={2.2} left={<>
  {favs.length>5&&<>
   <Row><View style={{flex:1}}><SearchField p={p} label="Buscar favoritos" placeholder="Buscar en favoritos" value={q} onChange={setQ}/></View><Pressable accessibilityRole="button" accessibilityLabel="Filtrar favoritos" accessibilityState={{expanded:filters}} onPress={()=>setFilters(!filters)} style={pressed({width:48,height:48,borderRadius:24,borderWidth:1,borderColor:only||bank||cat?p.gold:p.line,backgroundColor:p.surface,alignItems:'center',justifyContent:'center'})}><RefIcon name="filter" color={only||bank||cat?p.gold:p.ink} size={20}/></Pressable></Row>
   {filters&&<Panel p={p}><Check p={p} label="Solo mis bancos" checked={only} onPress={()=>setOnly(!only)}/><Choice p={p} label="Banco" options={[{id:'',label:'Todos'},...opts([...new Set(favs.map(o=>o.bank))])]} value={bank} onChange={setBank}/><Choice p={p} label="Rubro" options={[{id:'',label:'Todos'},...opts([...new Set(favs.map(o=>o.category))])]} value={cat} onChange={setCat}/></Panel>}
  </>}
  {(favs.length>5||period!=='all'||experience.favoriteView(favs,'archived',today).length>0)&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{[['all','Todos'],['today','Hoy'],['week','7 días'],['month','Este mes'],['archived','Por verificar']].filter(([v])=>v==='all'||v===period||experience.favoriteView(favs,v,today).length>0).map(([v,t])=><RButton key={v} p={p} title={t} active={period===v} onPress={()=>setPeriod(v)}/>)}</View>}
  {rows.length?<Grid cols={cols-1}>{rows.slice(0,limit).map(renderCoupon)}</Grid>:<Empty p={p} icon="search" title="Nada por aquí" text="Prueba otro período o quita los filtros." action="Quitar filtros" onPress={reset}/>}
  {rows.length>limit&&<RButton p={p} title="Mostrar más" onPress={()=>setLimit(v=>v+15)}/>}
  </>} right={wide?weekPanel():null}/>}
  {view==='bank'&&<Panel p={p} style={{gap:0,paddingVertical:3}}>{favs.length>0&&!wide&&<ListRow p={p} first icon="calendar" title="Agenda de mis favoritos" onPress={goAgenda}/>}{follows!==undefined&&<ListRow p={p} first={wide||!favs.length} icon="store" title="Comercios seguidos" detail={follows?String(follows):'Ninguno'} onPress={goFollows}/>}</Panel>}
  {saved.length>favs.length&&<Hint p={p}>Algunos de tus favoritos ya terminaron.</Hint>}
 </>
}
export function SavingsScreen({initialMonth,tools,p,today,entries,setEntries,extra,patch,onJump,seed,startPurchase,openOffer,all,goalCard}:{initialMonth?:string;tools?:React.ReactNode;goalCard?:React.ReactNode;p:Palette;today:string;entries:Entry[];startPurchase?:boolean;setEntries:React.Dispatch<React.SetStateAction<Entry[]>>;extra:Extra;patch:Patch;onJump:(y:number)=>void;seed:OfferContext|null;openOffer:(o:Benefit)=>void;all:Benefit[]}){
 const [view,setView]=useState(seed?.mode==='simulate'?'simulator':'summary');
 const [context,setContext]=useState<OfferContext|null>(seed);
 const [month,setMonth]=useState(initialMonth||today.slice(0,7)),[historyLimit,setHistoryLimit]=useState(20),[incomeLimit,setIncomeLimit]=useState(20),[editor,setEditor]=useState<'purchase'|'budget'|'income'|null>(seed?.mode==='purchase'||startPurchase?'purchase':null);
 const [name,setName]=useState(seed?.mode==='purchase'?seed.name:''),[date,setDate]=useState(today),[category,setCategory]=useState(seed?.category||'Otros'),[paid,setPaid]=useState(''),[saved,setSaved]=useState(''),[budget,setBudget]=useState(''),[estimate,setEstimate]=useState<number|undefined>();
 const [errors,setErrors]=useState<Record<string,string>>({});
 const [editingEntryId,setEditingEntryId]=useState(''),[openRow,setOpenRow]=useState('');
 const [suggestedPaid,setSuggestedPaid]=useState<number|undefined>(),[income,setIncome]=useState(''),[incomeName,setIncomeName]=useState('');
 const [kind,setKind]=useState('direct'),[amount,setAmount]=useState(''),[prior,setPrior]=useState('0'),[rate,setRate]=useState(seed?.mode==='simulate'?seed.rate:''),[minimum,setMinimum]=useState(''),[mode,setMode]=useState('unknown'),[scope,setScope]=useState(''),[capPeriod,setCapPeriod]=useState(''),[cap,setCap]=useState(''),[confirm,setConfirm]=useState(false);
 const [result,setResult]=useState<ReturnType<typeof screenCore.smartDiscount69>|null>(null);
 const summary=screenCore.summarize(entries,extra.budgets,extra.incomes,month);
 const wide=useWide(),months=wide?Array.from({length:6},(_,i)=>screenCore.monthShift(today.slice(0,7),i-5)).map(m=>({m,saved:entries.filter(e=>e.date.slice(0,7)===m).reduce((n,e)=>n+e.amount,0)})):[],top=Math.max(1,...months.map(x=>x.saved));
 const recent=(a:{date:string},b:{date:string})=>b.date.localeCompare(a.date);
 const monthEntries=entries.filter(e=>e.date.slice(0,7)===month).sort(recent),monthIncomes=extra.incomes.filter(x=>x.date.slice(0,7)===month).sort(recent);
 React.useEffect(()=>{setHistoryLimit(20);setIncomeLimit(20)},[month]);
 React.useEffect(()=>setErrors({}),[editor]);
 const money=core.money;
 const begin=(est?:number,final?:number,fromOffer=false)=>{setEditingEntryId('');if(!fromOffer)setContext(null);setName(fromOffer?context?.name||'':'');setDate(today);setCategory(fromOffer?context?.category||'Otros':'Otros');setPaid('');setSaved('');setEstimate(est);setSuggestedPaid(final);setView('summary');setEditor('purchase');onJump(0)};
 const editPurchase=(entry:Entry)=>{setContext(null);setEditingEntryId(entry.id);setName(entry.name);setDate(entry.date);setCategory(screenCore.bucket(entry.category||'Otros'));setPaid(entry.paid===undefined?'':String(entry.paid));setSaved(String(entry.amount));setEstimate(entry.estimate);setSuggestedPaid(undefined);setView('summary');setEditor('purchase');onJump(0)};
 const record=()=>{
  const input={name,date,paid,saved,category};
  const previous=editingEntryId?entries.find(e=>e.id===editingEntryId):undefined;
  const entry=editingEntryId?(previous?screenCore.revisePurchase(previous,input,today):null):screenCore.purchaseEntry({...input,estimate,offerId:context?.offerId},id(),today);
  const problems=copy.purchaseProblems(input,today);
  if(!entry||Object.keys(problems).length){setErrors(problems);if(!Object.keys(problems).length)Alert.alert('No se pudo guardar','Revisa los montos y vuelve a intentarlo.');return}
  setErrors({});
  setEntries(v=>editingEntryId?v.map(e=>e.id===editingEntryId?entry:e):[entry,...v]);setMonth(date.slice(0,7));setEditor(null);setEditingEntryId('');setEstimate(undefined);setSuggestedPaid(undefined);setContext(null)
 };
 const addIncome=()=>{const value=screenCore.parseMoney(income),problems=copy.incomeProblems({name:incomeName,date,amount:income},today);if(!value||Object.keys(problems).length){setErrors(problems);return}setErrors({});patch(x=>({...x,incomes:[{id:id(),name:incomeName.trim().slice(0,100),amount:value,date},...x.incomes]}));setMonth(date.slice(0,7));setEditor(null);setIncome('');setIncomeName('')};
 const saveLimit=()=>{const v=screenCore.parseMoney(budget);if(v===null||v<=0){Alert.alert('Ingresa un límite superior a cero');return}patch(x=>({...x,budgets:[...x.budgets.filter(b=>b.month!==month||b.category!==category),{month,category,limit:v}]}));setEditor(null)};
 const simInput={kind,amount,prior,rate,minimum,capMode:mode,scope,period:capPeriod,cap,confirm};
 const linkedOffer=context?.mode==='simulate'?all.find(o=>o.id===context.offerId):undefined;
 const staleSource=context?.mode==='simulate'&&(!linkedOffer||!core.eligible(linkedOffer,today));
 const validCalc=staleSource?{reason:'La ficha de origen requiere revisión. Quita el origen para realizar una simulación manual con condiciones confirmadas.'}:screenCore.smartDiscount69(simInput);
 const simKey=JSON.stringify([simInput,staleSource]);React.useEffect(()=>{setResult(null)},[simKey]);
 React.useEffect(()=>setConfirm(false),[kind,amount,prior,rate,minimum,mode,scope,capPeriod,cap]);
 const picks=wide&&view==='simulator'?all.filter(o=>core.eligible(o,today)&&core.availability(o,today).today&&!discovery.isHealth(o)&&experience.offerContext(o,today,'simulate')?.rate).sort((a,b)=>(core.percent(b)||0)-(core.percent(a)||0)).slice(0,6):[];
 const outcome=()=>result&&('reason' in result?<Hint p={p}>{result.reason}</Hint>:<><Row style={{justifyContent:'space-between'}}><View><Hint p={p}>Ahorro estimado</Hint><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.gold}}>{money(result.totalSaving)}</RText></View><View><Hint p={p}>Pagarías</Hint><RText p={p} style={{fontSize:24,fontWeight:'800'}}>{money(result.final)}</RText></View></Row><RButton p={p} title="Registrar compra real" onPress={()=>begin(result.totalSaving,result.final,!!context)}/></>);
 // Va en la columna más corta: con compras anotadas, la izquierda; sin compras, la derecha.
 const busy=monthEntries.length>0,progress=wide&&<Panel p={p} style={{gap:12}}><Head p={p}>Tu ahorro mes a mes</Head>{months.some(x=>x.saved>0)?months.map(x=><Pressable key={x.m} accessibilityRole="button" accessibilityLabel={'Ver '+copy.monthName(x.m)+', ahorraste '+money(x.saved)} onPress={()=>setMonth(x.m)} style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:30}}>
    <RText p={p} style={{width:78,fontSize:13,fontWeight:x.m===month?'800':'600',color:x.m===month?p.gold:p.ink}}>{new Date(x.m+'-01T12:00:00Z').toLocaleDateString('es-CL',{month:'long',timeZone:'UTC'}).replace(/^./,c=>c.toUpperCase())}</RText>
    <View style={{flex:1,height:9,borderRadius:5,backgroundColor:p.active,overflow:'hidden'}}><View style={{height:9,borderRadius:5,backgroundColor:p.gold,width:(x.saved/top*100+'%') as `${number}%`}}/></View>
    <RText p={p} style={{minWidth:74,textAlign:'right',fontSize:13,fontWeight:'700',color:x.saved?p.ink:p.muted}}>{money(x.saved)}</RText></Pressable>):<Hint p={p}>Cuando anotes compras con ahorro, aquí verás cómo avanzas cada mes.</Hint>}</Panel>;
 return <>
  <Segments p={p} value={view} options={[{id:'summary',label:'Mi registro'},{id:'simulator',label:'Simulador'}]} onChange={v=>{if(v==='simulator'&&context?.mode==='purchase'){setContext(null);setRate('');setConfirm(false)}setView(v);onJump(0)}}/>
  {view==='summary'&&<>
  <Columns left={<>
   {!!editor&&<Panel p={p} style={{gap:12,borderColor:p.gold}}><Head p={p}>{editor==='budget'?'Definir límite':editor==='income'?'Registrar ingreso':editingEntryId?'Editar compra':'Anotar compra'}</Head>{editor==='purchase'&&<>{context&&<Hint p={p}>Beneficio de origen: {context.name} · {context.bank}. Completa los montos reales; no se presupone el descuento.</Hint>}{editingEntryId&&<Hint p={p}>Corrige los montos de esta compra. Al guardar, se actualiza el mismo registro y se conserva su origen.</Hint>}<Input p={p} label="Comercio o descripción" error={errors.name} value={name} onChange={setName} maxLength={100}/><DateField p={p} label="Fecha" value={date} today={today} max={today} onChange={setDate}/><Input p={p} label="¿Cuánto pagaste?" error={errors.paid} value={paid} onChange={setPaid} money/><Input p={p} label="¿Cuánto ahorraste?" error={errors.saved} value={saved} onChange={setSaved} money/>{estimate!==undefined&&<Hint p={p}>Estimación previa: {money(estimate)} de ahorro{suggestedPaid!==undefined?' · '+money(suggestedPaid)+' a pagar':''}. Ingresa los montos reales de tu compra.</Hint>}</>}
    {editor==='income'?<><Input p={p} label="Descripción del ingreso" error={errors.name} value={incomeName} onChange={setIncomeName} maxLength={100}/><Input p={p} label="Monto" error={errors.amount} value={income} onChange={setIncome} money/><DateField p={p} label="Fecha" value={date} today={today} max={today} onChange={setDate}/></>:<Choice p={p} label="Rubro" options={opts(screenCore.CATEGORIES)} value={category} onChange={setCategory}/>}
    {editor==='budget'&&<><Hint p={p}>{monthLabel(month)}</Hint><Input p={p} label="Límite mensual" value={budget} onChange={setBudget} money/></>}
    <RButton p={p} title="Guardar" primary onPress={editor==='budget'?saveLimit:editor==='income'?addIncome:record}/><RButton p={p} title="Cancelar" onPress={()=>{setEditor(null);setContext(null);setEditingEntryId('');setEstimate(undefined);setSuggestedPaid(undefined)}}/></Panel>}
  <Panel p={p} style={{gap:16}}>
   <Row style={{justifyContent:'space-between'}}>
    <Pressable accessibilityRole="button" accessibilityLabel="Mes anterior" onPress={()=>setMonth(v=>screenCore.monthShift(v,-1))} style={pressed({width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:p.active},.94)}><RefIcon name="left" color={p.gold} size={20}/></Pressable>
    <Head p={p}>{copy.monthName(month).replace(/^./,c=>c.toUpperCase())}</Head>
    <Pressable accessibilityRole="button" accessibilityLabel="Mes siguiente" accessibilityState={{disabled:month>=today.slice(0,7)}} disabled={month>=today.slice(0,7)} onPress={()=>setMonth(v=>screenCore.monthShift(v,1))} style={pressed({width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:p.active,opacity:month>=today.slice(0,7)?.3:1},.94)}><RefIcon name="right" color={p.gold} size={20}/></Pressable>
   </Row>
   <View style={{alignItems:'center',gap:2}}><Hint p={p}>Ahorraste</Hint><RText p={p} style={{fontSize:42,lineHeight:48,fontWeight:'800',letterSpacing:-1.4,color:p.gold}}>{money(summary.saved)}</RText></View>
   <Row style={{alignItems:'stretch',gap:0}}>{([['Ingresos',summary.income],['Gastos',summary.paid],['Te queda',summary.balance]] as [string,number][]).map(([label,value],n)=><View key={label} style={{flex:1,minWidth:0,alignItems:'center',gap:4,borderLeftWidth:n?1:0,borderColor:p.line,paddingHorizontal:4}}><Hint p={p}>{label}</Hint><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:16.5,fontWeight:'800',color:label==='Te queda'&&value<0?'#EA886A':p.ink}}>{value<0?'−'+money(-value):money(value)}</Text></View>)}</Row>
   {!editor&&<Row><RButton p={p} primary icon="plus" title="Anotar compra" onPress={()=>begin()} style={{flex:1}}/><RButton p={p} icon="plus" title="Anotar ingreso" onPress={()=>{setContext(null);setEditingEntryId('');setEstimate(undefined);setDate(today);setIncome('');setIncomeName('');setEditor('income');onJump(0)}} style={{flex:1}}/></Row>}
   <Hint p={p}>No es tu saldo bancario. Se guarda solo en este dispositivo.{summary.missing>0?' Los gastos no incluyen compras sin monto pagado.':''}</Hint>
   {summary.count>0&&<View style={{borderRadius:12,backgroundColor:p.active,padding:12,gap:3}}><RText p={p} style={{fontSize:14,fontWeight:'700'}}>Lo simulado y lo real</RText><RText p={p} style={{fontSize:13,lineHeight:19}}>{'Ahorraste '+money(summary.paired)+' de '+money(summary.estimate)+' estimados en '+copy.plural(summary.count,'compra','compras')+'.'}</RText></View>}
  </Panel>
  <Panel p={p} style={{gap:13}}>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1}}><Head p={p}>En qué gastaste</Head></View><RButton p={p} title="Poner límite" onPress={()=>{setContext(null);setEditingEntryId('');setEstimate(undefined);setCategory('Otros');setBudget('');setEditor('budget');onJump(0)}}/></Row>
   {summary.groups.length?[...summary.groups].sort((a,b)=>b.paid-a.paid).map(g=>{const over=!!g.limit&&g.paid>g.limit,share=g.limit?g.paid/g.limit:summary.paid?g.paid/summary.paid:0;return <View key={g.category} style={{gap:6}}><Row style={{justifyContent:'space-between'}}><RText p={p} style={{fontWeight:'600'}}>{g.category}</RText><RText p={p} style={{fontWeight:'700'}}>{money(g.paid)}{g.limit?<RText p={p} style={{fontWeight:'500',color:p.muted}}> de {money(g.limit)}</RText>:null}</RText></Row><View style={{height:7,borderRadius:4,backgroundColor:p.bg,overflow:'hidden'}}><View style={{width:(Math.min(100,share*100)+'%') as `${number}%`,height:7,borderRadius:4,backgroundColor:over?'#EA886A':g.limit?p.gold:p.muted}}/></View>{g.limit?<Hint p={p}>{over?'Te pasaste por '+money(g.paid-g.limit):'Te quedan '+money(g.limit-g.paid)}</Hint>:null}</View>}):<Hint p={p}>Aún no hay compras ni límites este mes.</Hint>}
  </Panel>
  {busy&&progress}
  </>} right={<>
  {!editor&&goalCard}
  {monthEntries.length>0&&<Panel p={p}><Head p={p}>Compras del mes</Head>
   {monthEntries.slice(0,historyLimit).map(e=><View key={e.id} style={{gap:8,borderTopWidth:1,borderColor:p.line,paddingTop:10}}>
    <Pressable accessibilityRole="button" accessibilityLabel={e.name+', opciones'} accessibilityState={{expanded:openRow===e.id}} onPress={()=>setOpenRow(v=>v===e.id?'':e.id)} style={pressed({flexDirection:'row',alignItems:'center',gap:10,minHeight:48},.99)}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{e.name}</RText><Hint p={p}>{copy.date(e.date,today)} · {screenCore.bucket(e.category||'Otros')}{e.batchId?' · Cartola':''}</Hint></View><View style={{alignItems:'flex-end',gap:3}}><RText p={p} style={{fontWeight:'800'}}>{e.paid===undefined?'Sin monto':money(e.paid)}</RText>{e.amount>0&&<RText p={p} style={{fontSize:12.5,fontWeight:'700',color:p.gold}}>Ahorraste {money(e.amount)}</RText>}</View><RefIcon name={openRow===e.id?'down':'right'} size={17} color={p.muted}/></Pressable>
    {openRow===e.id&&<>
    {e.offerId&&all.some(o=>o.id===e.offerId)&&<RButton p={p} title="Ver beneficio original" onPress={()=>{const offer=all.find(o=>o.id===e.offerId);if(offer)openOffer(offer)}}/>}
    <Row><RButton p={p} title="Editar" onPress={()=>editPurchase(e)} style={{flex:1}}/><RButton p={p} title="Quitar" onPress={()=>Alert.alert('Eliminar compra',e.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>{setEntries(v=>v.filter(x=>x.id!==e.id));if(editingEntryId===e.id){setEditor(null);setEditingEntryId('');setEstimate(undefined);setSuggestedPaid(undefined)}}}])} style={{flex:1}}/></Row>
    </>}
   </View>)}
   {monthEntries.length>historyLimit&&<RButton p={p} title={'Mostrar más ('+historyLimit+' de '+monthEntries.length+')'} onPress={()=>setHistoryLimit(v=>v+30)}/>}
  </Panel>}
  {monthIncomes.length>0&&<Panel p={p}><Head p={p}>Ingresos del mes</Head>
   {monthIncomes.slice(0,incomeLimit).map(x=><View key={x.id} style={{gap:8,borderTopWidth:1,borderColor:p.line,paddingTop:10}}>
    <Pressable accessibilityRole="button" accessibilityLabel={x.name+', opciones'} accessibilityState={{expanded:openRow===x.id}} onPress={()=>setOpenRow(v=>v===x.id?'':x.id)} style={pressed({flexDirection:'row',alignItems:'center',gap:10,minHeight:48},.99)}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{x.name}</RText><Hint p={p}>{copy.date(x.date,today)}{x.batchId?' · Cartola':''}</Hint></View><RText p={p} style={{fontWeight:'800'}}>{money(x.amount)}</RText><RefIcon name={openRow===x.id?'down':'right'} size={17} color={p.muted}/></Pressable>
    {openRow===x.id&&<RButton p={p} title="Quitar" onPress={()=>Alert.alert('Eliminar ingreso',x.name,[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>patch(v=>({...v,incomes:v.incomes.filter(i=>i.id!==x.id)}))}])}/>}
   </View>)}
   {monthIncomes.length>incomeLimit&&<RButton p={p} title={'Mostrar más ('+incomeLimit+' de '+monthIncomes.length+')'} onPress={()=>setIncomeLimit(v=>v+30)}/>}
  </Panel>}
  {!editor&&tools}
  {!busy&&progress}
  </>}/>
  </>}
  {view==='simulator'&&<Columns left={
   <Panel p={p} style={{gap:13}}><Head p={p}>Calcula antes de comprar</Head>{context&&<Panel p={p} style={{gap:6,backgroundColor:p.active}}><RText p={p} style={{fontWeight:'800'}}>{context.name} · {context.bank}</RText><Hint p={p}>{context.discount} publicado. Confirma tope, mínimo y condiciones en la fuente.</Hint><RButton p={p} title="Ver condiciones del beneficio" onPress={()=>{const offer=all.find(o=>o.id===context.offerId);if(offer)openOffer(offer)}}/><RButton p={p} title="Quitar beneficio de origen" onPress={()=>{setContext(null);setRate('');setConfirm(false);setResult(null)}}/></Panel>}
    <Hint p={p}>Simulación manual, no certifica elegibilidad ni disponibilidad. Ingresa solo productos elegibles, sin envío ni cargos excluidos. Solo se guarda la compra si confirmas el registro.</Hint>
    <Choice p={p} label="Tipo de descuento" options={[{id:'direct',label:'Directo'},{id:'additional',label:'Adicional sobre subtotal rebajado'}]} value={kind} onChange={v=>{setKind(v);if(v!=='direct')setContext(null)}}/>
    <Input p={p} label="Monto original elegible ($)" value={amount} onChange={setAmount} money/>{kind==='additional'&&<Input p={p} label="Rebaja anterior ($)" value={prior} onChange={setPrior} money/>}
    <Input p={p} label="Descuento nuevo (%)" value={rate} onChange={v=>{setRate(v);if(context&&v!==context.rate)setContext(null)}} numeric/>
    <Input p={p} label="Compra mínima aplicable ($)" value={minimum} onChange={setMinimum} money placeholder="0 solo si no hay mínimo"/>
    <Choice p={p} label="Tope" options={[{id:'unknown',label:'No confirmado'},{id:'confirmed',label:'Tope o saldo restante confirmado'},{id:'unlimited',label:'Sin tope, confirmado en la fuente'}]} value={mode} onChange={setMode}/>
    {mode==='confirmed'&&<><Choice p={p} label="El tope se aplica por" options={[{id:'',label:'Sin confirmar'},{id:'transaction',label:'Transacción'},{id:'mesa',label:'Mesa completa'},{id:'account',label:'Cuenta'},{id:'card',label:'Tarjeta'},{id:'holder',label:'Titular'}]} value={scope} onChange={setScope}/><Choice p={p} label="Período del tope" options={[{id:'',label:'Sin confirmar'},{id:'purchase',label:'Compra'},{id:'daily',label:'Día'},{id:'weekly',label:'Semana'},{id:'monthly',label:'Mes'},{id:'campaign',label:'Campaña'}]} value={capPeriod} onChange={setCapPeriod}/><Input p={p} label="Tope o saldo disponible ($)" value={cap} onChange={setCap} money/></>}
    <Check p={p} checked={confirm} onPress={()=>setConfirm(!confirm)} label="Confirmé tarjeta, canal, vigencia, cupos y condiciones oficiales."/>
    <RButton p={p} primary title="Simular descuento" onPress={()=>setResult(validCalc)}/>
    {!wide&&outcome()}
   </Panel>} right={wide?<><Panel p={p} style={{gap:14,borderColor:result&&!('reason' in result)?p.gold:p.line}}><Head p={p}>Tu resultado</Head>{outcome()||<><Row style={{justifyContent:'space-between'}}><View><Hint p={p}>Ahorro estimado</Hint><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.muted}}>—</RText></View><View><Hint p={p}>Pagarías</Hint><RText p={p} style={{fontSize:24,fontWeight:'800',color:p.muted}}>—</RText></View></Row><Hint p={p}>Completa los datos y toca «Simular descuento». Aquí verás cuánto ahorras y cuánto pagarías.</Hint></>}</Panel>
   {picks.length>0&&<Panel p={p} style={{gap:0,paddingVertical:10}}><Head p={p}>Prueba con un descuento de hoy</Head>{picks.map((o,n)=><ListRow key={o.id} p={p} first={!n} icon="ranking" title={o.name.trim()} detail={o.discount+' · '+o.bank} onPress={()=>{const c=experience.offerContext(o,today,'simulate');if(c){setContext(c);setKind('direct');setRate(c.rate)}}}/>)}</Panel>}</>:null}/>}

 </>
}
function Disclosure({p,title,children,sub}:{p:Palette;title:string;children:React.ReactNode;sub?:string}){
 const [open,setOpen]=useState(false);
 return <View style={{gap:12}}><Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)} style={[ui.row,{minHeight:44}]}><View style={{flex:1}}><RText p={p} style={{fontSize:14,fontWeight:'700'}}>{title}</RText>{sub&&<Hint p={p}>{sub}</Hint>}</View><RefIcon name={open?'down':'right'} color={p.muted} size={18}/></Pressable>{open&&children}</View>;
}
export function AccountScreen({p,backup,today,entries,extra,patch,theme,openAppearance,openGogo,build,subscriptions,updateSubscriptions,goWatch,authProfile,setAuthProfile,businessWorkspace,updateBusiness,audience:chosen,setAudience,openOnboarding,onBusinessJump,authRestoring,authIssue,retryAuth}:{p:Palette;backup?:{snapshot:()=>BackupData;restore:(data:BackupData)=>void};today:string;entries:Entry[];extra:Extra;patch:Patch;theme:ThemeId;openAppearance:()=>void;openGogo?:()=>void;build:string;subscriptions:Subscriptions;updateSubscriptions:(f:(value:Subscriptions)=>Subscriptions)=>void;goWatch?:()=>void;authProfile:AuthProfile|null;setAuthProfile:(v:AuthProfile|null)=>void;businessWorkspace:BusinessWorkspace;updateBusiness:(f:(v:BusinessWorkspace)=>BusinessWorkspace)=>void;audience:Audience;setAudience:(v:Audience)=>void;openOnboarding?:()=>void;onBusinessJump:(y:number)=>void;authRestoring:boolean;authIssue:string;retryAuth:()=>void}){
 const audience:Audience=openBeta?'personas':chosen,wide=useWide();
 const [name,setName]=useState(extra.name),[editingName,setEditingName]=useState(false),[showPlans,setShowPlans]=useState(false),[feedback,setFeedback]=useState(false),[mood,setMood]=useState('');
 const summary=screenCore.summarize(entries,extra.budgets,extra.incomes,today.slice(0,7));
 const person=subscriptionCore.subscriptionView(subscriptions,'personas',today);
 const divide=<View style={{height:1,backgroundColor:p.line}}/>;
 const sendOpinion=(send:()=>void)=>mood||extra.feedback.trim()?send():Alert.alert('Elige una opción o escribe tu opinión');
 const setup=<Panel p={p} style={{paddingVertical:3,gap:0}}>
   {audience==='personas'&&<ListRow p={p} first icon="user" title="Tu nombre" detail={extra.name||'Sin agregar'} onPress={()=>{setName(extra.name);setEditingName(v=>!v)}}/>}
   {audience==='personas'&&editingName&&<View style={{gap:10,paddingBottom:14}}>
    <Input p={p} label="Nombre visible" value={name} onChange={setName} maxLength={60}/>
    <Hint p={p}>Así te saludamos en Inicio. No cambia tu identidad ni tu correo de acceso.</Hint>
    <RButton p={p} primary title="Guardar perfil" onPress={()=>{patch(x=>({...x,name:name.trim()}));setEditingName(false)}}/>
    <RButton p={p} title="Cancelar" onPress={()=>setEditingName(false)}/>
   </View>}
   {!!openOnboarding&&<ListRow p={p} first={audience!=='personas'} icon="benefits" title="Personalizar SaleGo" onPress={openOnboarding}/>}
   <ListRow p={p} first={!openOnboarding&&audience!=='personas'} icon="settings" title="Apariencia" detail={themeCore.themeLabel(theme)} onPress={openAppearance}/>
   {openGogo&&<ListRow p={p} icon="gogo" title="Gogo" onPress={openGogo}/>}
   {!!goWatch&&audience==='personas'&&<ListRow p={p} icon="bell" title="Avisos y comercios seguidos" onPress={goWatch}/>}
  </Panel>;
 const top=<>{openBeta?<Panel p={p} style={{gap:12,borderColor:p.gold}}>
   <Row style={{justifyContent:'space-between'}}><Head p={p}>Beta gratis</Head><RefIcon name="gogo" color={p.gold} size={25}/></Row>
   <RText p={p} style={{fontSize:14.5,lineHeight:22}}>{openAccounts?'Todo es gratis y la cuenta es opcional.':'Todo gratis y sin cuenta.'} Lo que anotes queda solo en este navegador: si borras sus datos, se pierde. Más abajo puedes guardar una copia.</RText>
   {!feedback&&<Row><RButton p={p} primary title="Compartir" icon="share" style={{flex:1}} onPress={()=>void shareText('Prueba SaleGo gratis: descuentos de tus bancos y control de gastos, sin crear una cuenta. '+globalThis.location?.origin)}/><RButton p={p} title="Dar mi opinión" style={{flex:1}} onPress={()=>setFeedback(true)}/></Row>}
   {feedback?<View style={{gap:12}}>
    <RText p={p} style={{fontWeight:'700'}}>¿Cómo te fue con SaleGo?</RText>
    <Segments p={p} value={mood} options={copy.MOODS} onChange={setMood}/>
    <Input p={p} label="¿Qué no entendiste o qué cambiarías?" value={extra.feedback} onChange={v=>patch(x=>({...x,feedback:v}))} maxLength={800}/>
    <Hint p={p}>Se abre tu correo con el mensaje listo para {legal.CONTACT}. Si prefieres, compártela con quien te invitó.</Hint>
    <RButton p={p} primary title="Enviar por correo" onPress={()=>sendOpinion(()=>{Linking.openURL(copy.opinionMail(legal.CONTACT,mood,extra.feedback)).catch(()=>Alert.alert('No se pudo abrir tu correo','Escríbenos a '+legal.CONTACT))})}/>
    <RButton p={p} title="Compartir de otra forma" icon="share" onPress={()=>sendOpinion(()=>void shareText(copy.opinion(mood,extra.feedback)))}/>
   </View>:null}
  </Panel>:<Segments p={p} value={audience} options={[{id:'personas',label:'Personas'},{id:'negocios',label:'Empresas'}]} onChange={v=>{setAudience(v as 'personas'|'negocios');setShowPlans(false);setFeedback(false);setEditingName(false)}}/>}</>;
 const plan=<>{(!openBeta||openAccounts)&&<AccountAccess p={p} profile={authProfile} onProfile={setAuthProfile} restoring={authRestoring} restoreIssue={authIssue} retryRestore={retryAuth} compact={openBeta||audience==='negocios'}/>}
  {audience==='negocios'?<BusinessAccount p={p} today={today} authProfile={authProfile} workspace={businessWorkspace} update={updateBusiness} subscriptions={subscriptions} updateSubscriptions={updateSubscriptions} openWeb={()=>web('?empresas')} onJump={onBusinessJump}/>:<>
  {!store&&<Panel p={p} style={{gap:11,borderColor:p.gold}}>
   <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>Suscripción</Head><RText p={p} style={{fontWeight:'800',color:p.gold}}>SaleGo Free · local</RText><Hint p={p}>Planes desde $1.990 / mes</Hint></View><RefIcon name="card" color={p.gold} size={30}/></Row>
   {person?.demo&&<Hint p={p}>Personas: {subscriptionCore.plan(person.demo.planId)?.name} · {person.demoStatus==='expired'?'simulación finalizada':'simulación guardada'}</Hint>}
   <RButton p={p} title={showPlans?'Ocultar planes':'Ver y gestionar suscripción'} primary onPress={()=>setShowPlans(v=>!v)}/>
   {!showPlans&&<Hint p={p}>Sin sesión de pago ni cobros reales vinculados.</Hint>}
  </Panel>}
  {!store&&showPlans&&<SubscriptionPanel p={p} today={today} subscriptions={subscriptions} update={updateSubscriptions} openWeb={()=>web()} audience="personas"/>}
  </>}</>;
 const interests=<><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{screenCore.CATEGORIES.map(v=><RButton key={v} p={p} title={v} active={extra.interests.includes(v)} onPress={()=>patch(x=>({...x,interests:x.interests.includes(v)?x.interests.filter(i=>i!==v):[...x.interests,v]}))}/>)}</View><Hint p={p}>Los intereses priorizan resultados en Inicio sin ocultar otros descuentos.</Hint></>;
 const more=<Panel p={p} style={{gap:10}}>
   {audience==='personas'&&!wide&&<><Disclosure p={p} title="Mis intereses">{interests}</Disclosure>{divide}</>}
   {audience==='personas'&&!!backup&&<><View><BackupRows p={p} today={today} {...backup}/></View>{divide}</>}
   <Disclosure p={p} title={openBeta?"Tus datos":"Privacidad y sesión"}><Hint p={p}>{openBeta?'Tu billetera, favoritos, ahorro y preferencias se guardan solo en este navegador. No pedimos credenciales bancarias ni números de tarjeta.':<>Tu billetera, favoritos, ahorro, borradores comerciales y preferencias no se sincronizan ni se vinculan al correo. {store?'La cuenta usa Firebase Authentication, de Google.':'El acceso de pruebas usa Firebase Authentication.'} Recordar sesión usa almacenamiento cifrado opcional; nunca vincula tus datos de la app a la identidad. No pedimos credenciales bancarias ni números de tarjeta.</>}</Hint><Hint p={p}>Versión del catálogo {build}</Hint></Disclosure>
   {divide}
   {!store&&<><NavigationRow p={p} icon="arrow" title="Abrir beta web" subtitle="Acceso independiente" onPress={()=>web()}/>{divide}</>}
   <LegalRow p={p}/>
   {!openBeta&&<>{divide}<NavigationRow p={p} icon="settings" title="Críticas y mejoras" onPress={()=>setFeedback(v=>!v)}/></>}
   {!openBeta&&feedback&&<><Hint p={p}>Tu opinión se guarda como borrador local. Puedes compartirla manualmente.</Hint><Input p={p} label="Tu sugerencia" value={extra.feedback} onChange={v=>patch(x=>({...x,feedback:v}))} maxLength={800}/><RButton p={p} title="Compartir sugerencia" onPress={()=>extra.feedback.trim()?void shareText('Sugerencia para SaleGo: '+extra.feedback.trim()):Alert.alert('Escribe tu sugerencia')}/></>}
  </Panel>;
 const activity=<Panel p={p} style={{gap:14}}><Head p={p}>Tu mes en SaleGo</Head><Row style={{alignItems:'stretch',gap:0}}>{([['Ahorraste',core.money(summary.saved)],['Compras anotadas',String(entries.filter(e=>e.date.slice(0,7)===today.slice(0,7)).length)],['Planes guardados',String(extra.plans.length)]] as [string,string][]).map(([label,value],n)=><View key={label} style={{flex:1,minWidth:0,gap:4,borderLeftWidth:n?1:0,borderColor:p.line,paddingLeft:n?16:0}}><Hint p={p}>{label}</Hint><RText p={p} style={{fontSize:22,fontWeight:'800',color:n?p.ink:p.gold}}>{value}</RText></View>)}</Row></Panel>;
 if(wide&&audience==='personas')return <Columns left={<>{top}{activity}{openBeta&&!openAccounts?more:plan}</>} right={<>{setup}{(!openBeta||openAccounts)&&more}<Panel p={p}><Head p={p}>Mis intereses</Head>{interests}</Panel></>}/>;
 return <>{top}{audience==='personas'&&setup}{plan}{audience==='negocios'&&setup}{more}</>
}
