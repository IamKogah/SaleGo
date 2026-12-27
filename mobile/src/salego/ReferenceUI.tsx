import React from 'react';
import {Pressable,View,LinearGradient,useDrawn} from './drawn';
import {headingLevel} from './a11y';
import {Platform,StyleSheet} from 'react-native';

import {Text,TextInput} from './text';
import {SvgXml} from 'react-native-svg';

import type {Palette} from './theme-types';
import {copy} from './copy-types';
import {craftCore} from './craft-types';
export type {Palette} from './theme-types';
const shapes={
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 17h3"/>',
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/>',
 home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
 heart:'<path d="M20.8 8.6c0 4.2-8.8 9.6-8.8 9.6S3.2 12.8 3.2 8.6A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.8 2.2Z"/>',
 card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8V6a3 3 0 0 1 3-3h11M21 11h-6v5h6"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.6 2.5-2 .9-2.4-.7-2 3.5 1.8 1.8v2l-1.8 1.8 2 3.5 2.4-.7 2 .9L9 21h6l.6-2.5 2-.9 2.4.7 2-3.5-1.8-1.8v-2L22 9.2l-2-3.5-2.4.7-2-.9L15 3z"/>',
 filter:'<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 cart:'<path d="M3 4h2l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
 food:'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M19 3c-3 3-4 6-4 10h4m0-10v18"/>',
 pill:'<rect x="4" y="8" width="16" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9 9 6 6"/>',
 fuel:'<path d="M3 21h14M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M5 9h11M16 11h2v6a2 2 0 0 0 4 0V7l-3-3M20 5v4h2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 store:'<path d="M3 9 5 3h14l2 6v2a3 3 0 0 1-5 2 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-2zM5 14v7h14v-7M10 21v-5h4v5"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 more:'<circle cx="6" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="12" r="1" fill="currentColor"/>',
 share:'<path d="M12 15V3m-4 4 4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/>',
 gogo:'<path d="M13 13a6 6 0 1 0-7 1l-3 3 5-1a6 6 0 0 0 5-3M12 12a5.5 5.5 0 1 1 6 7l3 2-1-4"/><path d="M19 2v5m-2.5-2.5h5"/>',
 assistant:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 14v6m-3-3h6M5 16v4m-2-2h4"/>',
 benefits:'<path d="M13 5H5a2 2 0 0 0-2 2v2a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V8"/><path d="M16 2l1.2 3.3L20.5 6.5l-3.3 1.2L16 11l-1.2-3.3-3.3-1.2 3.3-1.2L16 2ZM10 11v5m0-10v1"/>',
 bus:'<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M7 17v3M17 17v3M8 14h.01M16 14h.01"/>',
 bag:'<path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
 ticket:'<path d="M3 7h18v3.5a1.5 1.5 0 0 0 0 3V17H3v-3.5a1.5 1.5 0 0 0 0-3V7Z"/><path d="M14 7v2M14 11v2M14 15v2"/>',
 phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
 ranking:'<path d="M3 13 13 3h7v7L10 20a2 2 0 0 1-3 0l-4-4a2 2 0 0 1 0-3Z" fill="#F2D36B"/><circle cx="16.5" cy="6.5" r="1.4" fill="currentColor"/><path d="M3 7 1 5M7 3 6 1"/>',
 pin:'<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
 upload:'<path d="M12 16V4m-4 4 4-4 4 4M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
 close:'<circle cx="12" cy="12" r="9"/><path d="m8.5 8.5 7 7m0-7-7 7"/>',box:'<rect x="4" y="4" width="16" height="16" rx="3"/>',boxOn:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 6-7"/>',done:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',radio:'<circle cx="12" cy="12" r="9"/>',radioOn:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',star:'<path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/>',
 check:'<path d="m5 12 4 4 10-10"/>',down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 6 6 6-6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',
};
export type RefIconName=keyof typeof shapes;
export function RefIcon({name,color,size=22,filled=false}:{name:RefIconName;color:string;size?:number;filled?:boolean}){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="'+(filled?color:'none')+'" stroke="'+color+'" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+shapes[name].replace(/currentColor/g,color)+'</svg>';
 const drawn=useDrawn();
 return <SvgXml xml={drawn?craftCore.art(drawn.craft.kind,svg):svg} width={size} height={size}/>;
}
// Respuesta visual al tocar, igual en toda la app.
export const pressed=(style:any,scale=.98)=>(state:{pressed:boolean})=>[style,state.pressed&&{opacity:.72,transform:[{scale}]}];
export function RText({p,children,style,...rest}:{p:Palette;children:React.ReactNode;style?:any}&Pick<React.ComponentProps<typeof Text>,'numberOfLines'|'accessibilityRole'>){return <Text {...(rest.accessibilityRole==='header'?headingLevel(2):null)} {...rest} style={[{color:p.ink,fontSize:14},style]}>{children}</Text>}
export const Head=({p,children}:{p:Palette;children:React.ReactNode})=><RText p={p} accessibilityRole="header" style={{fontSize:18,fontWeight:'800',letterSpacing:-.5}}>{children}</RText>;
export const Hint=({p,children}:{p:Palette;children:React.ReactNode})=><RText p={p} style={{fontSize:12.5,lineHeight:18,color:p.muted}}>{children}</RText>;
export const Row=({children,style}:{children:React.ReactNode;style?:any})=><View style={[ui.row,style]}>{children}</View>;
export const Panel=({p,children,style}:{p:Palette;children:React.ReactNode;style?:any})=><View style={[ui.panel,{backgroundColor:p.surface,borderColor:p.line},style]}>{children}</View>;
export function RButton({p,title,onPress,primary=false,active=false,style,icon}:{p:Palette;title:string;onPress:()=>void;primary?:boolean;active?:boolean;style?:any;icon?:RefIconName}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={pressed([ui.button,{backgroundColor:primary?p.primaryGradient[0]:active?p.active:p.surface,borderColor:primary?'transparent':active?p.gold:p.line},style])}>
  {primary&&<LinearGradient pointerEvents="none" colors={p.primaryGradient} start={{x:0,y:.1}} end={{x:1,y:.9}} style={StyleSheet.absoluteFill}/>}
  {icon&&<View><RefIcon name={icon} color={primary?p.onPrimary:active?p.gold:p.ink} size={17}/></View>}<Text style={{flexShrink:1,fontSize:13,fontWeight:'700',textAlign:'center',color:primary?p.onPrimary:active?p.gold:p.ink}}>{title}</Text>
 </Pressable>;
}
export function Input({p,label,value,onChange,placeholder='',numeric=false,money=false,maxLength,error}:{error?:string;money?:boolean;p:Palette;label?:string;value:string;onChange:(s:string)=>void;placeholder?:string;numeric?:boolean;maxLength?:number}){
 return <View style={{gap:7}}>{label&&<RText p={p} style={{fontWeight:'600'}}>{label}</RText>}<TextInput accessibilityLabel={label||placeholder} value={money?(value?'$'+copy.groupDigits(value):''):value} onChangeText={money?v=>onChange(v.replace(/\D/g,'').slice(0,10)):onChange} placeholder={money&&!placeholder?'$0':placeholder} placeholderTextColor={p.muted} keyboardType={money?'number-pad':numeric?'decimal-pad':'default'} maxLength={money?undefined:maxLength} accessibilityHint={error} {...(Platform.OS==='web'&&error?{'aria-invalid':true} as object:null)} style={[ui.input,{borderColor:error?dangerOf(p):p.line,backgroundColor:p.bg,color:p.ink}]}/>{!!error&&<View accessibilityLiveRegion="polite"><RText p={p} style={{color:dangerOf(p),fontSize:13,fontWeight:'600'}}>{error}</RText></View>}</View>
}
export const dangerOf=(p:Palette)=>p.dark?'#FFB4A6':'#A3271B';
export function Choice({p,label,options,value,onChange}:{p:Palette;label:string;options:{id:string;label:string}[];value:string;onChange:(v:string)=>void}){
 const [open,setOpen]=React.useState(false);
 return <View style={{gap:7}}><RText p={p} style={{fontWeight:'600'}}>{label}</RText><Pressable onPress={()=>setOpen(v=>!v)} accessibilityRole="button" accessibilityState={{expanded:open}} style={[ui.input,ui.row,{borderColor:p.line,backgroundColor:p.bg}]}><RText p={p} style={{flex:1}}>{options.find(o=>o.id===value)?.label||'Seleccionar'}</RText><RefIcon name="down" color={p.muted} size={18}/></Pressable>{open&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{options.map(o=><RButton p={p} key={o.id} title={o.label} active={o.id===value} onPress={()=>{onChange(o.id);setOpen(false)}}/>)}</View>}</View>;
}
export const ui=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:8},panel:{padding:15,borderRadius:20,borderWidth:1,gap:13},button:{minHeight:44,borderWidth:1,borderRadius:13,paddingHorizontal:12,paddingVertical:9,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,overflow:'hidden'},input:{minHeight:44,borderWidth:1,borderRadius:12,paddingHorizontal:12,paddingVertical:11,fontSize:15}});

