import React,{useState} from 'react';
import {View} from './drawn';
import {Platform,StyleProp,ViewStyle} from 'react-native';

import {isLiquidGlassAvailable} from 'expo-glass-effect';
import {Tabs} from 'react-native-screens';
import type {Palette} from './theme-types';

// iPhone con iOS 26 o superior: barra de pestañas de Apple (UITabBarController).
// El sistema dibuja la cápsula, la burbuja que se arrastra y la refracción, y
// respeta «Reducir transparencia». En iPad Apple la ubica arriba, así que allí,
// en Android, web e iOS anterior se conserva la barra propia.
// Se usa en todas las apariencias, también las de temporada: solo cambia el color. No se le pasa una
// apariencia propia (fondo o letra), porque eso puede reemplazar el vidrio de Apple.
export const nativeTabBar=Platform.OS==='ios'&&!Platform.isPad&&isLiquidGlassAvailable();
export type NativeTab={key:string;symbol:string;selectedSymbol:string};

export function NativeTabBar({p,tabs,active,onSelect,background,children}:{p:Palette;tabs:readonly NativeTab[];active:string;onSelect:(key:string)=>void;background:React.ReactNode;children:React.ReactNode}){
 // iOS numera cada cambio; devolver el último evita deshacer un toque más reciente.
 const [provenance,setProvenance]=useState(0);
 return <Tabs.Host colorScheme={p.dark?'dark':'light'} nativeContainerStyle={{backgroundColor:p.bg}} navStateRequest={{selectedScreenKey:active,baseProvenance:provenance}} rejectStaleNavStateUpdates
  onTabSelected={({nativeEvent:e})=>{setProvenance(e.provenance);if(e.actionOrigin==='user')onSelect(e.selectedScreenKey)}}
  ios={{tabBarTintColor:p.gold,tabBarMinimizeBehavior:'never'}}>
  {tabs.map(t=><Tabs.Screen key={t.key} screenKey={t.key} title={t.key} style={{backgroundColor:p.bg}} ios={{icon:{type:'sfSymbol',name:t.symbol as never},selectedIcon:{type:'sfSymbol',name:t.selectedSymbol as never},overrideScrollViewContentInsetAdjustmentBehavior:false}}>
   <View collapsable={false} style={{flex:1,backgroundColor:p.bg}}>{background}{t.key===active&&children}</View>
  </Tabs.Screen>)}
 </Tabs.Host>;
}

export default function TabBarSurface({p,style,children}:{p:Palette;style:StyleProp<ViewStyle>;children:React.ReactNode}){
 return <View accessibilityRole="tablist" style={[style,{backgroundColor:p.surface,borderColor:p.line},Platform.OS==='web'&&{marginHorizontal:'auto'}]}>{children}</View>;
}
