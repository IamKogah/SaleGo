import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Pressable,View} from './drawn';
import {Animated,Easing,Keyboard,PanResponder,Platform,StyleSheet} from 'react-native';

import {Text} from './text';
import type {Palette} from './ReferenceUI';
import {GogoMascot,useGogoForeground,useGogoMotion} from './Gogo';
import {gogoCore,GogoPosition,GogoSmartTip,GogoState} from './gogo-types';

const SIZE=gogoCore.FLOAT_SIZE;
const movement=(dx:number,dy:number)=>Math.abs(dx)+Math.abs(dy)>7;
const nativeDriver=Platform.OS!=='web';
type Margins={top:number;bottom:number;left:number;right:number};
type Props={tuck?:Animated.Value;p:Palette;state:GogoState;margins:Margins;today:string;tips:GogoSmartTip[];onTipShown:(tip:GogoSmartTip,day:string)=>void;onTip:(tip:GogoSmartTip)=>void;onMove:(position:GogoPosition)=>void;onOpen:()=>void;onOptions:()=>void};

// «z z z» que suben desde su cabeza hacia el centro de la pantalla. Sin animaciones, quedan fijas.
function Snore({p,breath,moving,right}:{p:Palette;breath:Animated.Value;moving:boolean;right:boolean}){
 return <Animated.View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{position:'absolute',top:-17,[right?'left':'right']:-19,width:34,height:34}}>
  {[0,1,2].map(i=>{
   const from=i*.22,side=right?-1:1;
   return <Animated.Text key={i} allowFontScaling={false} style={{position:'absolute',bottom:i*8,[right?'right':'left']:4+i*8,fontSize:11+i*3,lineHeight:14+i*3,fontWeight:'900',color:p.gold,textShadowColor:p.bg,textShadowRadius:4,textShadowOffset:{width:0,height:0},
    opacity:moving?breath.interpolate({inputRange:[0,from+.02,from+.16,.86,1],outputRange:[0,0,1,1,0]}):1,
    transform:moving?[{translateY:breath.interpolate({inputRange:[0,1],outputRange:[3,-4]})},{translateX:breath.interpolate({inputRange:[0,1],outputRange:[0,side*2]})}]:[]}}>z</Animated.Text>;
  })}
 </Animated.View>;
}

