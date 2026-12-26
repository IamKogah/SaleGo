import React from 'react';
import {Pressable,View} from 'react-native';
import {Hint,RText,RefIcon} from './ReferenceUI';
import {Palette,ThemeId,themeCore} from './theme-types';

// Miniature screen previews use exactly the same colors as the actual app.
function ThemePreview({p}:{p:Palette}){
 return <View pointerEvents="none" style={{width:58,height:54,borderRadius:11,overflow:'hidden',backgroundColor:p.bg,borderColor:p.line,borderWidth:1,padding:5,gap:3}}>
  <View style={{height:4,width:24,borderRadius:2,backgroundColor:p.ink}}/>
  <View style={{flex:1,backgroundColor:p.surface,borderRadius:5,borderColor:p.line,borderWidth:1,padding:3,gap:3}}>
   <View style={{width:'60%',height:3,borderRadius:2,backgroundColor:p.muted}}/>
   <View style={{width:'86%',height:6,borderRadius:3,backgroundColor:p.primaryGradient[0]}}/>
  </View>
  <View style={{height:6,borderRadius:3,backgroundColor:p.surface,flexDirection:'row',gap:4,alignItems:'center',justifyContent:'center'}}>
   {[p.gold,p.season?.ornaments[0]||p.muted,p.season?.ornaments[2]||p.ink].map((color,i)=><View key={i} style={{width:4,height:4,borderRadius:2,backgroundColor:color}}/>)}
  </View>
 </View>;
}

export default function AppearancePicker({p,value,system,onChange}:{p:Palette;value:ThemeId;system?:string|null;onChange:(id:ThemeId)=>void}){
 return <View style={{gap:9}}>
  {themeCore.options.map(option=>{
   const selected=value===option.id;
   return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{checked:selected}} accessibilityLabel={option.label+', '+option.description} onPress={()=>onChange(option.id)} style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:72,padding:9,borderWidth:selected?1.5:1,borderColor:selected?p.gold:p.line,borderRadius:16,backgroundColor:selected?p.active:p.surface}}>
    <ThemePreview p={themeCore.resolveTheme(option.id,system)}/>
    <View style={{flex:1,gap:3}}><RText p={p} style={{fontSize:15,fontWeight:'800'}}>{option.label}</RText><Hint p={p}>{option.description}</Hint></View>
    <View style={{width:22,height:22,borderRadius:11,borderWidth:1.5,borderColor:selected?p.gold:p.line,backgroundColor:selected?p.gold:p.surface,alignItems:'center',justifyContent:'center'}}>{selected&&<RefIcon name="check" size={16} color={p.onAccent}/>}</View>
   </Pressable>
  })}
  <Hint p={p}>Puedes cambiar la apariencia cuando quieras. Tu elección se guarda en este dispositivo.</Hint>
 </View>;
}

// Optional decoration for seasonal themes. No motion or effect on offer discovery.
export function SeasonalGreeting({p}:{p:Palette}){
 if(!p.season)return null;
 return <View style={{backgroundColor:p.active,borderColor:p.line,borderWidth:1,borderRadius:14,paddingHorizontal:13,paddingVertical:9,flexDirection:'row',alignItems:'center',gap:10}}>
  <RText p={p} style={{fontSize:14,fontWeight:'800',color:p.gold,flex:1}}>{p.season.greeting}</RText>
  <View pointerEvents="none" style={{height:31,flexDirection:'row',gap:7,alignItems:'flex-start'}}>
   {p.season.ornaments.map((color,i)=><View key={i} style={{alignItems:'center',gap:0,marginTop:i===1?0:4}}><View style={{height:i===1?6:3,width:1,backgroundColor:p.muted}}/><View style={{height:3,width:5,borderRadius:1,backgroundColor:p.season?.ornaments[2]}}/><View style={{width:i===1?17:13,height:i===1?17:13,borderRadius:12,backgroundColor:color}}/></View>)}
  </View>
 </View>;
}
