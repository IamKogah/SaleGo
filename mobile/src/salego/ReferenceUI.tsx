import React from 'react';
import {Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SvgXml} from 'react-native-svg';

export type Palette={bg:string;surface:string;stub:string;ink:string;muted:string;line:string;gold:string;active:string;input:string;green:string;glow:string};
export const darkPalette:Palette={bg:'#181612',surface:'#26221F',stub:'#181612',ink:'#FAF6EE',muted:'#C4BEB4',line:'#4B473F',gold:'#E7BC6D',active:'#483927',input:'#26221F',green:'#208D4B',glow:'#503514'};
export const lightPalette:Palette={bg:'#FAF6EE',surface:'#FFFFFF',stub:'#F7EEDC',ink:'#171719',muted:'#665F55',line:'#DDD5C7',gold:'#8A621B',active:'#F2E9D6',input:'#FFFFFF',green:'#277344',glow:'#F2DDA7'};
const shapes={
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/>',
 home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
 heart:'<path d="M20.8 8.6c0 4.2-8.8 9.6-8.8 9.6S3.2 12.8 3.2 8.6A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.8 2.2Z"/>',
 card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8V6a3 3 0 0 1 3-3h11M21 11h-6v5h6"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.6 2.5-2 .9-2.4-.7-2 3.5 1.8 1.8v2l-1.8 1.8 2 3.5 2.4-.7 2 .9L9 21h6l.6-2.5 2-.9 2.4.7 2-3.5-1.8-1.8v-2L22 9.2l-2-3.5-2.4.7-2-.9L15 3z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 cart:'<path d="M3 4h2l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
 food:'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M19 3c-3 3-4 6-4 10h4m0-10v18"/>',
 pill:'<rect x="4" y="8" width="16" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9 9 6 6"/>',
 fuel:'<path d="M3 21h14M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M5 9h11M16 11h2v6a2 2 0 0 0 4 0V7l-3-3M20 5v4h2"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 more:'<circle cx="6" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18" cy="12" r="1" fill="currentColor"/>',
 ranking:'<path d="M3 13 13 3h7v7L10 20a2 2 0 0 1-3 0l-4-4a2 2 0 0 1 0-3Z" fill="#F2D36B"/><circle cx="16.5" cy="6.5" r="1.4" fill="currentColor"/><path d="M3 7 1 5M7 3 6 1"/>',
 check:'<path d="m5 12 4 4 10-10"/>',down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 6 6 6-6 6"/>',
};
export type RefIconName=keyof typeof shapes;
export function RefIcon({name,color,size=22,filled=false}:{name:RefIconName;color:string;size?:number;filled?:boolean}){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="'+(filled?color:'none')+'" stroke="'+color+'" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+shapes[name].replace(/currentColor/g,color)+'</svg>';
 return <SvgXml xml={svg} width={size} height={size}/>;
}
export function RText({p,children,style}:{p:Palette;children:React.ReactNode;style?:any}){return <Text style={[{color:p.ink,fontSize:14},style]}>{children}</Text>}
export const Head=({p,children}:{p:Palette;children:React.ReactNode})=><RText p={p} style={{fontSize:18,fontWeight:'800',letterSpacing:-.5}}>{children}</RText>;
export const Hint=({p,children}:{p:Palette;children:React.ReactNode})=><RText p={p} style={{fontSize:12.5,lineHeight:18,color:p.muted}}>{children}</RText>;
export const Row=({children,style}:{children:React.ReactNode;style?:any})=><View style={[ui.row,style]}>{children}</View>;
export const Panel=({p,children,style}:{p:Palette;children:React.ReactNode;style?:any})=><View style={[ui.panel,{backgroundColor:p.surface,borderColor:p.line},style]}>{children}</View>;
export function RButton({p,title,onPress,primary=false,active=false,style,icon}:{p:Palette;title:string;onPress:()=>void;primary?:boolean;active?:boolean;style?:any;icon?:RefIconName}){
 return <Pressable accessibilityRole="button" accessibilityState={{selected:active}} onPress={onPress} style={[ui.button,{backgroundColor:active?p.active:p.surface,borderColor:primary?'transparent':active?p.gold:p.line},style]}>
  {primary&&<LinearGradient pointerEvents="none" colors={['#FFE77F','#FFC247']} start={{x:0,y:.1}} end={{x:1,y:.9}} style={StyleSheet.absoluteFill}/>}
  {icon&&<RefIcon name={icon} color={primary?'#261B07':active?p.gold:p.ink} size={17}/>}<Text style={{flexShrink:1,fontSize:13,fontWeight:'700',textAlign:'center',color:primary?'#261B07':active?p.gold:p.ink}}>{title}</Text>
 </Pressable>;
}
export function Input({p,label,value,onChange,placeholder='',numeric=false,maxLength}:{p:Palette;label?:string;value:string;onChange:(s:string)=>void;placeholder?:string;numeric?:boolean;maxLength?:number}){
 return <View style={{gap:7}}>{label&&<RText p={p} style={{fontWeight:'600'}}>{label}</RText>}<TextInput accessibilityLabel={label||placeholder} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={p.muted} keyboardType={numeric?'decimal-pad':'default'} maxLength={maxLength} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/></View>
}
export function Choice({p,label,options,value,onChange}:{p:Palette;label:string;options:{id:string;label:string}[];value:string;onChange:(v:string)=>void}){
 const [open,setOpen]=React.useState(false);
 return <View style={{gap:7}}><RText p={p} style={{fontWeight:'600'}}>{label}</RText><Pressable onPress={()=>setOpen(v=>!v)} accessibilityRole="button" accessibilityState={{expanded:open}} style={[ui.input,ui.row,{borderColor:p.line,backgroundColor:p.bg}]}><RText p={p} style={{flex:1}}>{options.find(o=>o.id===value)?.label||'Seleccionar'}</RText><RefIcon name="down" color={p.muted} size={18}/></Pressable>{open&&options.map(o=><RButton p={p} key={o.id} title={o.label} active={o.id===value} onPress={()=>{onChange(o.id);setOpen(false)}}/>)}</View>;
}
export const ui=StyleSheet.create({row:{flexDirection:'row',alignItems:'center',gap:8},panel:{padding:15,borderRadius:20,borderWidth:1,gap:13},button:{minHeight:44,borderWidth:1,borderRadius:13,paddingHorizontal:12,paddingVertical:9,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6,overflow:'hidden'},input:{minHeight:44,borderWidth:1,borderRadius:12,paddingHorizontal:12,paddingVertical:11,fontSize:15}});

