import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Platform,Pressable,View} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {Head,Hint,Palette,Panel,RefIcon,Row,RText,RButton,pressed} from './ReferenceUI';
import {gogoCore,GogoAchievement,GogoMessage,GogoMood,GogoOutfit,GogoState} from './gogo-types';

const art:{svg:(p:Palette,outfit:GogoOutfit,mood:GogoMood)=>string}=require('./gogo-art');
export function GogoMascot({p,size=116,outfit='theme',mood='wave',animate=false}:{p:Palette;size?:number;outfit?:GogoOutfit;mood?:GogoMood;animate?:boolean}){
 const xml=useMemo(()=>art.svg(p,outfit,mood),[p,outfit,mood]);
 const bounce=useRef(new Animated.Value(0)).current;
 const [reduce,setReduce]=useState(true);
 useEffect(()=>{
  if(!animate)return;
  let mounted=true;
  // Web implementations may lack these native accessibility methods.
  if(typeof AccessibilityInfo.isReduceMotionEnabled==='function'){
   AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(mounted)setReduce(v)}).catch(()=>{});
  }
  const sub=typeof AccessibilityInfo.addEventListener==='function'?AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce):undefined;
  return()=>{mounted=false;sub?.remove?.()};
 },[animate]);
 useEffect(()=>{
  bounce.setValue(0);
  if(!animate||reduce)return;
  const options={duration:220,useNativeDriver:Platform.OS!=='web',isInteraction:false};
  // A short entrance/reaction, no continuous motion, no interaction blocking.
  const sequence=Animated.sequence([Animated.timing(bounce,{...options,toValue:1}),Animated.timing(bounce,{...options,toValue:0})]);
  sequence.start();
  return()=>{sequence.stop();bounce.setValue(0)};
 },[bounce,animate,reduce,mood,outfit]);
 return <Animated.View pointerEvents="none" style={{width:size,height:size,transform:[{translateY:bounce.interpolate({inputRange:[0,1],outputRange:[0,-5]})},{scale:bounce.interpolate({inputRange:[0,1],outputRange:[1,1.04]})}]}}><SvgXml xml={xml} width={size} height={size}/></Animated.View>;
}
export function GogoLink({p,pending,onPress,outfit='theme'}:{p:Palette;pending:number;onPress:()=>void;outfit?:GogoOutfit}){
 return <Pressable accessibilityRole="button" accessibilityLabel="Gogo, asistente de ahorro" onPress={onPress} style={pressed({flexDirection:'row',alignItems:'center',minHeight:58,gap:10,paddingVertical:5})}>
  <View style={{width:44,height:44,borderRadius:13,backgroundColor:p.active,justifyContent:'center',alignItems:'center'}}><GogoMascot p={p} size={42} outfit={outfit}/></View>
  <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800'}}>Gogo · Asistente de ahorro</RText><Hint p={p}>{pending?pending+' artículos programados pendientes':'Planifica compras y revisa tus hábitos'}</Hint></View><RefIcon name="right" color={p.muted} size={19}/>
 </Pressable>;
}
export function GogoPanel({p,state,progress,tip,onChange,onList,onBenefits,onSavings}:{p:Palette;state:GogoState;progress:GogoAchievement[];tip:GogoMessage;onChange:(state:GogoState)=>void;onList:()=>void;onBenefits:()=>void;onSavings:()=>void}){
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
   <Pressable accessibilityRole="checkbox" accessibilityState={{checked:unlocked.motion}} onPress={()=>onChange({...unlocked,motion:!unlocked.motion})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:8})}><RefIcon name={unlocked.motion?'check':'settings'} color={p.gold} size={20}/><RText p={p} style={{flex:1}}>Animaciones de Gogo</RText><Hint p={p}>{unlocked.motion?'Activadas':'Desactivadas'}</Hint></Pressable>
   <Hint p={p}>Gogo respeta el ajuste de movimiento reducido del dispositivo. La colección se recuerda en este dispositivo.</Hint>
  </View>}
  <Hint p={p}>Consejos basados en tu lista y registros locales. No garantiza descuentos ni te recomienda gastar más.</Hint>
 </Panel>;
}
