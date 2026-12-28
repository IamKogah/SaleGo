import React,{useState,useEffect,useRef} from 'react';
import {BankWord,bankLogos,TelecomMark,TelecomWord,telecomLogos} from './BankLogo';
import {Pressable,View,LinearGradient} from './drawn';
import {Linking,Platform,StyleSheet} from 'react-native';

import {Text,TextInput} from './text';
import {Alert} from './alert';
import Ionicons from './Glyph';
import Svg,{Path} from 'react-native-svg';
import type {Benefit} from './types';
import {core} from './types';
import MemberBenefitCard from './MemberBenefitCard';
import {discovery} from './discovery-types';
import {experience} from './experience-types';
import {copy} from './copy-types';
import {Back,ListRow,NavigationRow,Panel,Palette,RButton,pressed} from './ReferenceUI';
import {BankGrid} from './BankGrid';
import {Columns,Grid,useCols,useWide,Strip} from './layout';
import {wallet,programs,programCampaigns,publishedConvenios,WalletCard,CardType,Program,CampaignNotice,ProgramConvenio} from './wallet-types';

type Props={
 onJump:()=>void; p:Palette; banks:string[]; allBanks:string[]; cards:WalletCard[]; star:string; selectedPrograms:string[]; day:string; rows:Benefit[];
 onAdd:(c:WalletCard)=>void; onRemove:(c:WalletCard)=>void; onStar:(id:string)=>void; onToggleProgram:(id:string)=>void;
 onBrowse:(bank:string)=>void; onMove:(card:WalletCard,delta:number)=>void; renderCoupon:(o:Benefit)=>React.ReactNode;
 BankMark:React.ComponentType<{bank:string;size?:number;p:Palette}>; initialScreen?:'cards'|'programs'|'campaigns'; initialProgramKind?:Program['kind']; initialProgramId?:string; ready:boolean;memberSaved:string[];toggleMember:(id:string)=>void;goBenefits:()=>void;
};
const label=(c:WalletCard)=>[c.type,c.network,c.tier,c.plan].filter(Boolean).join(' · ')||'Banco';
const rowsStyle={flexDirection:'row' as const,alignItems:'center' as const,gap:8};
function Action({text,onPress,p,active=false,icon}:{text:string;onPress:()=>void;p:Palette;active?:boolean;icon?:React.ComponentProps<typeof Ionicons>['name']}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={[s.action,{backgroundColor:active?p.active:p.surface,borderColor:active?p.gold:p.line}]}>{icon&&<Ionicons name={icon} color={active?p.gold:p.muted} size={17}/>}<Text style={{color:active?p.gold:p.ink,fontWeight:'700',fontSize:13,textAlign:'center',flexShrink:1}}>{text}</Text></Pressable>;
}
function Face({card,star,today,chosen,focused}:{card:WalletCard;p:Palette;Mark:Props['BankMark'];star:boolean;today?:number;chosen?:boolean;focused?:boolean}){
 const tone=bankLogos[card.bank]?.tone||'#39445C';
 return <View style={[s.face,{backgroundColor:tone},(chosen||focused)&&{borderWidth:3,borderColor:chosen?'#FFE5A4':'#FFFFFF',padding:16}]}>
  <LinearGradient colors={['#00000020','transparent','#00000030']} start={{x:.05,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox="0 0 360 215" preserveAspectRatio="none">{Array.from({length:13},(_,i)=><Path key={i} d={`M-10 ${175+i*5} C130 ${160+i*6} 130 ${40+i*7} 240 ${82+i*5} S340 ${-10+i*7} 390 ${26+i*4}`} stroke="#FFE5A4" strokeWidth=".7" opacity={.64} fill="none"/>)}</Svg></View>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',height:30,gap:8}}><View style={[rowsStyle,{flex:1}]}>
    {bankLogos[card.bank]?<BankWord bank={card.bank}/>:<Text plain numberOfLines={1} adjustsFontSizeToFit style={{fontSize:17,fontWeight:'800',color:'#FFFFFF',flex:1}}>{card.bank}</Text>}
   </View><View style={rowsStyle}>{star&&<Ionicons name="star" color="#F2D36B" size={15}/>}{today!==undefined?<View style={{height:26,paddingHorizontal:11,borderRadius:13,justifyContent:'center',backgroundColor:today?'#FFFFFF':'#00000038'}}><Text style={{color:today?'#1B1814':'#FFFFFF',fontWeight:'800',fontSize:12.5}}>{today?today+' hoy':'Sin descuentos hoy'}</Text></View>:<Text style={{color:'#FFF',fontWeight:'700',fontSize:13}}>{card.tier||card.type}</Text>}</View></View>
  <View style={{position:'absolute',left:20,top:'44%',width:44,height:34,overflow:'hidden',borderRadius:6,borderWidth:1,borderColor:'#C29B58',backgroundColor:'#F0C96F'}}><LinearGradient colors={['#B68A3D','#F5D99A','#D7A957']} style={StyleSheet.absoluteFill}/><View style={{position:'absolute',left:13,width:16,borderLeftWidth:1,borderRightWidth:1,borderColor:'#AD884A',top:0,bottom:0}}/><View style={{position:'absolute',left:0,right:0,top:16,borderTopWidth:1,borderColor:'#AD884A'}}/></View>
  <View style={[rowsStyle,{justifyContent:'space-between'}]}><Text style={{color:'#FFF',fontSize:13,fontWeight:'700'}}>{today!==undefined?[card.type,card.tier,card.plan].filter(Boolean).join(' · '):copy.cardFooter(card)}</Text><Text style={{color:'#FFF',fontWeight:'800',fontSize:15}}>{card.network}</Text></View>
 </View>;
}
// SaleGo illustrations of memberships, not representations of official cards.
// Distinct icons, original color treatments, no account number, chip or barcode.
const programTones:Record<string,readonly [string,string]>={
 'las-condes':['#28474B','#14282D'],providencia:['#893F45','#46282F'],nunoa:['#366857','#1B3B36'],
 vitacura:['#4B5B82','#29354D'],huechuraba:['#5A6139','#303A25'],
 'lo-barnechea':['#6E563D','#3C2D25'],'la-florida':['#315F72','#1D3847'],penalolen:['#477254','#233D31'],'la-reina':['#67517B','#352846'],'la-cisterna':['#536486','#2D3851'],talagante:['#93683E','#4F3827'],'puente-alto':['#435E77','#263B4D'],renca:['#466C69','#273F3D'],'san-bernardo':['#835C47','#482E26'],coquimbo:['#467789','#24414C'],'san-pedro-de-la-paz':['#406A61','#243E39'],'puerto-montt':['#536A8F','#2C405E'],osorno:['#656D48','#393F2C'],entel:['#244F88','#192E51'],wom:['#674079','#362548'],claro:['#8B3944','#4B2631'],mundo:['#2B7068','#19413D'],'virgin-mobile':['#793F66','#47293D'],vtr:['#5D546F','#302D49'],gtd:['#49688A','#293C58'],telsur:['#547551','#2C4430'],movistar:['#356F77','#24404A']
};
const programIcon=(item:Program):React.ComponentProps<typeof Ionicons>['name']=>item.kind==='municipal'?'location-outline':'phone-portrait-outline';
function ProgramFace({item,saved,chosen,focused}:{item:Program;saved:boolean;chosen?:boolean;focused?:boolean}){
 const logo=item.kind==='telefonia'?telecomLogos[item.id]:undefined,tone=logo?[logo.tone,logo.tone] as const:programTones[item.id]||(['#42464B','#25282A'] as const);
 return <View style={[s.face,{backgroundColor:tone[1],borderColor:'#E9BD7066',padding:16},(chosen||focused)&&{borderWidth:3,borderColor:chosen?'#FFE5A4':'#FFFFFF',padding:14}]}>
  <LinearGradient colors={logo?['#00000020','transparent','#00000030']:[tone[0],tone[1]]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox="0 0 360 215" preserveAspectRatio="none">
   {Array.from({length:9},(_,i)=><Path key={i} d={item.kind==='municipal'?`M170 ${225+i*8} Q${244+i*7} ${20+i*12} 360 ${30+i*15}`:`M118 ${230+i*10} C220 ${220-i*4} 275 ${55+i*6} 385 ${22+i*11}`} stroke="#E9BD70" strokeWidth="1" opacity={.28} fill="none"/>)}
  </Svg></View>
  <View style={[rowsStyle,{justifyContent:'space-between',gap:8}]}>
   {logo?<View style={[rowsStyle,{flex:1,height:32,gap:9}]}><TelecomWord id={item.id}/>{logo.name&&<Text plain numberOfLines={1} style={{fontSize:19,fontWeight:'800',color:'#FFFFFF',flex:1}}>{item.name}</Text>}</View>:<Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:18,fontWeight:'800',color:'#FAF6EE',flex:1}}>{item.name}</Text>}
   <View style={[rowsStyle,{gap:4}]}>{saved&&<Ionicons name="checkmark-circle" size={19} color="#E9BD70"/>}<Ionicons name={programIcon(item)} size={21} color="#E9BD70"/></View>
  </View>
  <View style={{gap:4,maxWidth:'90%'}}>
   <Text style={{fontSize:12,fontWeight:'700',color:'#E9BD70'}}>{item.kind==='municipal'?'MUNICIPALIDAD':'TELECOMUNICACIONES'}</Text>
   <Text numberOfLines={2} style={{fontSize:22,fontWeight:'800',letterSpacing:-.6,color:'#FAF6EE'}}>{item.program}</Text>
  </View>
  <View style={[rowsStyle,{justifyContent:'space-between',gap:4}]}>
   <Text numberOfLines={1} style={{color:'#FAF6EE',fontSize:12,fontWeight:'700',flex:1}}>{saved?'Guardada en SaleGo':item.status==='unconfirmed'?'Portal por confirmar':'Ver convenios'}</Text>
   <Ionicons name="chevron-forward" color="#E9BD70" size={17}/>
  </View>
 </View>;
}
export default function WalletScreen(props:Props){
 const {p,banks,allBanks,cards,star,selectedPrograms,day,rows,onAdd,onRemove,onStar,onToggleProgram,onBrowse,onMove,renderCoupon,BankMark,ready,memberSaved,toggleMember,goBenefits}=props;
 const [screen,setScreen]=useState<'cards'|'programs'|'add'|'campaigns'>(props.initialScreen||'cards');
 const [chosen,setChosen]=useState<string>(''),[query,setQuery]=useState(''),[type,setType]=useState<CardType|''>(''),[network,setNetwork]=useState(''),[tier,setTier]=useState(''),[plan,setPlan]=useState('');
 const [opened,setOpened]=useState(''),[showAll,setShowAll]=useState(false),[showNext,setShowNext]=useState(false),[picked,setPicked]=useState<Partial<Record<Program['kind'],string>>>({}),[focus,setFocus]=useState('');
 // El foco del teclado se marca en la tarjeta: el contorno del navegador rodeaba también lo que queda tapado.
 const focusable=(id:string)=>({onFocus:()=>setFocus(id),onBlur:()=>setFocus('')});
 const [programOpened,setProgramOpened]=useState(props.initialProgramId||''),[programQuery,setProgramQuery]=useState('');
 const [programFilter,setProgramFilter]=useState<Program['kind']>(props.initialProgramKind||'municipal'),[onlySavedPrograms,setOnlySavedPrograms]=useState(false);
 const [benefitCategory,setBenefitCategory]=useState(''),[benefitQuery,setBenefitQuery]=useState('');
 const [programOrigin,setProgramOrigin]=useState<'cards'|'programs'>(props.initialProgramId?'cards':'programs'),[campaignOrigin,setCampaignOrigin]=useState<'cards'|'programs'>('cards');
 const deck=wallet.deck(cards,banks,star);
 const wide=useWide(),cols=useCols()-1;
 // Cada pantalla interna empieza arriba. En computador elegir una tarjeta cambia solo el panel de al lado: ahí no se mueve.
 const place=[screen,programOpened,chosen,wide?'':opened].join('|'),visited=useRef(place);
 useEffect(()=>{if(visited.current!==place){visited.current=place;props.onJump()}},[place]);
 const active=deck.find(c=>wallet.key(c)===opened);
 // En computador la billetera muestra a la vez las tarjetas y los descuentos de la elegida (o la favorita, o la que tiene más para hoy).
 const side=wide&&deck.length?active||(star?deck[0]:deck.reduce((a,b)=>wallet.walletDeals(rows,b,day).length>wallet.walletDeals(rows,a,day).length?b:a)):undefined;
 const activeProgram=programs.find(item=>item.id===programOpened);
 const municipal=wallet.programDeck(programs,selectedPrograms,'municipal');
 const directory=wallet.programDirectory(programs,selectedPrograms,{query:programQuery,kind:programFilter,onlySaved:onlySavedPrograms});
 const telecom=wallet.programDeck(programs,selectedPrograms,'telefonia');
 const campaigns=wallet.campaignNotices(programCampaigns,day);
 const [benefitLimit,setBenefitLimit]=useState(8);
 const moreBenefits=(total:number)=>total>benefitLimit&&<Action text={'Mostrar más ('+(total-benefitLimit)+')'} p={p} onPress={()=>setBenefitLimit(v=>v+12)}/>;
 const benefits=wallet.programBenefitView(programCampaigns,publishedConvenios,day,activeProgram?.id||'',benefitCategory,benefitQuery);
 const allPublished=activeProgram?wallet.programConvenios(publishedConvenios,day,activeProgram.id):[];
 // Los accesos sueltos solo ayudan cuando la ficha aún tiene pocos beneficios propios.
 const programLinks=(benefits.total>12?[]:activeProgram?.links||[]).filter(link=>core.safeURL(link.url)&&!allPublished.some(item=>item.url===link.url));
 const goPrograms=(kind:Program['kind'],onlySaved=false)=>{setProgramOpened('');setProgramQuery('');setProgramFilter(kind);setOnlySavedPrograms(onlySaved);setScreen('programs');};
 const openProgram=(id:string)=>{setProgramOrigin(screen==='cards'?'cards':'programs');setBenefitCategory('');setBenefitQuery('');setBenefitLimit(8);setProgramOpened(id);setScreen('programs');};
 const backPrograms=()=>{if(activeProgram){setProgramOpened('');if(programOrigin==='cards')setScreen('cards');}else setScreen('cards');};
 const openCampaigns=()=>{setCampaignOrigin(screen==='programs'?'programs':'cards');setScreen('campaigns');};
 const toSource=(url:string)=>{if(core.safeURL(url))Linking.openURL(url).catch(()=>Alert.alert('No se pudo abrir el sitio'));};
 const hint=(v:string)=><Text style={{color:p.muted,fontSize:13,lineHeight:19}}>{v}</Text>;
 const header=(v:string)=><Text style={{color:p.ink,fontSize:18,fontWeight:'800',letterSpacing:-.4}}>{v}</Text>;
 const panel=(children:React.ReactNode)=><View style={[s.panel,{borderColor:p.line,backgroundColor:p.surface}]}>{children}</View>;
 const options=(list:string[],value:string,select:(v:string)=>void)=><View style={s.wrap}>{list.map(v=><Action text={v||'Cualquiera'} key={v} p={p} active={value===v} onPress={()=>select(v)}/>)}</View>;
 const begin=()=>{setChosen('');setType('');setNetwork('');setTier('');setPlan('');setQuery('');setScreen('add');};
 const add=()=>{
  if(!ready)return;
  if(!chosen){Alert.alert('Selecciona un banco');return;}
  if(tier==='Infinite'&&network!=='Visa'){Alert.alert('Revisa la categoría','Infinite requiere Visa.');return;}
  const c={bank:chosen,type,network:type?network:'',tier:type?tier:'',plan:type?plan:''};
  if(type&&cards.some(v=>wallet.key(c)===wallet.key(v))||!type&&banks.includes(chosen)){Alert.alert('Ya está en tu billetera');return;}
  if(type&&cards.length>=30){Alert.alert('Límite de tarjetas','Puedes guardar hasta 30 tarjetas declaradas.');return;}
  onAdd(c);setScreen('cards');setOpened(wallet.key(c));setShowAll(false);
 };
 const programGrid=(items:Program[])=><Grid>{items.map(item=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.name+' · '+item.program+(selectedPrograms.includes(item.id)?' · Guardada':' · Consultar')} onPress={()=>openProgram(item.id)}><ProgramFace item={item} saved={selectedPrograms.includes(item.id)}/></Pressable>)}</Grid>;
 const programStack=(items:Program[],list=false,now?:Program)=>wide&&list?programGrid(items):<View style={{overflow:'visible'}}>{items.map((item,i)=><Pressable key={item.id} {...focusable(item.id)} accessibilityState={now?{selected:now.id===item.id}:undefined} accessibilityRole="button" accessibilityLabel={item.name+' · '+item.program+(selectedPrograms.includes(item.id)?' · Guardada':' · Consultar')} onPress={()=>now?setPicked(v=>({...v,[item.kind]:item.id})):openProgram(item.id)} style={[{height:i===items.length-1?undefined:57,zIndex:i,overflow:'visible'},s.quiet]}><ProgramFace item={item} saved={selectedPrograms.includes(item.id)} chosen={!!now&&items.length>1&&now.id===item.id} focused={focus===item.id}/></Pressable>)}</View>;
 const benefitCard=(item:CampaignNotice|ProgramConvenio)=>{
  const program=programs.find(p=>p.id===item.programId);
  const key=program?experience.memberKey(program.id,item.id):item.id;
  return <MemberBenefitCard key={key} p={p} day={day} item={item} program={program} saved={memberSaved.includes(key)} onSave={program?()=>toggleMember(key):undefined}/>;
 };
 // Guardada: primero los beneficios y los datos de la tarjeta al final. Sin guardar: al revés, para poder sumarla.
 const programInfo=activeProgram&&panel(<>{header(activeProgram.program+' · '+activeProgram.name)}
    {hint(activeProgram.note)}
    {hint(activeProgram.status==='unconfirmed'?'Portal pendiente de confirmar. No se verificaron descuentos individuales.':'Revisado el '+activeProgram.checked.split('-').reverse().join('/')+'. Confirma cada convenio en su fuente oficial.')}
    <Action p={p} text={selectedPrograms.includes(activeProgram.id)?'Quitar de mi billetera':'Guardar en mi billetera'} active={!selectedPrograms.includes(activeProgram.id)} icon={selectedPrograms.includes(activeProgram.id)?'remove-circle-outline':'add-circle-outline'} onPress={()=>onToggleProgram(activeProgram.id)}/>
    <Action p={p} text={activeProgram.status==='unconfirmed'?'Abrir enlace por confirmar':'Consultar beneficios oficiales'} icon="open-outline" onPress={()=>toSource(activeProgram.url)}/>
   </>);
 const askRemove=(c:WalletCard)=>Alert.alert('Quitar selección',c.type?'¿Quitar esta tarjeta declarada?':'¿Quitar este banco?', [{text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:()=>{onRemove(c);setOpened('')}}]);
 // Va a todo el ancho, bajo las tarjetas y los descuentos de hoy, para no dejar un hueco a la izquierda.
 const nextPanel=(c:WalletCard)=>{
  const seen=new Set(wallet.walletDeals(rows,c,day).map(o=>o.id)),tomorrow=new Date(Date.parse(day+'T12:00:00Z')+864e5).toISOString().slice(0,10),n=cols+1;
  const next=discovery.showcase(wallet.walletDeals(rows,c,tomorrow),tomorrow).filter(o=>!seen.has(o.id));
  return next.length>0&&panel(<>{header('Mañana se suman '+next.length+' con '+c.bank)}<Grid cols={n}>{next.slice(0,showNext?undefined:n*2).map(renderCoupon)}</Grid>{next.length>n*2&&!showNext&&<Action p={p} text={'Ver los '+next.length+' de mañana'} onPress={()=>setShowNext(true)}/>}</>);
 };
 // Beneficios de la comuna o compañía elegida, al lado de sus tarjetas.
 const programPanel=(item:Program,rowsShown:number)=>{
  const view=wallet.programBenefitView(programCampaigns,publishedConvenios,day,item.id,'',''),few=wallet.programSample(view,cols*rowsShown),links=(item.links||[]).filter(link=>core.safeURL(link.url)).slice(0,2);
  return panel(<><View style={[rowsStyle,{gap:12}]}>{item.kind==='telefonia'&&telecomLogos[item.id]?<TelecomMark id={item.id} size={44}/>:<View style={{width:44,height:44,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:(programTones[item.id]||['#42464B'])[0]}}><Ionicons name={programIcon(item)} size={23} color="#E9BD70"/></View>}<View style={{flex:1,minWidth:0,gap:2}}>{header(item.name)}{hint(item.program+' · '+(view.total?copy.plural(view.total,'beneficio','beneficios'):'sin beneficios revisados'))}</View><Action p={p} text="Sitio oficial" icon="open-outline" onPress={()=>toSource(item.url)}/></View>
   {few.length?<Grid cols={cols}>{few.map(benefitCard)}</Grid>:hint(item.status==='unconfirmed'?'Portal pendiente de confirmar.':'No publica sus beneficios de forma que podamos revisarlos. Consúltalos en su sitio oficial.')}
   {!few.length&&links.map(link=><Action key={link.url} text={link.label} p={p} icon="open-outline" onPress={()=>toSource(link.url)}/>)}
   <View style={rowsStyle}><View style={{flex:1}}><Action p={p} text={view.total>few.length?'Ver los '+view.total+' de '+item.name:'Abrir la ficha de '+item.name} onPress={()=>openProgram(item.id)}/></View><Action p={p} text="Quitar" icon="trash-outline" onPress={()=>onToggleProgram(item.id)}/></View>
  </>);
 };
 const sidePanel=(c:WalletCard)=>{
  const id=wallet.key(c),now=discovery.showcase(wallet.walletDeals(rows,c,day),day),max=cols*5;
  return <>
   {panel(<><View style={[rowsStyle,{gap:12}]}><BankMark bank={c.bank} size={44} p={p}/><View style={{flex:1,minWidth:0,gap:2}}>{header(c.bank)}{hint((c.type?label(c)+' · ':'')+copy.plural(now.length,'descuento','descuentos')+' para hoy')}</View><Action text={star===id?'Favorita':'Marcar favorita'} icon={star===id?'star':'star-outline'} active={star===id} p={p} onPress={()=>onStar(star===id?'':id)}/></View>
    {now.length?<Grid cols={cols}>{now.slice(0,showAll?undefined:max).map(renderCoupon)}</Grid>:hint('Hoy no hay descuentos confirmados con esta tarjeta. Revisa los de otros días.')}
    <View style={rowsStyle}>{now.length>max&&!showAll&&<View style={{flex:1}}><Action p={p} text={'Ver todos ('+now.length+')'} onPress={()=>setShowAll(true)}/></View>}<View style={{flex:1}}><Action p={p} text={'Buscar en '+c.bank} onPress={()=>onBrowse(c.bank)} icon="search-outline"/></View><Action p={p} text="Quitar" icon="trash-outline" onPress={()=>askRemove(c)}/></View>
   </>)}
   {c.type!==''&&cards.length>1&&<View style={rowsStyle}><Action text="↑ Subir" p={p} onPress={()=>onMove(c,-1)}/><Action text="↓ Bajar" p={p} onPress={()=>onMove(c,1)}/></View>}
  </>;
 };
 if(!ready)return <>{hint('Cargando tu billetera…')}</>;
 return <>
  {screen==='programs'&&<Back p={p} to={activeProgram&&programOrigin==='programs'?'Explorar':'Mi billetera'} onPress={backPrograms}/>}
  {screen==='campaigns'&&<><Back p={p} to={campaignOrigin==='programs'?'Explorar':'Mi billetera'} onPress={()=>setScreen(campaignOrigin)}/>{header('Campañas con requisitos')}{hint('Avisos separados de los beneficios bancarios. No acreditan inscripción, membresía, cupón, stock ni elegibilidad; no se cuentan como ahorro disponible.')}
   {campaigns.length?<Grid>{campaigns.map(benefitCard)}</Grid>:panel(hint('No hay campañas especiales revisadas recientemente. Consulta las fuentes de tus programas.'))}
  </>}
  {screen==='cards'&&(wide||!active)&&<>
   <Columns ratio={.56} left={<>
   {deck.length?<>
    <View style={{overflow:'visible'}}>{deck.map((c,i)=>{const n=wallet.walletDeals(rows,c,day).length;return <Pressable key={wallet.key(c)} {...focusable(wallet.key(c))} accessibilityRole="button" accessibilityState={wide?{selected:side===c}:undefined} accessibilityLabel={c.bank+' '+label(c)+', '+copy.plural(n,'descuento','descuentos')+' hoy'} onPress={()=>{setOpened(wallet.key(c));setShowAll(false);setShowNext(false)}} style={[{height:i===deck.length-1?undefined:62,zIndex:i,overflow:'visible'},s.quiet]}><Face card={c} p={p} Mark={BankMark} star={star===wallet.key(c)} today={n} chosen={!!side&&deck.length>1&&wallet.key(side)===wallet.key(c)} focused={focus===wallet.key(c)}/></Pressable>})}</View>
    <View style={rowsStyle}><RButton p={p} primary icon="plus" title="Agregar banco" onPress={begin} style={{flex:1}}/><RButton p={p} icon="benefits" title="Mis beneficios" onPress={goBenefits} style={{flex:1}}/></View>
   </>:<Panel p={p} style={{alignItems:'center',gap:12,paddingVertical:28}}><Ionicons name="card-outline" size={38} color={p.gold}/><Text style={{color:p.ink,fontSize:20,fontWeight:'800',letterSpacing:-.5,textAlign:'center'}}>Agrega tus bancos</Text><Text style={{color:p.muted,fontSize:14,lineHeight:21,textAlign:'center',maxWidth:290}}>Verás qué descuentos tienes hoy con cada uno. Nunca pedimos números de tarjeta ni claves.</Text><RButton p={p} primary icon="plus" title="Agregar banco" onPress={begin}/></Panel>}
  </>} right={side?sidePanel(side):null}/>
   {side&&nextPanel(side)}
   {([['municipal','Tarjetas vecinales','Agregar comuna',municipal.saved],['telefonia','Telefonía e internet','Agregar compañía',telecom.saved]] as [Program['kind'],string,string,Program[]][]).filter(x=>x[3].length).map(([kind,title,add,list])=>{const now=wide?list.find(x=>x.id===picked[kind])||list[0]:undefined,cards=<View key={kind} style={{gap:11,marginTop:6}}><View style={[rowsStyle,{justifyContent:'space-between'}]}>{header(title)}<Pressable accessibilityRole="button" accessibilityLabel={add} onPress={()=>goPrograms(kind)} hitSlop={6} style={pressed({minHeight:44,justifyContent:'center'})}><Text style={{color:p.gold,fontWeight:'700',fontSize:14.5}}>Agregar</Text></Pressable></View>{programStack(list,false,now)}</View>;return now?<Columns key={kind} ratio={.56} left={cards} right={programPanel(now,list.length>3?3:2)}/>:cards})}
   <View style={{gap:7}}>{hint(municipal.saved.length&&telecom.saved.length?'Más opciones':'Suma más beneficios')}<Panel p={p} style={{gap:0,paddingVertical:3}}>{[
     ...(municipal.saved.length?[]:[{icon:'pin' as const,title:'Tarjeta vecinal de tu comuna',go:()=>goPrograms('municipal')}]),
     ...(telecom.saved.length?[]:[{icon:'phone' as const,title:'Tu compañía de teléfono o internet',go:()=>goPrograms('telefonia')}]),
     ...(deck.length?[]:[{icon:'benefits' as const,title:'Mis beneficios',go:goBenefits}]),
     {icon:'ranking' as const,title:'Campañas con requisitos',go:openCampaigns},
    ].map((x,n)=><ListRow key={x.title} p={p} icon={x.icon} title={x.title} first={!n} onPress={x.go}/>)}</Panel></View>
  </>}
  {screen==='cards'&&!wide&&active&&<>
   <View style={[rowsStyle,{justifyContent:'space-between'}]}><Back p={p} to="Mi billetera" onPress={()=>setOpened('')}/><Action text={star===opened?'Favorita':'Marcar favorita'} icon={star===opened?'star':'star-outline'} active={star===opened} p={p} onPress={()=>onStar(star===opened?'':opened)}/></View>
   <Face card={active} p={p} Mark={BankMark} star={star===opened}/>{!!active.type&&hint(label(active))}{active.type!==''&&cards.length>1&&<View style={[rowsStyle,{justifyContent:'space-between'}]}><Action text="↑ Subir" p={p} onPress={()=>onMove(active,-1)}/>{hint((cards.findIndex(c=>wallet.key(c)===opened)+1)+' de '+cards.length)}<Action text="↓ Bajar" p={p} onPress={()=>onMove(active,1)}/></View>}
   {panel(<>{header(copy.plural(wallet.walletDeals(rows,active,day).length,'descuento','descuentos')+' para hoy')}
    {wallet.walletDeals(rows,active,day).length?discovery.showcase(wallet.walletDeals(rows,active,day),day).slice(0,showAll?undefined:3).map(renderCoupon):hint('Hoy no hay descuentos confirmados con esta tarjeta. Revisa los de otros días.')}
    {wallet.walletDeals(rows,active,day).length>3&&!showAll&&<Action p={p} text={'Ver todos ('+wallet.walletDeals(rows,active,day).length+')'} onPress={()=>setShowAll(true)}/>}
    <Action p={p} text={'Ver todos los de '+active.bank} onPress={()=>onBrowse(active.bank)} icon="search-outline"/>
    {active.bank==='Scotiabank'&&campaigns.some(x=>x.id==='scotia-jumbo-enero')&&<Action p={p} text="Jumbo enero · revisar inscripción" onPress={openCampaigns} icon="pricetag-outline"/>}
   </>)}
   <Action p={p} text="Quitar de mi billetera" icon="trash-outline" onPress={()=>askRemove(active)}/>
  </>}
  {screen==='add'&&<Back p={p} to="Mi billetera" onPress={()=>setScreen('cards')}/>}
  {screen==='add'&&<>
   <View style={{gap:4}}>{header(chosen?'¿Qué tarjeta tienes?':'Elige tu banco')}{hint(chosen?'Es opcional: sirve para mostrarte solo lo que aplica a tu tarjeta.':'Nunca pedimos números de tarjeta ni claves.')}</View>
   {!chosen&&<TextInput accessibilityLabel="Buscar banco" value={query} onChangeText={setQuery} placeholder="Buscar banco" placeholderTextColor={p.muted} style={[s.input,{color:p.ink,borderColor:p.line,backgroundColor:p.input}]}/>}
   {chosen?<View style={rowsStyle}><BankMark bank={chosen} p={p}/><Text style={{color:p.ink,flex:1,fontWeight:'700'}}>{chosen}</Text><Action text="Cambiar" p={p} onPress={()=>{setChosen('');setType('');setNetwork('');setTier('');setPlan('')}}/></View>:<BankGrid p={p} role="button" banks={allBanks.filter(b=>core.norm(b).includes(core.norm(query)))} selected={[]} cols={wide?6:3} Mark={BankMark} onPress={b=>{setChosen(b);setType('');setNetwork('');setTier('');setPlan('')}}/>}
   {!!chosen&&<Columns left={<>{options(['',...wallet.TYPES],type,v=>{setType(v as CardType|'');if(!v){setNetwork('');setTier('');setPlan('')}})}
    {chosen==='Banco de Chile'&&!!type&&<>{header('Red')}{options(wallet.NETWORKS,network,v=>{setNetwork(v);if(v!=='Visa'&&tier==='Infinite')setTier('')})}{header('Categoría')}{options(wallet.TIERS.filter(v=>v!=='Infinite'||network==='Visa'),tier,setTier)}{header('Plan (referencia)')}{options(wallet.PLANS,plan,setPlan)}{hint('El plan registrado no habilita promociones restringidas por sí solo.')}</>}
    <RButton p={p} primary title="Guardar en mi billetera" onPress={add}/>
   </>} right={wide?<Face card={{bank:chosen,type,network:type?network:'',tier:type?tier:'',plan:type?plan:''} as WalletCard} p={p} Mark={BankMark} star={false}/>:null}/>}
  </>}
  {screen==='programs'&&!activeProgram&&<>
   {header(programFilter==='municipal'?'Explorar tarjetas vecinales':'Explorar compañías')}
   {hint(programFilter==='municipal'?'Selecciona tu comuna o región.':'Selecciona tu compañía de telecomunicaciones.')}
   <View style={rowsStyle}>
    <TextInput accessibilityLabel={programFilter==='municipal'?'Buscar comuna o región':'Buscar compañía'} value={programQuery} onChangeText={setProgramQuery} placeholder={programFilter==='municipal'?'Comuna o región':'Compañía'} placeholderTextColor={p.muted} style={[s.input,{flex:1,color:p.ink,borderColor:p.line,backgroundColor:p.input}]} autoCorrect={false}/>
    {!!programQuery&&<Action text="Limpiar" p={p} onPress={()=>setProgramQuery('')}/>}
   </View>
   <View style={[rowsStyle,{justifyContent:'space-between',flexWrap:'wrap'}]}><Action text="Solo guardadas" icon={onlySavedPrograms?'checkmark-circle':'checkmark-circle-outline'} p={p} active={onlySavedPrograms} onPress={()=>setOnlySavedPrograms(v=>!v)}/>{hint(directory.count+(programFilter==='municipal'?(directory.count===1?' comuna':' comunas'):(directory.count===1?' compañía':' compañías')))}</View>
   {!!directory.groups.length&&<>{directory.groups.map(group=><View key={group.region} style={{gap:10}}>{header(group.region+' · '+group.items.length)}{programStack(group.items,true)}</View>)}</>}
   {!!directory.companies.length&&programStack(directory.companies,true)}
   {!directory.count&&panel(<>{header('Sin resultados')}{hint(onlySavedPrograms?'No hay tarjetas guardadas que coincidan con la selección.':programFilter==='municipal'?'Prueba otra comuna o región.':'Prueba otra compañía.')}{onlySavedPrograms&&<Action text="Ver todas" p={p} onPress={()=>setOnlySavedPrograms(false)}/>}</>)}
   {hint('Toca una tarjeta para consultar convenios y guardarla. Son accesos de SaleGo, no credenciales oficiales ni medios de pago.')}
   <Action text="Campañas con requisitos" icon="pricetag-outline" p={p} onPress={openCampaigns}/>
  </>}
  {screen==='programs'&&activeProgram&&<Columns ratio={.56} left={<>
   <ProgramFace item={activeProgram} saved={selectedPrograms.includes(activeProgram.id)}/>
   {(wide||!selectedPrograms.includes(activeProgram.id))&&programInfo}
   </>} right={<>
   {!!programLinks.length&&panel(<>{header('Accesos a convenios')}{programLinks.map(link=><View key={link.url} style={{gap:7,borderTopWidth:1,borderColor:p.line,paddingTop:10}}><Text style={{color:p.ink,fontSize:14,fontWeight:'700'}}>{link.label}</Text>{hint(link.note)}<Action text="Consultar convenio" p={p} icon="open-outline" onPress={()=>toSource(link.url)}/></View>)}</>)}
   {benefits.total>0&&<>
    {header(copy.plural(benefits.total,'beneficio','beneficios'))}
    <View style={rowsStyle}>
     <TextInput accessibilityLabel="Buscar beneficio de esta tarjeta" value={benefitQuery} onChangeText={v=>{setBenefitQuery(v);setBenefitLimit(8)}} placeholder="Buscar beneficio" placeholderTextColor={p.muted} style={[s.input,{flex:1,color:p.ink,borderColor:p.line,backgroundColor:p.input}]} autoCorrect={false}/>
     {!!benefitQuery&&<Action text="Limpiar" p={p} onPress={()=>setBenefitQuery('')}/>}
    </View>
    {benefits.categories.length>1&&<Strip>{['',...benefits.categories].map(category=><Action key={category} text={category||'Todas'} p={p} active={benefitCategory===category} onPress={()=>{setBenefitCategory(category);setBenefitLimit(8)}}/>)}</Strip>}
    {(!!benefitQuery||!!benefitCategory)&&hint(benefits.count+' de '+benefits.total+' beneficios')}
    {!benefits.count&&panel(<>{hint('No encontramos beneficios con esos filtros.')}<Action text="Limpiar filtros" p={p} onPress={()=>{setBenefitQuery('');setBenefitCategory('')}}/></>)}
   </>}
   {!!benefits.dated.length&&<>{benefits.undated.length>0&&header('Con fecha de término ('+benefits.dated.length+')')}<Grid cols={cols}>{benefits.dated.slice(0,benefitLimit).map(benefitCard)}</Grid>{moreBenefits(benefits.dated.length)}</>}
   {!!benefits.undated.length&&<>{benefits.dated.length>0&&header('Sin fecha publicada ('+benefits.undated.length+')')}{hint('Confirma que sigan vigentes antes de comprar.')}<Grid cols={cols}>{benefits.undated.slice(0,benefitLimit).map(benefitCard)}</Grid>{moreBenefits(benefits.undated.length)}</>}
   {!!benefits.datedServices.length&&<>{header('Beneficios de servicio con fecha ('+benefits.datedServices.length+')')}{hint('Sujeto a tu contrato; no equivale a un descuento general ni a ahorro registrado.')}<Grid cols={cols}>{benefits.datedServices.map(benefitCard)}</Grid></>}
   {!!benefits.services.length&&<>{header('Beneficios de servicio ('+benefits.services.length+')')}{hint('Incluye ventajas de plan, referidos o suscripciones adicionales. Revisa los futuros cargos y la vigencia antes de contratar.')}<Grid cols={cols}>{benefits.services.map(benefitCard)}</Grid></>}
   {!benefits.total&&hint('No hay fichas revisadas recientemente. Consulta el portal oficial; no se confirma vigencia de promociones.')}
   {!wide&&selectedPrograms.includes(activeProgram.id)&&programInfo}
   {hint('Guardar una membresía no demuestra que seas vecino o cliente. No pedimos RUT, códigos privados, credenciales ni números de tarjeta.')}
  </>}/>}
 </>;
}
const s=StyleSheet.create({
 quiet:(Platform.OS==='web'?{outlineStyle:'none'}:{}) as object,
 panel:{padding:14,borderRadius:19,borderWidth:1,gap:12},
 face:{aspectRatio:1.64,maxWidth:480,width:'100%',alignSelf:'center',overflow:'hidden',borderRadius:17,borderWidth:1,borderColor:'#FFFFFF40',padding:18,justifyContent:'space-between'},
 action:{minHeight:44,paddingHorizontal:10,paddingVertical:9,borderWidth:1,borderRadius:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
 wrap:{flexDirection:'row',flexWrap:'wrap',gap:7},
 input:{borderWidth:1,borderRadius:13,padding:12,fontSize:15},
});
