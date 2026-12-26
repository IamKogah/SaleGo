import React,{useEffect,useMemo,useState} from 'react';
import {Keyboard,PanResponder,Platform,Pressable,StyleSheet,View} from 'react-native';
import type {Palette} from './ReferenceUI';
import {GogoMascot} from './Gogo';
import {gogoCore,GogoPosition,GogoState} from './gogo-types';

const SIZE=64;
const movement=(dx:number,dy:number)=>Math.abs(dx)+Math.abs(dy)>7;
type Margins={top:number;bottom:number;left:number;right:number};
type Props={p:Palette;state:GogoState;margins:Margins;onMove:(position:GogoPosition)=>void;onOpen:()=>void;onOptions:()=>void};

// This is an in-app overlay, not a system overlay. Only the mascot receives touches.
export default function GogoFloating({p,state,margins,onMove,onOpen,onOptions}:Props){
 const [layout,setLayout]=useState({width:0,height:0});
 const [drag,setDrag]=useState<GogoPosition|null>(null);
 const [keyboard,setKeyboard]=useState(()=>Platform.OS!=='web'&&Keyboard.isVisible());
 useEffect(()=>{
  if(Platform.OS==='web')return;
  const show=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',()=>{setDrag(null);setKeyboard(true)});
  const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboard(false));
  return()=>{show.remove();hide.remove()};
 },[]);
 const {top,bottom,left,right}=margins;
 const bounds=useMemo(()=>gogoCore.floatBounds({...layout,top,bottom,left,right,size:SIZE}),[layout,top,bottom,left,right]);
 const base=useMemo(()=>bounds?gogoCore.floatPoint(state.position,bounds):null,[bounds,state.position]);
 const pan=useMemo(()=>PanResponder.create({
  onMoveShouldSetPanResponderCapture:(_event,g)=>!!bounds&&g.numberActiveTouches<2&&movement(g.dx,g.dy),
  onMoveShouldSetPanResponder:(_event,g)=>!!bounds&&g.numberActiveTouches<2&&movement(g.dx,g.dy),
  onPanResponderGrant:()=>{if(base)setDrag(base)},
  onPanResponderMove:(_event,g)=>{if(base&&bounds)setDrag(gogoCore.clampPoint({x:base.x+g.dx,y:base.y+g.dy},bounds))},
  onPanResponderRelease:(_event,g)=>{
   // Keep the drag natural, but only persist an edge when released.
   if(base&&bounds)onMove(gogoCore.floatPosition({x:base.x+g.dx,y:base.y+g.dy},bounds));
   setDrag(null);
  },
  onPanResponderTerminate:()=>setDrag(null),
  onPanResponderTerminationRequest:()=>true,
 }),[base,bounds,onMove]);
 const point=bounds&&base?gogoCore.clampPoint(drag||base,bounds):null;
 // The full-size transparent container is pointerEvents=box-none. No blocked scrolling or tabs.
 return <View pointerEvents="box-none" style={[StyleSheet.absoluteFill,{zIndex:20}]} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setLayout(v=>width===v.width&&height===v.height?v:{width,height})}}>
  {!keyboard&&point&&<View {...pan.panHandlers} style={{position:'absolute',left:point.x,top:point.y,width:SIZE,height:SIZE,zIndex:21}}>
   <Pressable accessibilityRole="button" accessibilityLabel="Gogo, asistente de ahorro" accessibilityHint="Toca para abrir. Mantén pulsado para opciones o arrastra hasta el lateral deseado." accessibilityActions={[{name:'options',label:'Opciones de Gogo'},{name:'moveLeft',label:'Mover a la izquierda'},{name:'moveRight',label:'Mover a la derecha'}]}
    onAccessibilityAction={e=>{const action=e.nativeEvent.actionName;if(action==='options')onOptions();else if(action==='moveLeft')onMove({...state.position,x:0});else if(action==='moveRight')onMove({...state.position,x:1})}}
    onPress={onOpen} onLongPress={onOptions} delayLongPress={550}
    style={{width:SIZE,height:SIZE,alignItems:'center',justifyContent:'center',...(Platform.OS==='web'?{cursor:drag?'grabbing':'grab',touchAction:'none'}:{})}}>
    <View pointerEvents="none" style={{position:'absolute',width:34,height:6,borderRadius:20,bottom:3,backgroundColor:p.ink,opacity:p.dark ? .13 : .12}}/>
    <GogoMascot p={p} size={SIZE} outfit={state.outfit} animate={state.motion&&!drag} idle/>
   </Pressable>
  </View>}
 </View>;
}