// Common navigation cells and segment controls for all five sections.
export function Segments({p,options,value,onChange}:{p:Palette;options:{id:string;label:string}[];value:string;onChange:(v:string)=>void}){
 return <View style={{flexDirection:'row',backgroundColor:p.input,borderColor:p.line,borderWidth:1,borderRadius:15,padding:4,gap:4}}>
  {options.map(o=><Pressable key={o.id} accessibilityRole="tab" accessibilityState={{selected:value===o.id}} onPress={()=>onChange(o.id)} style={{flex:1,minWidth:0,minHeight:44,borderRadius:11,backgroundColor:value===o.id?p.gold:'transparent',justifyContent:'center',alignItems:'center',paddingHorizontal:5,paddingVertical:7}}><Text style={{fontWeight:'700',fontSize:12,textAlign:'center',color:value===o.id?(p.bg===darkPalette.bg?'#241A0D':'#FFFFFF'):p.ink}}>{o.label}</Text></Pressable>)}
 </View>;
}
export function NavigationRow({p,icon,title,subtitle,onPress}:{p:Palette;icon:RefIconName;title:string;subtitle?:string;onPress:()=>void}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={{flexDirection:'row',alignItems:'center',minHeight:55,gap:11,paddingVertical:7}}>
  <View style={{width:40,height:40,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:p.active}}><RefIcon name={icon} size={21} color={p.gold}/></View>
  <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800',fontSize:14}}>{title}</RText>{!!subtitle&&<Hint p={p}>{subtitle}</Hint>}</View><RefIcon name="right" size={19} color={p.muted}/>
 </Pressable>;
}
