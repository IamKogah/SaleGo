import React,{useEffect,useMemo,useState} from 'react';
import {AccessibilityInfo,Animated,Platform,Pressable,View} from 'react-native';
import {SvgXml} from 'react-native-svg';
import {Head,Hint,Palette,Panel,RefIcon,Row,RText,RButton,pressed,NavigationRow} from './ReferenceUI';
import {gogoCore,GogoAchievement,GogoMessage,GogoMood,GogoOutfit,GogoState} from './gogo-types';

const art:{svg:(p:Palette,outfit:GogoOutfit,mood:GogoMood)=>string}=require('./gogo-art');
export function GogoMascot({p,size=116,outfit='theme',mood='wave',animate=false,idle=false}:{p:Palette;size?:number;outfit?:GogoOutfit;mood?:GogoMood;animate?:boolean;idle?:boolean}){
 const xml=useMemo(()=>art.svg(p,outfit,mood),[p,outfit,mood]);
 const [bounce]=useState(()=>new Animated.Value(0));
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
  let sequence:Animated.CompositeAnimation|undefined;
  const react=()=>{sequence?.stop();bounce.setValue(0);sequence=Animated.sequence([Animated.timing(bounce,{...options,toValue:1}),Animated.timing(bounce,{...options,toValue:0})]);sequence.start()};
  react();
  // Occasional brief greeting, not an attention-demanding continuous loop.
  const timer=idle?setInterval(react,45000):undefined;
  return()=>{if(timer!==undefined)clearInterval(timer);sequence?.stop();bounce.setValue(0)};
 },[bounce,animate,reduce,mood,outfit,idle]);
 return <Animated.View pointerEvents="none" style={{width:size,height:size,transform:[{translateY:bounce.interpolate({inputRange:[0,1],outputRange:[0,-5]})},{scale:bounce.interpolate({inputRange:[0,1],outputRange:[1,1.04]})}]}}><SvgXml xml={xml} width={size} height={size}/></Animated.View>;
}
export function GogoLink({p,pending,onPress}:{p:Palette;pending:number;onPress:()=>void}){
 return <NavigationRow p={p} icon="gogo" title="Gogo · Asistente de ahorro" subtitle={pending?pending+' artículos programados pendientes':'Planifica compras y revisa tus hábitos'} onPress={onPress}/>;
}
export function GogoSettings({p,state,onChange,onOpen,compact=false}:{p:Palette;state:GogoState;onChange:(state:GogoState)=>void;onOpen?:()=>void;compact?:boolean}){
 return <View style={{gap:10}}>
  {!compact&&<Row style={{gap:10}}><GogoMascot p={p} size={66} outfit={state.outfit}/><View style={{flex:1,gap:3}}><Head p={p}>Gogo flotante</Head><Hint p={p}>Toca a Gogo para abrir el asistente. Arrástralo y se quedará en el lateral más cercano.</Hint></View></Row>}
  <Pressable accessibilityRole="switch" accessibilityState={{checked:state.floating}} onPress={()=>onChange({...state,floating:!state.floating})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.floating?'check':'gogo'} color={p.gold} size={21}/><RText p={p} style={{flex:1,fontWeight:'700'}}>Mostrar a Gogo sobre la app</RText><Hint p={p}>{state.floating?'Sí':'No'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityState={{checked:state.motion}} onPress={()=>onChange({...state,motion:!state.motion})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.motion?'check':'settings'} color={p.gold} size={21}/><RText p={p} style={{flex:1,fontWeight:'700'}}>Animaciones de Gogo</RText><Hint p={p}>{state.motion?'Activadas':'Desactivadas'}</Hint></Pressable>
  <RButton p={p} title="Restablecer posición" onPress={()=>onChange({...state,position:{x:1,y:1}})}/>
  {onOpen&&<RButton p={p} title="Abrir asistente y colección" onPress={onOpen} primary/>}
  <Hint p={p}>Puedes ocultarlo sin perder tus accesorios. Respeta el movimiento reducido del dispositivo.</Hint>
 </View>;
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
   <GogoSettings p={p} state={unlocked} onChange={onChange} compact/>
   <Hint p={p}>La colección y la posición se recuerdan en este dispositivo.</Hint>
  </View>}
  <Hint p={p}>Consejos basados en tu lista y registros locales. No garantiza descuentos ni te recomienda gastar más.</Hint>
 </Panel>;
}
