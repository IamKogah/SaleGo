import React,{useEffect,useState} from 'react';
import {AccessibilityInfo,StyleProp,View,ViewStyle} from 'react-native';
import {GlassView,isGlassEffectAPIAvailable,isLiquidGlassAvailable} from 'expo-glass-effect';
import type {Palette} from './theme-types';

// Liquid Glass nativo en iOS 26 o superior. En Android, web, iOS anterior o con
// «Reducir transparencia» activado se conserva la barra sólida.
// expo-router ya incluye expo-glass-effect: no se agrega una dependencia nueva.
const supported=isLiquidGlassAvailable()&&isGlassEffectAPIAvailable();
export const selectedTab=(p:Palette,glass:boolean)=>glass?p.active+'B3':p.active;
export default function TabBarSurface({p,style,children}:{p:Palette;style:StyleProp<ViewStyle>;children:(glass:boolean)=>React.ReactNode}){
 // Hasta conocer la preferencia de accesibilidad se muestra la barra sólida.
 const [reduced,setReduced]=useState(true);
 useEffect(()=>{
  if(!supported)return;
  let active=true;
  AccessibilityInfo.isReduceTransparencyEnabled().then(v=>{if(active)setReduced(v)}).catch(()=>{});
  const listener=AccessibilityInfo.addEventListener('reduceTransparencyChanged',setReduced);
  return()=>{active=false;listener.remove()};
 },[]);
 if(!supported||reduced)return <View style={[style,{backgroundColor:p.surface,borderColor:p.line}]}>{children(false)}</View>;
 return <GlassView glassEffectStyle="regular" colorScheme={p.dark?'dark':'light'} style={[style,{borderWidth:0,padding:6}]}>{children(true)}</GlassView>;
}
