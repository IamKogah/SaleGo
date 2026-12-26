import React,{useEffect,useMemo,useState} from 'react';
import {AccessibilityInfo,Animated,AppState,Platform,Pressable,View} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {Head,Hint,Palette,Panel,RefIcon,Row,RText,RButton,pressed,NavigationRow} from './ReferenceUI';
import {gogoCore,GogoAchievement,GogoMessage,GogoMood,GogoOutfit,GogoState,GogoSmartTip} from './gogo-types';

const art:{svg:(p:Palette,outfit:GogoOutfit,mood:GogoMood,blink?:boolean)=>string}=require('./gogo-art');
export function useGogoForeground(){
 const [active,setActive]=useState(()=>AppState.currentState!=='background'&&AppState.currentState!=='inactive');
 useEffect(()=>{const sub=AppState.addEventListener('change',value=>setActive(value!=='background'&&value!=='inactive'));return()=>sub.remove()},[]);
 return active;
}
export function useGogoMotion(enabled:boolean){
 const [reduce,setReduce]=useState(true);
 const active=useGogoForeground();
 useEffect(()=>{
  if(!enabled)return;
  if(Platform.OS==='web'&&typeof window!=='undefined'&&typeof window.matchMedia==='function'){
   const query=window.matchMedia('(prefers-reduced-motion: reduce)');
   const update=()=>setReduce(query.matches);
   // Initial sync scheduled to avoid an extra synchronous render during the effect.
   const timer=setTimeout(update,0);
   query.addEventListener?.('change',update);
   return()=>{clearTimeout(timer);query.removeEventListener?.('change',update)};
  }
  let mounted=true;
  if(typeof AccessibilityInfo.isReduceMotionEnabled==='function')AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(mounted)setReduce(v)}).catch(()=>{});
  const sub=typeof AccessibilityInfo.addEventListener==='function'?AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce):undefined;
  return()=>{mounted=false;sub?.remove?.()};
 },[enabled]);
 return enabled&&active&&!reduce;
}
export function GogoMascot({p,size=116,outfit='theme',mood='wave',animate=false,idle=false}:{p:Palette;size?:number;outfit?:GogoOutfit;mood?:GogoMood;animate?:boolean;idle?:boolean}){
 const motion=useGogoMotion(animate);
 const [blink,setBlink]=useState(false);
 const xml=useMemo(()=>art.svg(p,outfit,mood,motion&&blink),[p,outfit,mood,motion,blink]);
 const [bounce]=useState(()=>new Animated.Value(0));
 useEffect(()=>{
  bounce.setValue(0);
  if(!motion)return;
  let sequence:Animated.CompositeAnimation|undefined,blinkTimer:ReturnType<typeof setTimeout>|undefined;
  const makeBlink=()=>{setBlink(true);if(blinkTimer)clearTimeout(blinkTimer);blinkTimer=setTimeout(()=>setBlink(false),130)};
  const react=(greeting:boolean)=>{
   sequence?.stop();bounce.setValue(0);
   const options={duration:greeting?280:850,useNativeDriver:Platform.OS!=='web',isInteraction:false};
   sequence=Animated.sequence([Animated.timing(bounce,{...options,toValue:greeting?1:.35}),Animated.timing(bounce,{...options,toValue:0})]);sequence.start();
   makeBlink();
  };
  const entrance=setTimeout(()=>react(true),250);
  const breathe=idle?setInterval(()=>react(false),12000):undefined;
  const greet=idle?setInterval(()=>react(true),45000):undefined;
  return()=>{clearTimeout(entrance);if(breathe)clearInterval(breathe);if(greet)clearInterval(greet);if(blinkTimer)clearTimeout(blinkTimer);sequence?.stop();bounce.setValue(0)};
 },[bounce,motion,mood,outfit,idle]);
 return <Animated.View pointerEvents="none" style={{width:size,height:size,transform:[{translateY:bounce.interpolate({inputRange:[0,1],outputRange:[0,-2]})},{scale:bounce.interpolate({inputRange:[0,1],outputRange:[1,1.035]})}]}}><SvgXml xml={xml} width={size} height={size}/></Animated.View>;
}
export function GogoLink({p,pending,onPress}:{p:Palette;pending:number;onPress:()=>void}){
 return <NavigationRow p={p} icon="gogo" title="Gogo · Asistente de ahorro" subtitle={pending?pending+' artículos programados pendientes':'Planifica compras y revisa tus hábitos'} onPress={onPress}/>;
}
export function GogoSettings({p,state,onChange,onOpen,compact=false}:{p:Palette;state:GogoState;onChange:(state:GogoState)=>void;onOpen?:()=>void;compact?:boolean}){
 return <View style={{gap:10}}>
  {!compact&&<Row style={{gap:10}}><GogoMascot p={p} size={66} outfit={state.outfit}/><View style={{flex:1,gap:3}}><Head p={p}>Gogo flotante</Head><Hint p={p}>Toca a Gogo para abrir el asistente. Arrástralo y se quedará en el lateral más cercano.</Hint></View></Row>}
  <Pressable accessibilityRole="switch" accessibilityState={{checked:state.floating}} onPress={()=>onChange({...state,floating:!state.floating})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.floating?'check':'gogo'} color={p.gold} size={21}/><RText p={p} style={{flex:1,fontWeight:'700'}}>Mostrar a Gogo sobre la app</RText><Hint p={p}>{state.floating?'Sí':'No'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityState={{checked:state.motion}} onPress={()=>onChange({...state,motion:!state.motion})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.motion?'check':'settings'} color={p.gold} size={21}/><RText p={p} style={{flex:1,fontWeight:'700'}}>Animaciones de Gogo</RText><Hint p={p}>{state.motion?'Activadas':'Desactivadas'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityLabel="Consejos de Gogo" accessibilityState={{checked:state.smartTips}} onPress={()=>onChange({...state,smartTips:!state.smartTips})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.smartTips?'check':'gogo'} color={p.gold} size={21}/><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>Consejos de Gogo</RText><Hint p={p}>Un globo útil al día como máximo.</Hint></View><Hint p={p}>{state.smartTips?'Sí':'No'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityLabel="Modo discreto" accessibilityState={{checked:state.discreet}} onPress={()=>onChange({...state,discreet:!state.discreet})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.discreet?'check':'settings'} color={p.gold} size={21}/><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>Modo discreto</RText><Hint p={p}>Se asoma desde el lateral tras 30 segundos sin interacción.</Hint></View><Hint p={p}>{state.discreet?'Sí':'No'}</Hint></Pressable>
  <RButton p={p} title="Restablecer posición" onPress={()=>onChange({...state,position:{x:1,y:1}})}/>
  {onOpen&&<RButton p={p} title="Abrir asistente y colección" onPress={onOpen} primary/>}
  <Hint p={p}>Puedes ocultarlo sin perder tus accesorios. Respeta el movimiento reducido del dispositivo.</Hint>
 </View>;
}
export function GogoPanel({p,state,progress,tip,smartTips,onSmartTip,onChange,onList,onBenefits,onSavings}:{p:Palette;state:GogoState;progress:GogoAchievement[];tip:GogoMessage;smartTips:GogoSmartTip[];onSmartTip:(tip:GogoSmartTip)=>void;onChange:(state:GogoState)=>void;onList:()=>void;onBenefits:()=>void;onSavings:()=>void}){
 const [collection,setCollection]=useState(false);
 const unlocked=gogoCore.reconcile(state,progress);
 const action=tip.action==='list'?{title:'Ver lista de compras',go:onList}:tip.action==='benefits'?{title:'Ver agenda de hoy',go:onBenefits}:{title:'Ver mi ahorro',go:onSavings};
 const looks:[GogoOutfit,string][]=[['theme','Por apariencia'],['classic','Sin accesorios']];
 const equip=(outfit:GogoOutfit)=>onChange(gogoCore.choose(unlocked,outfit));
 const selected=unlocked.outfit;
 return <Panel p={p} style={{gap:11}}>
  <Row style={{alignItems:'center',gap:9}}>
   <GogoMascot p={p} size={104} outfit={selected} mood={tip.mood} animate={unlocked.motion}/>
   <View style={{flex:1,minWidth:0,gap:5}}>
    <Head p={p}>¡Hola! Soy Gogo</Head><RText p={p} style={{lineHeight:20}}>{tip.message}</RText>
   </View>
  </Row>
  <RButton p={p} title={action.title} onPress={action.go} primary/>
  {smartTips.length>0&&<View style={{borderTopWidth:1,borderColor:p.line,paddingTop:9,gap:6}}>
   <Head p={p}>Consejos de hoy</Head>
   {smartTips.slice(0,3).map(t=><NavigationRow key={t.key} p={p} icon={t.action==='list'?'cart':t.action==='savings'?'wallet':'gogo'} title={t.title} subtitle={t.message} onPress={()=>onSmartTip(t)}/>)}
  </View>}
  <Pressable accessibilityRole="button" accessibilityState={{expanded:collection}} onPress={()=>setCollection(v=>!v)} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,borderTopWidth:1,borderColor:p.line,paddingTop:8})}>
   <View style={{flex:1}}><RText p={p} style={{fontWeight:'800'}}>Mi colección de Gogo</RText><Hint p={p}>{unlocked.unlocked.length} de {progress.length} accesorios especiales desbloqueados</Hint></View><RefIcon name={collection?'down':'right'} color={p.gold} size={18}/>
  </Pressable>
  {collection&&<View style={{gap:9}}>
   <Hint p={p}>Colecciona accesorios organizando tus ahorros, sin compras ni pagos. Los accesorios de cada tema son gratuitos.</Hint>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{looks.map(([id,label])=><RButton key={id} p={p} active={selected===id} title={label} onPress={()=>equip(id)} style={{flexGrow:1}}/>)}</View>
   {progress.map(a=>{
    const available=unlocked.unlocked.includes(a.id),active=selected===a.id;
    return <View key={a.id} style={{borderColor:active?p.gold:p.line,borderWidth:1,borderRadius:14,padding:9,gap:7}}>
     <Row><View style={{width:52,height:52,alignItems:'center',justifyContent:'center'}}><GogoMascot p={p} outfit={a.id} size={52}/></View><View style={{flex:1,minWidth:0,gap:3}}><RText p={p} style={{fontWeight:'800'}}>{a.label}</RText><Hint p={p}>{a.description}</Hint><Hint p={p}>{available?'Desbloqueado':a.current+' de '+a.target+' · Bloqueado'}</Hint></View></Row>
     {available&&<RButton p={p} title={active?'Equipado':'Equipar'} active={active} onPress={()=>equip(a.id)}/>}
    </View>;
   })}
   <GogoSettings p={p} state={unlocked} onChange={onChange} compact/>
   <Hint p={p}>La colección y la posición se recuerdan en este dispositivo.</Hint>
  </View>}
  <Hint p={p}>Consejos basados en tu lista y registros locales. No garantiza descuentos ni te recomienda gastar más.</Hint>
 </Panel>;
}
