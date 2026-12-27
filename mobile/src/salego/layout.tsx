import React from 'react';
import {Pressable,View} from './drawn';
import {Platform,ScrollView,useWindowDimensions} from 'react-native';

import {Text} from './text';
import {Palette,RefIcon,RefIconName} from './ReferenceUI';

// Solo la web en pantallas grandes. En teléfonos y en la app todo queda en una columna, en el mismo orden.
export const WIDE=1000;
export function useWide(){const {width}=useWindowDimensions();return Platform.OS==='web'&&width>=WIDE}
export function Columns({left,right,ratio=1}:{left:React.ReactNode;right:React.ReactNode;ratio?:number}){
 if(!useWide())return <>{left}{right}</>;
 return <View style={{flexDirection:'row',alignItems:'stretch',gap:16}}><View style={{flex:ratio,minWidth:0,gap:12}}>{left}</View><View style={{flex:1,minWidth:0,gap:12}}>{right}</View></View>;
}
// Cuántas fichas caben por fila. En una columna angosta (junto a otra) se pasa `cols`.
export function useCols(){const {width}=useWindowDimensions();return width>=1440?3:2}
export function Grid({children,cols}:{children:React.ReactNode;cols?:number}){
 const wide=useWide(),auto=useCols(),n=cols||auto;
 if(!wide)return <>{children}</>;
 return <View style={{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-6,rowGap:12}}>{React.Children.toArray(children).map((c,i)=><View key={React.isValidElement(c)&&c.key?c.key:i} style={{width:`${100/n}%`,paddingHorizontal:6}}>{c}</View>)}</View>;
}
// Filtros en una fila que se desliza con el dedo. Con mouse no se puede deslizar bien, así que en computador bajan de línea.
export function Strip({children}:{children:React.ReactNode}){
 if(useWide())return <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{children}</View>;
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7,paddingHorizontal:14}} style={{flexGrow:0,marginHorizontal:-14}}>{children}</ScrollView>;
}
export type SideItem={id:string;label:string;icon:RefIconName;active?:boolean;badge?:number;onPress:()=>void};
export function Sidebar({p,logo,main,more,footer}:{p:Palette;logo:React.ReactNode;main:SideItem[];more:SideItem[];footer:SideItem[]}){
 const row=(x:SideItem,tab:boolean)=><Pressable key={x.id} accessibilityRole={tab?'tab':'button'} accessibilityState={{selected:!!x.active}} accessibilityLabel={x.label+(x.badge?' · '+x.badge+' sin leer':'')} onPress={x.onPress} style={state=>({flexDirection:'row',alignItems:'center',gap:12,minHeight:44,paddingHorizontal:12,borderRadius:13,backgroundColor:x.active||(state as {hovered?:boolean}).hovered?p.active:'transparent'})}>
  <RefIcon name={x.icon} size={21} color={x.active?p.gold:p.ink}/><Text style={{flex:1,fontSize:14.5,fontWeight:x.active?'800':'600',color:x.active?p.gold:p.ink}}>{x.label}</Text>{!!x.badge&&<View style={{minWidth:22,height:22,paddingHorizontal:6,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:p.gold}}><Text style={{fontSize:11.5,fontWeight:'800',color:p.onAccent}}>{x.badge}</Text></View>}
 </Pressable>;
 const line=<View style={{height:1,backgroundColor:p.line,marginVertical:10}}/>;
 return <View style={{width:236,borderRightWidth:1,borderColor:p.line,backgroundColor:p.surface}}><ScrollView contentContainerStyle={{flexGrow:1,padding:14,gap:3}} showsVerticalScrollIndicator={false}>
  <View style={{paddingHorizontal:8,paddingTop:6,paddingBottom:16}}>{logo}</View>
  <View accessibilityRole="tablist" style={{gap:3}}>{main.map(x=>row(x,true))}</View>{line}{more.map(x=>row(x,false))}<View style={{flex:1}}/>{line}{footer.map(x=>row(x,false))}
 </ScrollView></View>;
}
