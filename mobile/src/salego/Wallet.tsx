import React,{useState} from 'react';
import {Alert,Linking,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import Svg,{Path,SvgXml} from 'react-native-svg';
import type {Benefit} from './types';
import {core} from './types';
import {wallet,programs,WalletCard,CardType,Program} from './wallet-types';

type Palette={bg:string;surface:string;stub:string;ink:string;muted:string;line:string;gold:string;active:string;input:string;green:string;glow:string};
type Props={
 p:Palette; banks:string[]; allBanks:string[]; cards:WalletCard[]; star:string; selectedPrograms:string[]; day:string; rows:Benefit[];
 onAdd:(c:WalletCard)=>void; onRemove:(c:WalletCard)=>void; onStar:(id:string)=>void; onToggleProgram:(id:string)=>void;
 onBrowse:(bank:string)=>void; onMove:(card:WalletCard,delta:number)=>void; renderCoupon:(o:Benefit)=>React.ReactNode;
 BankMark:React.ComponentType<{bank:string;size?:number;p:Palette}>; initialScreen?:'cards'|'programs'; ready:boolean;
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
export default function WalletScreen(props:Props){
 const {p,banks,allBanks,cards,star,selectedPrograms,day,rows,onAdd,onRemove,onStar,onToggleProgram,onBrowse,onMove,renderCoupon,BankMark,ready}=props;
 const [screen,setScreen]=useState<'cards'|'programs'|'add'>(props.initialScreen||'cards');
 const [chosen,setChosen]=useState<string>(''),[query,setQuery]=useState(''),[type,setType]=useState<CardType|''>(''),[network,setNetwork]=useState(''),[tier,setTier]=useState(''),[plan,setPlan]=useState('');
 const [opened,setOpened]=useState(''),[showAll,setShowAll]=useState(false);
 const deck=wallet.deck(cards,banks,star);
 const active=deck.find(c=>wallet.key(c)===opened);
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
 const programRow=(item:Program)=><View key={item.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:12,gap:8}}>
  <View style={rowsStyle}><View style={{width:43,height:43,borderRadius:13,backgroundColor:p.active,alignItems:'center',justifyContent:'center'}}><Ionicons name={item.kind==='municipal'?'location-outline':'phone-portrait-outline'} color={p.gold} size={23}/></View><View style={{flex:1}}><Text style={{color:p.ink,fontSize:15,fontWeight:'800'}}>{item.name}</Text><Text style={{color:p.muted,fontSize:12}}>{item.program}</Text></View><Pressable accessibilityRole="checkbox" accessibilityLabel={'Guardar '+item.program+' '+item.name} accessibilityState={{checked:selectedPrograms.includes(item.id)}} onPress={()=>ready&&onToggleProgram(item.id)} hitSlop={8}><Ionicons name={selectedPrograms.includes(item.id)?'checkmark-circle':'add-circle-outline'} size={27} color={selectedPrograms.includes(item.id)?p.gold:p.muted}/></Pressable></View>
  {hint(item.note)}<Action text={item.status==='unconfirmed'?'Abrir enlace por confirmar':'Consultar fuente oficial'} icon="open-outline" p={p} onPress={()=>{if(core.safeURL(item.url))Linking.openURL(item.url).catch(()=>Alert.alert('No se pudo abrir el sitio'));}}/>
 </View>;
 if(!ready)return <>{hint('Cargando tu billetera…')}</>;
 return <>
  {screen==='programs'&&<View style={rowsStyle}><Action text="Volver a mis tarjetas" icon="arrow-back" p={p} onPress={()=>setScreen('cards')}/></View>}
  {screen==='cards'&&!active&&<>
   <View style={[rowsStyle,{justifyContent:'space-between'}]}><Text style={{color:p.ink,fontSize:14,fontWeight:'700'}}>Mis tarjetas</Text><Action text="+ Agregar" p={p} onPress={begin}/></View>
   {deck.length?<View style={{overflow:'visible'}}>{deck.map((c,i)=><Pressable key={wallet.key(c)} accessibilityRole="button" accessibilityLabel={c.bank+' '+label(c)} onPress={()=>{setOpened(wallet.key(c));setShowAll(false)}} style={{height:i===deck.length-1?undefined:55,zIndex:i,overflow:'visible'}}><Face card={c} p={p} Mark={BankMark} star={star===wallet.key(c)}/></Pressable>)}</View>:panel(<>{header('Agrega tu primer banco')}{hint('Registra tus tarjetas sin número, CVV ni claves.')}<Action p={p} text="Agregar banco o tarjeta" onPress={begin} icon="add-circle-outline" active/></>)}
   {hint('Selecciona una tarjeta para ver beneficios o cambiar su posición.')}<Action text="Municipalidades y telefonía" icon="ticket-outline" p={p} onPress={()=>setScreen('programs')}/>
  </>}
  {screen==='cards'&&active&&<>
   <View style={[rowsStyle,{justifyContent:'space-between'}]}><Action text="Volver" icon="arrow-back" p={p} onPress={()=>setOpened('')}/><Action text={star===opened?'Favorita':'Marcar favorita'} icon={star===opened?'star':'star-outline'} active={star===opened} p={p} onPress={()=>onStar(star===opened?'':opened)}/></View>
   <Face card={active} p={p} Mark={BankMark} star={star===opened}/>{hint(label(active))}{active.type!==''&&cards.length>1&&<View style={[rowsStyle,{justifyContent:'space-between'}]}><Action text="↑ Subir" p={p} onPress={()=>onMove(active,-1)}/>{hint((cards.findIndex(c=>wallet.key(c)===opened)+1)+' de '+cards.length)}<Action text="↓ Bajar" p={p} onPress={()=>onMove(active,1)}/></View>}
   {panel(<>{header('Beneficios de hoy')}{hint('Calendario y compatibilidad conocida. Confirma cupos, condiciones y tu tarjeta antes de comprar.')}
    {wallet.walletDeals(rows,active,day).length?wallet.walletDeals(rows,active,day).slice(0,showAll?undefined:3).map(renderCoupon):hint('No hay beneficios verificados para hoy con esta selección.')}
    {wallet.walletDeals(rows,active,day).length>3&&!showAll&&<Action p={p} text={'Ver todos ('+wallet.walletDeals(rows,active,day).length+')'} onPress={()=>setShowAll(true)}/>}
    <Action p={p} text="Explorar beneficios de este banco" onPress={()=>onBrowse(active.bank)} icon="search-outline"/>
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
  {screen==='programs'&&<>
   {panel(<>{header('Tarjetas municipales')}{hint('Guarda las credenciales que ya tienes. La municipalidad confirma los requisitos y convenios vigentes.')}{programs.filter(x=>x.kind==='municipal').sort((a,b)=>Number(selectedPrograms.includes(b.id))-Number(selectedPrograms.includes(a.id))).map(programRow)}</>)}
   {panel(<>{header('Telefonía')}{hint('Accede a los programas de fidelización de tu compañía.')}{programs.filter(x=>x.kind==='telefonia').sort((a,b)=>Number(selectedPrograms.includes(b.id))-Number(selectedPrograms.includes(a.id))).map(programRow)}</>)}
   {hint('Estos accesos abren los portales originales. Los descuentos individuales todavía no se incorporan al contador ni al ranking de SaleGo. Guardar una membresía no acredita que eres cliente o vecino.')}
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