// Common navigation cells and segment controls for all five sections.
export function Back({p,to,onPress}:{p:Palette;to:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={'Volver a '+to} onPress={onPress} hitSlop={6} style={pressed({alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:4,minHeight:44,paddingRight:12,marginLeft:-5,marginBottom:-8})}><RefIcon name="left" size={20} color={p.gold}/><RText p={p} style={{color:p.gold,fontWeight:'700',fontSize:15}}>{to}</RText></Pressable>;
}
// Fila compacta para listas de opciones.
export function ListRow({p,icon,title,detail,first=false,onPress}:{p:Palette;icon:RefIconName;title:string;detail?:string;first?:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={pressed({flexDirection:'row',alignItems:'center',gap:13,minHeight:52})}><RefIcon name={icon} size={21} color={p.gold}/><View style={{flex:1,alignSelf:'stretch',flexDirection:'row',alignItems:'center',gap:8,borderTopWidth:first?0:1,borderColor:p.line}}><RText p={p} style={{flex:1,fontSize:15,fontWeight:'600'}}>{title}</RText>{!!detail&&<Hint p={p}>{detail}</Hint>}<RefIcon name="right" size={17} color={p.muted}/></View></Pressable>;
}
export function IconAction({p,icon,title,active=false,tone,onPress}:{p:Palette;icon:RefIconName;title:string;active?:boolean;tone?:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={pressed({flex:1,minWidth:0,alignItems:'center',gap:7,paddingVertical:4},.94)}><View style={{width:50,height:50,borderRadius:25,alignItems:'center',justifyContent:'center',backgroundColor:active?p.gold:tone||p.active}}><RefIcon name={icon} filled={active&&icon==='heart'} color={active?p.onAccent:p.gold} size={22}/></View><Text numberOfLines={1} style={{fontSize:12,fontWeight:'600',color:p.ink}}>{title}</Text></Pressable>;
}
export function Segments({p,options,value,onChange}:{p:Palette;options:{id:string;label:string}[];value:string;onChange:(v:string)=>void}){
 return <View accessibilityRole="tablist" style={{flexDirection:'row',backgroundColor:p.input,borderColor:p.line,borderWidth:1,borderRadius:15,padding:4,gap:4}}>
  {options.map(o=><Pressable key={o.id} accessibilityRole="tab" accessibilityState={{selected:value===o.id}} onPress={()=>onChange(o.id)} style={{flex:1,minWidth:0,minHeight:44,borderRadius:11,backgroundColor:value===o.id?p.gold:'transparent',justifyContent:'center',alignItems:'center',paddingHorizontal:5,paddingVertical:7}}><Text style={{fontWeight:'700',fontSize:12,textAlign:'center',color:value===o.id?p.onAccent:p.ink}}>{o.label}</Text></Pressable>)}
 </View>;
}
export function Empty({p,icon,title,text,action,onPress}:{p:Palette;icon:RefIconName;title:string;text:string;action?:string;onPress?:()=>void}){
 return <Panel p={p} style={{alignItems:'center',gap:12,paddingVertical:28}}><RefIcon name={icon} color={p.gold} size={36}/><RText p={p} accessibilityRole="header" style={{fontSize:20,lineHeight:25,fontWeight:'800',letterSpacing:-.5,textAlign:'center'}}>{title}</RText><RText p={p} style={{fontSize:14,lineHeight:21,color:p.muted,textAlign:'center',maxWidth:300}}>{text}</RText>{!!action&&!!onPress&&<RButton p={p} title={action} primary onPress={onPress}/>}</Panel>;
}
export function SearchField({p,label,value,placeholder,onChange,onSubmit}:{p:Palette;label:string;value:string;placeholder:string;onChange:(v:string)=>void;onSubmit?:()=>void}){
 const [focus,setFocus]=React.useState(false);
 return <View style={{flexDirection:'row',alignItems:'center',gap:9,minHeight:48,borderRadius:24,borderWidth:1,borderColor:focus?p.gold:p.line,backgroundColor:p.input,paddingLeft:15,paddingRight:5}}><RefIcon name="search" size={20} color={p.muted}/><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} onSubmitEditing={onSubmit} onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)} returnKeyType="search" placeholder={placeholder} placeholderTextColor={p.muted} maxLength={100} autoCorrect={false} style={[{flex:1,minWidth:0,color:p.ink,fontSize:15,minHeight:44,paddingVertical:10},Platform.OS==='web'&&{outlineStyle:'none'} as any]}/>{!!value&&<Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={()=>onChange('')} style={pressed({width:40,height:44,alignItems:'center',justifyContent:'center'})}><RText p={p} style={{fontSize:22,color:p.muted}}>×</RText></Pressable>}</View>;
}
export function NavigationRow({p,icon,title,subtitle,onPress}:{p:Palette;icon:RefIconName;title:string;subtitle?:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={pressed({flexDirection:'row',alignItems:'center',minHeight:55,gap:11,paddingVertical:7})}>
  <View style={{width:40,height:40,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:p.active}}><RefIcon name={icon} size={21} color={p.gold}/></View>
  <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800',fontSize:14}}>{title}</RText>{!!subtitle&&<Hint p={p}>{subtitle}</Hint>}</View><RefIcon name="right" size={19} color={p.muted}/>
 </Pressable>;
}