// In-app overlay only. The pressable mascot and the small contextual tip receive touches.
export default function GogoFloating({tuck,p,state,margins,today,tips,onTipShown,onTip,onMove,onOpen,onOptions}:Props){
 const [layout,setLayout]=useState({width:0,height:0});
 const [drag,setDrag]=useState<GogoPosition|null>(null);
 const [keyboard,setKeyboard]=useState(()=>Platform.OS!=='web'&&Keyboard.isVisible());
 const [snapOffset]=useState(()=>new Animated.Value(0)),[doze]=useState(()=>new Animated.Value(0)),[breath]=useState(()=>new Animated.Value(0));
 const [docking,setDocking]=useState(false);
 const [interaction,setInteraction]=useState(0),[sleepCycle,setSleepCycle]=useState(-1);
 const [visibleKey,setVisibleKey]=useState(''),[tipHeight,setTipHeight]=useState(148);
 const foreground=useGogoForeground(),motion=useGogoMotion(state.motion);
 const wake=useCallback(()=>{setInteraction(v=>v+1);setVisibleKey('')},[]);
 useEffect(()=>{
  if(Platform.OS==='web')return;
  const show=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',()=>{setDrag(null);setKeyboard(true);wake()});
  const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboard(false));
  return()=>{show.remove();hide.remove()};
 },[wake]);
 useEffect(()=>()=>{snapOffset.stopAnimation();doze.stopAnimation();breath.stopAnimation()},[snapOffset,doze,breath]);
 const {top,bottom,left,right}=margins;
 const bounds=useMemo(()=>gogoCore.floatBounds({...layout,top,bottom,left,right,size:SIZE}),[layout,top,bottom,left,right]);
 const base=useMemo(()=>bounds?gogoCore.floatPoint(state.position,bounds):null,[bounds,state.position]);
 const placement=gogoCore.tipPlacement(bounds,state.position,tipHeight);
 const eligibleToShow=!!placement&&foreground&&!keyboard&&!drag&&!docking;
 const showing=eligibleToShow&&state.smartTips?tips.find(t=>t.key===visibleKey):undefined;
 const next=eligibleToShow&&!visibleKey?gogoCore.nextTip(state,tips,today):null;
 // Wait until the user has arrived at a browsing screen, then show at most one
 // actual tip per calendar day. Marking it seen before closing survives reloads.
 useEffect(()=>{
  if(!next)return;
  const timer=setTimeout(()=>{setTipHeight(148);setVisibleKey(next.key);setInteraction(v=>v+1);onTipShown(next,today)},gogoCore.TIP_DELAY);
  return()=>clearTimeout(timer);
 },[next,today,onTipShown,interaction]);
 useEffect(()=>{
  if(!visibleKey)return;
  const timer=setTimeout(wake,gogoCore.TIP_DURATION);
  return()=>clearTimeout(timer);
 },[visibleKey,wake]);
 // Después de un rato sin usarlo se duerme en su lugar. Nunca cambia de posición por su cuenta.
 const canSleep=state.discreet&&foreground&&!keyboard&&!drag&&!docking&&!showing;
 const asleep=canSleep&&sleepCycle===interaction;
 useEffect(()=>{
  if(!canSleep||asleep)return;
  const timer=setTimeout(()=>setSleepCycle(interaction),gogoCore.IDLE_DELAY);
  return()=>clearTimeout(timer);
 },[canSleep,asleep,interaction,state.position.x,state.position.y]);
 useEffect(()=>{
  const end=asleep?1:0;
  doze.stopAnimation();breath.stopAnimation();breath.setValue(0);
  if(!motion){doze.setValue(end);return}
  const lean=Animated.timing(doze,{toValue:end,duration:asleep?700:220,easing:Easing.out(Easing.cubic),useNativeDriver:nativeDriver,isInteraction:false});
  lean.start();
  // Respira y ronca por cerca de un minuto; luego queda quieto para no gastar batería.
  const snore=asleep?Animated.loop(Animated.timing(breath,{toValue:1,duration:3600,easing:Easing.linear,useNativeDriver:nativeDriver,isInteraction:false}),{iterations:16}):null;
  snore?.start(({finished})=>{if(finished)breath.setValue(.6)});
  return()=>{lean.stop();snore?.stop()};
 },[doze,breath,asleep,motion]);
 const pan=useMemo(()=>PanResponder.create({
  onMoveShouldSetPanResponderCapture:(_event,g)=>!!bounds&&!docking&&g.numberActiveTouches<2&&movement(g.dx,g.dy),
  onMoveShouldSetPanResponder:(_event,g)=>!!bounds&&!docking&&g.numberActiveTouches<2&&movement(g.dx,g.dy),
  onPanResponderGrant:()=>{wake();if(base)setDrag(base)},
  onPanResponderMove:(_event,g)=>{if(base&&bounds)setDrag(gogoCore.clampPoint({x:base.x+g.dx,y:base.y+g.dy},bounds))},
  onPanResponderRelease:(_event,g)=>{
   if(base&&bounds){
    const released=gogoCore.clampPoint({x:base.x+g.dx,y:base.y+g.dy},bounds),position=gogoCore.floatPosition(released,bounds),target=gogoCore.floatPoint(position,bounds);
    // Transform only the horizontal difference from the released point to
    // the persisted edge. No spring overshoot into the controls or safe area.
    snapOffset.stopAnimation();
    if(motion&&Math.abs(released.x-target.x)>1){
     snapOffset.setValue(released.x-target.x);setDocking(true);
     Animated.timing(snapOffset,{toValue:0,duration:230,easing:Easing.out(Easing.cubic),useNativeDriver:nativeDriver,isInteraction:false}).start(()=>setDocking(false));
    }else snapOffset.setValue(0);
    onMove(position);
   }
   setDrag(null);wake();
  },
  onPanResponderTerminate:()=>{setDrag(null);wake()},
  onPanResponderTerminationRequest:()=>true,
 }),[base,bounds,docking,motion,onMove,snapOffset,wake]);
 const point=bounds&&base?gogoCore.clampPoint(drag||base,bounds):null;
 return <View pointerEvents="box-none" style={[StyleSheet.absoluteFill,{zIndex:20}]} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setLayout(v=>width===v.width&&height===v.height?v:{width,height})}}>
  {!keyboard&&point&&<Animated.View {...pan.panHandlers} style={{position:'absolute',left:point.x,top:point.y,width:SIZE,height:SIZE,zIndex:21,...(tuck&&!drag?{opacity:tuck.interpolate({inputRange:[0,1],outputRange:[1,.28]})}:null),transform:[{translateX:snapOffset}]}}>
   <Pressable accessibilityRole="button" accessibilityLabel={'Gogo, asistente de ahorro'+(asleep?', durmiendo':'')} accessibilityHint="Toca para abrir. Mantén pulsado para opciones o arrastra hasta el lateral deseado." accessibilityActions={[{name:'options',label:'Opciones de Gogo'},{name:'moveLeft',label:'Mover a la izquierda'},{name:'moveRight',label:'Mover a la derecha'}]}
    onAccessibilityAction={e=>{wake();const action=e.nativeEvent.actionName;if(action==='options')onOptions();else if(action==='moveLeft')onMove({...state.position,x:0});else if(action==='moveRight')onMove({...state.position,x:1})}}
    onPressIn={wake} onPress={onOpen} onLongPress={onOptions} delayLongPress={550}
    style={{width:SIZE,height:SIZE,overflow:'hidden',alignItems:'center',justifyContent:'center',...(Platform.OS==='web'?{cursor:drag?'grabbing':'grab',touchAction:'none'}:{}) as object}}>
    <Animated.View pointerEvents="none" style={{width:SIZE,height:SIZE,alignItems:'center',justifyContent:'center',transform:[{translateY:doze.interpolate({inputRange:[0,1],outputRange:[0,2]})},{rotate:doze.interpolate({inputRange:[0,1],outputRange:['0deg',state.position.x===0?'-7deg':'7deg']})},{scaleY:breath.interpolate({inputRange:[0,.4,.55,1],outputRange:[1,1.045,1.045,1]})}]}}>
     <View style={{position:'absolute',width:26,height:4,borderRadius:20,bottom:3,backgroundColor:p.ink,opacity:.09}}/>
     <GogoMascot p={p} size={gogoCore.VISUAL_SIZE} outfit={state.outfit} mood={asleep?'sleep':showing?.mood||'wave'} animate={motion&&!drag&&!docking&&!asleep} idle={!asleep}/>
    </Animated.View>
   </Pressable>
   {asleep&&<Snore p={p} breath={breath} moving={motion} right={state.position.x!==0}/>}
  </Animated.View>}
  {showing&&placement&&<View accessibilityLiveRegion="polite" onLayout={e=>setTipHeight(e.nativeEvent.layout.height)} style={{position:'absolute',left:placement.x,top:placement.y,width:placement.width,zIndex:22,borderRadius:15,borderWidth:1,borderColor:p.line,backgroundColor:p.surface,padding:10,gap:3,shadowColor:'#000',shadowOpacity:.1,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:3}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
    <Text numberOfLines={2} style={{flex:1,color:p.ink,fontSize:13,fontWeight:'800'}}>{showing.title}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Cerrar consejo de Gogo" onPress={wake} style={{width:44,height:44,alignItems:'center',justifyContent:'center',marginTop:-9,marginRight:-8,marginBottom:-5}}><Text style={{color:p.muted,fontSize:22}}>×</Text></Pressable>
   </View>
   <Text numberOfLines={4} style={{fontSize:12.5,lineHeight:17,color:p.ink}}>{showing.message}</Text>
   <Pressable accessibilityRole="button" onPress={()=>{wake();onTip(showing)}} style={{minHeight:44,alignItems:'flex-start',justifyContent:'center'}}><Text style={{color:p.gold,fontWeight:'800',fontSize:13}}>{showing.label}</Text></Pressable>
  </View>}
 </View>;
}
