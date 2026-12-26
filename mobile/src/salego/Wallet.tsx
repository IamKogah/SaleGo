import React,{useState} from 'react';
import {Alert,Linking,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import Svg,{Path,SvgXml} from 'react-native-svg';
import type {Benefit} from './types';
import {core} from './types';
import {wallet,programs,programCampaigns,publishedConvenios,WalletCard,CardType,Program,CampaignNotice,ProgramConvenio} from './wallet-types';

type Palette={bg:string;surface:string;stub:string;ink:string;muted:string;line:string;gold:string;active:string;input:string;green:string;glow:string};
type Props={
 p:Palette; banks:string[]; allBanks:string[]; cards:WalletCard[]; star:string; selectedPrograms:string[]; day:string; rows:Benefit[];
 onAdd:(c:WalletCard)=>void; onRemove:(c:WalletCard)=>void; onStar:(id:string)=>void; onToggleProgram:(id:string)=>void;
 onBrowse:(bank:string)=>void; onMove:(card:WalletCard,delta:number)=>void; renderCoupon:(o:Benefit)=>React.ReactNode;
 BankMark:React.ComponentType<{bank:string;size?:number;p:Palette}>; initialScreen?:'cards'|'programs'|'campaigns'; ready:boolean;
};
const colors:Record<string,string>={'Santander':'#DB071B','BancoEstado':'#D94D00','Bci':'#0051C4','Banco Falabella':'#008346','MACHBANK':'#7026BC','Mercado Pago':'#0086BD','Banco de Chile':'#103371','Itaú':'#D76000','Scotiabank':'#B41538','Tenpo':'#00685F','Banco BICE':'#204E92','Banco Security':'#503B85'};
const label=(c:WalletCard)=>[c.type,c.network,c.tier,c.plan].filter(Boolean).join(' · ')||'Banco';
const rowsStyle={flexDirection:'row' as const,alignItems:'center' as const,gap:8};
const wordmarks:Record<string,string>=require('./wallet-wordmarks.json');
const wordWidths:Record<string,number>={'Banco de Chile':145,'Bci':65,'BancoEstado':145};
function Action({text,onPress,p,active=false,icon}:{text:string;onPress:()=>void;p:Palette;active?:boolean;icon?:React.ComponentProps<typeof Ionicons>['name']}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={[s.action,{backgroundColor:active?p.active:p.surface,borderColor:active?p.gold:p.line}]}>{icon&&<Ionicons name={icon} color={active?p.gold:p.muted} size={17}/>}<Text style={{color:active?p.gold:p.ink,fontWeight:'700',fontSize:13,textAlign:'center'}}>{text}</Text></Pressable>;
}
function Face({card,star}:{card:WalletCard;p:Palette;Mark:Props['BankMark'];star:boolean}){
 const tone=colors[card.bank]||'#39445C';
 return <View style={[s.face,{backgroundColor:tone}]}>
  <LinearGradient colors={['#00000020','transparent','#00000030']} start={{x:.05,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox="0 0 360 215" preserveAspectRatio="none">{Array.from({length:13},(_,i)=><Path key={i} d={`M-10 ${175+i*5} C130 ${160+i*6} 130 ${40+i*7} 240 ${82+i*5} S340 ${-10+i*7} 390 ${26+i*4}`} stroke="#FFE5A4" strokeWidth=".7" opacity={.64} fill="none"/>)}</Svg></View>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',height:30,gap:8}}><View style={[rowsStyle,{flex:1}]}>
    {wordmarks[card.bank]?<SvgXml xml={wordmarks[card.bank]} width={wordWidths[card.bank]} height={30}/>:<Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:17,fontWeight:'800',color:'#FFFFFF',flex:1}}>{card.bank}</Text>}
   </View><View style={rowsStyle}>{star&&<Ionicons name="star" color="#F2D36B" size={15}/>}<Text style={{color:'#FFF',fontWeight:'700',fontSize:13}}>{card.tier||card.type||'Banco'}</Text></View></View>
  <View style={{position:'absolute',left:20,top:'44%',width:44,height:34,overflow:'hidden',borderRadius:6,borderWidth:1,borderColor:'#C29B58'}}><LinearGradient colors={['#B68A3D','#F5D99A','#D7A957']} style={StyleSheet.absoluteFill}/><View style={{position:'absolute',left:13,width:16,borderLeftWidth:1,borderRightWidth:1,borderColor:'#AD884A',top:0,bottom:0}}/><View style={{position:'absolute',left:0,right:0,top:16,borderTopWidth:1,borderColor:'#AD884A'}}/></View>
  <View style={[rowsStyle,{justifyContent:'space-between'}]}><Text style={{color:'#FFF',fontSize:13,fontWeight:'700'}}>{card.type||''}{card.plan?' · '+card.plan:''}</Text><Text style={{color:'#FFF',fontWeight:'800',fontSize:15}}>{card.network}</Text></View>
 </View>;
}
// SaleGo illustrations of memberships, not representations of official cards.
// Distinct icons, original color treatments, no account number, chip or barcode.
const programTones:Record<string,readonly [string,string]>={
 'las-condes':['#28474B','#14282D'],providencia:['#893F45','#46282F'],nunoa:['#366857','#1B3B36'],
 vitacura:['#4B5B82','#29354D'],huechuraba:['#5A6139','#303A25'],
 'lo-barnechea':['#6E563D','#3C2D25'],'la-florida':['#315F72','#1D3847'],penalolen:['#477254','#233D31'],'la-reina':['#67517B','#352846'],'la-cisterna':['#536486','#2D3851'],talagante:['#93683E','#4F3827'],'puente-alto':['#435E77','#263B4D'],renca:['#466C69','#273F3D'],'san-bernardo':['#835C47','#482E26'],coquimbo:['#467789','#24414C'],'san-pedro-de-la-paz':['#406A61','#243E39'],'puerto-montt':['#536A8F','#2C405E'],osorno:['#656D48','#393F2C'],entel:['#244F88','#192E51'],wom:['#674079','#362548'],claro:['#8B3944','#4B2631']
};
const programIcon=(item:Program):React.ComponentProps<typeof Ionicons>['name']=>item.kind==='municipal'?'location-outline':'phone-portrait-outline';
function ProgramFace({item,saved}:{item:Program;saved:boolean}){
 const tone=programTones[item.id]||(['#42464B','#25282A'] as const);
 return <View style={[s.face,{backgroundColor:tone[1],borderColor:'#E9BD7066',padding:16}]}>
  <LinearGradient colors={[tone[0],tone[1]]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={StyleSheet.absoluteFill}><Svg width="100%" height="100%" viewBox="0 0 360 215" preserveAspectRatio="none">
   {Array.from({length:9},(_,i)=><Path key={i} d={item.kind==='municipal'?`M170 ${225+i*8} Q${244+i*7} ${20+i*12} 360 ${30+i*15}`:`M118 ${230+i*10} C220 ${220-i*4} 275 ${55+i*6} 385 ${22+i*11}`} stroke="#E9BD70" strokeWidth="1" opacity={.28} fill="none"/>)}
  </Svg></View>
  <View style={[rowsStyle,{justifyContent:'space-between',gap:8}]}>
   <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:18,fontWeight:'800',color:'#FAF6EE',flex:1}}>{item.name}</Text>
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
 const {p,banks,allBanks,cards,star,selectedPrograms,day,rows,onAdd,onRemove,onStar,onToggleProgram,onBrowse,onMove,renderCoupon,BankMark,ready}=props;
 const [screen,setScreen]=useState<'cards'|'programs'|'add'|'campaigns'>(props.initialScreen||'cards');
 const [chosen,setChosen]=useState<string>(''),[query,setQuery]=useState(''),[type,setType]=useState<CardType|''>(''),[network,setNetwork]=useState(''),[tier,setTier]=useState(''),[plan,setPlan]=useState('');
 const [opened,setOpened]=useState(''),[showAll,setShowAll]=useState(false);
 const [programOpened,setProgramOpened]=useState(''),[programQuery,setProgramQuery]=useState('');
 const deck=wallet.deck(cards,banks,star);
 const active=deck.find(c=>wallet.key(c)===opened);
 const activeProgram=programs.find(item=>item.id===programOpened);
 const municipal=wallet.programDeck(programs,selectedPrograms,'municipal');
 const programGroups=wallet.programRegions([...municipal.saved,...municipal.available],programQuery);
 const telecom=wallet.programDeck(programs,selectedPrograms,'telefonia');
 const campaigns=wallet.campaignNotices(programCampaigns,day);
 const datedProgram=activeProgram?wallet.campaignNotices(programCampaigns,day,activeProgram.id):[];
 const undatedProgram=activeProgram?wallet.programConvenios(publishedConvenios,day,activeProgram.id):[];
 const programLinks=(activeProgram?.links||[]).filter(link=>core.safeURL(link.url)&&!undatedProgram.some(item=>item.url===link.url));
 const goPrograms=()=>{setProgramOpened('');setProgramQuery('');setScreen('programs');};
 const openProgram=(id:string)=>{setProgramOpened(id);setScreen('programs');};
 const openCampaigns=()=>setScreen('campaigns');
 const toSource=(url:string)=>{if(core.safeURL(url))Linking.openURL(url).catch(()=>Alert.alert('No se pudo abrir el sitio'));};
 const hint=(v:string)=><Text style={{color:p.muted,fontSize:13,lineHeight:19}}>{v}</Text>;
 const header=(v:string)=><Text style={{color:p.ink,fontSize:18,fontWeight:'800',letterSpacing:-.4}}>{v}</Text>;
 const panel=(children:React.ReactNode)=><View style={[s.panel,{borderColor:p.line,backgroundColor:p.surface}]}>{children}</View>;
 const options=(list:string[],value:string,select:(v:string)=>void)=><View style={s.wrap}>{list.map(v=><Action text={v||'No especificado'} key={v} p={p} active={value===v} onPress={()=>select(v)}/>)}</View>;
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
 const programStack=(items:Program[])=><View style={{overflow:'visible'}}>{items.map((item,i)=><Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.name+' · '+item.program+(selectedPrograms.includes(item.id)?' · Guardada':' · Consultar')} onPress={()=>openProgram(item.id)} style={{height:i===items.length-1?undefined:57,zIndex:i,overflow:'visible'}}><ProgramFace item={item} saved={selectedPrograms.includes(item.id)}/></Pressable>)}</View>;
 const campaignCard=(item:CampaignNotice)=><View key={item.id} style={[s.panel,{backgroundColor:p.surface,borderColor:p.line}]}>
  <View style={[rowsStyle,{justifyContent:'space-between',flexWrap:'wrap'}]}><Text style={{color:p.muted,fontSize:12,fontWeight:'700'}}>{item.category} · {item.provider}</Text><View style={{borderRadius:10,backgroundColor:p.active,paddingHorizontal:8,paddingVertical:4}}><Text style={{color:p.ink,fontSize:11,fontWeight:'700'}}>{item.status==='announcement'?'Anuncio · confirma':'Requiere acceso'}</Text></View></View>
  {header(item.name)}<Text style={{color:p.ink,fontSize:25,fontWeight:'800',letterSpacing:-.5}}>{item.discount}</Text>
  <Text style={{color:p.ink,fontSize:13,fontWeight:'700'}}>{item.requirement}</Text>
  {hint(item.windowLabel)}{hint(item.terms)}
  <Action text="Ver fuente oficial" p={p} icon="open-outline" onPress={()=>toSource(item.url)}/>
 </View>;
 const convenioCard=(item:ProgramConvenio)=><View key={item.id} style={[s.panel,{backgroundColor:p.surface,borderColor:p.line}]}>
  <View style={[rowsStyle,{justifyContent:'space-between',flexWrap:'wrap'}]}><Text style={{color:p.muted,fontSize:12,fontWeight:'700'}}>{item.category}</Text><View style={{borderRadius:10,backgroundColor:p.active,paddingHorizontal:8,paddingVertical:4}}><Text style={{color:p.ink,fontSize:11,fontWeight:'700'}}>Vigencia sin confirmar</Text></View></View>
  {header(item.name)}<Text style={{color:p.ink,fontSize:21,fontWeight:'800',letterSpacing:-.4}}>{item.offerLabel}</Text>
  <Text style={{color:p.ink,fontSize:13,fontWeight:'700'}}>{item.requirement}</Text>
  {hint(item.terms)}
  <Action text="Consultar condiciones oficiales" p={p} icon="open-outline" onPress={()=>toSource(item.url)}/>
 </View>;
 if(!ready)return <>{hint('Cargando tu billetera…')}</>;
 return <>
  {screen==='programs'&&<View style={rowsStyle}><Action text={activeProgram?'Volver a convenios':'Volver a mis tarjetas'} icon="arrow-back" p={p} onPress={()=>{if(activeProgram)setProgramOpened('');else setScreen('cards')}}/></View>}
  {screen==='campaigns'&&<><Action text="Volver a mi billetera" icon="arrow-back" p={p} onPress={()=>{setOpened('');setScreen('cards')}}/>{header('Campañas con requisitos')}{hint('Avisos separados de los beneficios bancarios. No acreditan inscripción, membresía, cupón, stock ni elegibilidad; no se cuentan como ahorro disponible.')}
   {campaigns.length?campaigns.map(campaignCard):panel(hint('No hay campañas especiales revisadas recientemente. Consulta las fuentes de tus programas.'))}
  </>}
  {screen==='cards'&&!active&&<>
   <View style={[rowsStyle,{justifyContent:'space-between'}]}><Text style={{color:p.ink,fontSize:14,fontWeight:'700'}}>Mis tarjetas</Text><Action text="+ Agregar" p={p} onPress={begin}/></View>
   {deck.length?<View style={{overflow:'visible'}}>{deck.map((c,i)=><Pressable key={wallet.key(c)} accessibilityRole="button" accessibilityLabel={c.bank+' '+label(c)} onPress={()=>{setOpened(wallet.key(c));setShowAll(false)}} style={{height:i===deck.length-1?undefined:55,zIndex:i,overflow:'visible'}}><Face card={c} p={p} Mark={BankMark} star={star===wallet.key(c)}/></Pressable>)}</View>:panel(<>{header('Agrega tu primer banco')}{hint('Registra tus tarjetas sin número, CVV ni claves.')}<Action p={p} text="Agregar banco o tarjeta" onPress={begin} icon="add-circle-outline" active/></>)}
   {hint('Selecciona una tarjeta para ver beneficios o cambiar su posición.')}
   <View style={[rowsStyle,{justifyContent:'space-between',flexWrap:'wrap',marginTop:8}]}>{header('Tarjetas vecinales y clubes')}<Action text="Explorar" icon="add-circle-outline" p={p} onPress={goPrograms}/></View>
   {!!municipal.saved.length&&<>{header('Municipalidades')}{programStack(municipal.saved)}</>}
   {!!telecom.saved.length&&<>{header('Telecomunicaciones')}{programStack(telecom.saved)}</>}
   {!municipal.saved.length&&!telecom.saved.length&&hint('Guarda tu tarjeta vecinal o tu club de telefonía para consultar los convenios desde la billetera.')}
   <Action text="Campañas con requisitos" icon="pricetag-outline" p={p} onPress={openCampaigns}/>
  </>}
  {screen==='cards'&&active&&<>
   <View style={[rowsStyle,{justifyContent:'space-between'}]}><Action text="Volver" icon="arrow-back" p={p} onPress={()=>setOpened('')}/><Action text={star===opened?'Favorita':'Marcar favorita'} icon={star===opened?'star':'star-outline'} active={star===opened} p={p} onPress={()=>onStar(star===opened?'':opened)}/></View>
   <Face card={active} p={p} Mark={BankMark} star={star===opened}/>{hint(label(active))}{active.type!==''&&cards.length>1&&<View style={[rowsStyle,{justifyContent:'space-between'}]}><Action text="↑ Subir" p={p} onPress={()=>onMove(active,-1)}/>{hint((cards.findIndex(c=>wallet.key(c)===opened)+1)+' de '+cards.length)}<Action text="↓ Bajar" p={p} onPress={()=>onMove(active,1)}/></View>}
   {panel(<>{header('Beneficios de hoy')}{hint('Calendario y compatibilidad conocida. Confirma cupos, condiciones y tu tarjeta antes de comprar.')}
    {wallet.walletDeals(rows,active,day).length?wallet.walletDeals(rows,active,day).slice(0,showAll?undefined:3).map(renderCoupon):hint('No hay beneficios verificados para hoy con esta selección.')}
    {wallet.walletDeals(rows,active,day).length>3&&!showAll&&<Action p={p} text={'Ver todos ('+wallet.walletDeals(rows,active,day).length+')'} onPress={()=>setShowAll(true)}/>}
    <Action p={p} text="Explorar beneficios de este banco" onPress={()=>onBrowse(active.bank)} icon="search-outline"/>
    {active.bank==='Scotiabank'&&campaigns.some(x=>x.id==='scotia-jumbo-enero')&&<Action p={p} text="Jumbo enero · revisar inscripción" onPress={openCampaigns} icon="pricetag-outline"/>}
   </>)}
   <Action p={p} text="Quitar de mi billetera" icon="trash-outline" onPress={()=>Alert.alert('Quitar selección',active.type?'¿Quitar esta tarjeta declarada?':'¿Quitar este banco?', [{text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:()=>{onRemove(active);setOpened('')}}])}/>
  </>}
  {screen==='add'&&panel(<>
   {header('Agregar banco o tarjeta')}{hint('No pedimos datos bancarios sensibles.')}
   <TextInput accessibilityLabel="Buscar banco" value={query} onChangeText={setQuery} placeholder="Buscar banco" placeholderTextColor={p.muted} style={[s.input,{color:p.ink,borderColor:p.line,backgroundColor:p.input}]}/>
   {chosen?<View style={rowsStyle}><BankMark bank={chosen} p={p}/><Text style={{color:p.ink,flex:1,fontWeight:'700'}}>{chosen}</Text><Action text="Cambiar" p={p} onPress={()=>{setChosen('');setType('');setNetwork('');setTier('');setPlan('')}}/></View>:allBanks.filter(b=>b.toLowerCase().includes(query.toLowerCase())).map(b=><Pressable key={b} accessibilityRole="button" onPress={()=>{setChosen(b);setType('');setNetwork('');setTier('');setPlan('')}} style={[rowsStyle,{paddingVertical:9,borderBottomWidth:1,borderColor:p.line}]}><BankMark bank={b} p={p}/><Text style={{flex:1,color:p.ink,fontWeight:'600'}}>{b}</Text><Ionicons name="chevron-forward" size={19} color={p.muted}/></Pressable>)}
   {!!chosen&&<>{header('Tipo de tarjeta')}{options(['',...wallet.TYPES],type,v=>{setType(v as CardType|'');if(!v){setNetwork('');setTier('');setPlan('')}})}
    {chosen==='Banco de Chile'&&!!type&&<>{header('Red')}{options(wallet.NETWORKS,network,v=>{setNetwork(v);if(v!=='Visa'&&tier==='Infinite')setTier('')})}{header('Categoría')}{options(wallet.TIERS.filter(v=>v!=='Infinite'||network==='Visa'),tier,setTier)}{header('Plan (referencia)')}{options(wallet.PLANS,plan,setPlan)}{hint('El plan registrado no habilita promociones restringidas por sí solo.')}</>}
    <Action p={p} active text="Guardar en billetera" onPress={add}/>
   </>}
   <Action p={p} text="Cancelar" onPress={()=>setScreen('cards')}/>
  </>)}
  {screen==='programs'&&!activeProgram&&<>
   {header('Tarjetas vecinales')}{hint('Consulta convenios publicados por tu comuna. El municipio determina quién puede usar la credencial.')}
   <TextInput accessibilityLabel="Buscar comuna o región" value={programQuery} onChangeText={setProgramQuery} placeholder="Buscar comuna o región" placeholderTextColor={p.muted} style={[s.input,{color:p.ink,borderColor:p.line,backgroundColor:p.input}]} autoCorrect={false}/>
   {programGroups.map(group=><View key={group.region} style={{gap:10}}>{header(group.region+' · '+group.items.length)}{programStack(group.items)}</View>)}
   {!programGroups.length&&hint('No encontramos comunas con esa búsqueda.')}
   {header('Clubes de telecomunicaciones')}{hint('Consulta los beneficios de tu compañía; las condiciones dependen de tu cuenta.')}
   {programStack([...telecom.saved,...telecom.available])}
   {hint('Toca cualquier tarjeta para ver sus convenios y guardarla. Las tarjetas son accesos de SaleGo, no credenciales oficiales ni medios de pago.')}
   <Action text="Campañas con requisitos" icon="pricetag-outline" p={p} onPress={openCampaigns}/>
  </>}
  {screen==='programs'&&activeProgram&&<>
   <ProgramFace item={activeProgram} saved={selectedPrograms.includes(activeProgram.id)}/>
   {panel(<>{header(activeProgram.program+' · '+activeProgram.name)}
    {activeProgram.region&&hint(activeProgram.region)}
    {hint(activeProgram.note)}
    {hint(activeProgram.status==='unconfirmed'?'Portal pendiente de confirmar. No se verificaron descuentos individuales.':'Consulta las condiciones de cada convenio en la fuente oficial.')}
    <Action p={p} text={selectedPrograms.includes(activeProgram.id)?'Quitar de mi billetera':'Guardar en mi billetera'} active={!selectedPrograms.includes(activeProgram.id)} icon={selectedPrograms.includes(activeProgram.id)?'remove-circle-outline':'add-circle-outline'} onPress={()=>onToggleProgram(activeProgram.id)}/>
    <Action p={p} text={activeProgram.status==='unconfirmed'?'Abrir enlace por confirmar':'Consultar beneficios oficiales'} icon="open-outline" onPress={()=>toSource(activeProgram.url)}/>
   </>)}
   {!!programLinks.length&&panel(<>{header('Accesos a convenios')}{programLinks.map(link=><View key={link.url} style={{gap:7,borderTopWidth:1,borderColor:p.line,paddingTop:10}}><Text style={{color:p.ink,fontSize:14,fontWeight:'700'}}>{link.label}</Text>{hint(link.note)}<Action text="Consultar convenio" p={p} icon="open-outline" onPress={()=>toSource(link.url)}/></View>)}</>)}
   {!!datedProgram.length&&<>{header('Campañas con fecha ('+datedProgram.length+')')}{hint('Revisa días de canje, plan, requisitos y disponibilidad; la fecha no garantiza cupo ni elegibilidad.')}{datedProgram.map(campaignCard)}</>}
   {!!undatedProgram.length&&<>{header('Convenios publicados ('+undatedProgram.length+')')}{hint('La fuente no informa fecha final. Confirma vigencia antes de comprar; no se cuentan como descuentos activos ni de enero.')}{undatedProgram.map(convenioCard)}</>}
   {!datedProgram.length&&!undatedProgram.length&&hint('No hay fichas revisadas recientemente. Consulta el portal oficial; no se confirma vigencia de promociones.')}
   {hint('Guardar una membresía no demuestra que seas vecino o cliente. No pedimos RUT, códigos privados, credenciales ni números de tarjeta.')}
  </>}
 </>;
}
const s=StyleSheet.create({
 panel:{padding:14,borderRadius:19,borderWidth:1,gap:12},
 face:{aspectRatio:1.64,maxWidth:480,width:'100%',alignSelf:'center',overflow:'hidden',borderRadius:17,borderWidth:1,borderColor:'#FFFFFF40',padding:18,justifyContent:'space-between'},
 action:{minHeight:40,paddingHorizontal:10,paddingVertical:9,borderWidth:1,borderRadius:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
 wrap:{flexDirection:'row',flexWrap:'wrap',gap:7},
 input:{borderWidth:1,borderRadius:13,padding:12,fontSize:15},
});
