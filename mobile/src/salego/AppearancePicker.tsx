import React from 'react';
import {Pressable,View,DrawnProvider} from './drawn';
import {CrayonLetters} from './text';
import {craftCore,seasonalArt} from './craft-types';

import {SvgXml} from 'react-native-svg';
import {brand} from './types';
import {Hint,RText,RefIcon} from './ReferenceUI';
import {Palette,ThemeId,themeCore} from './theme-types';

// Miniature screen previews use exactly the same colors as the actual app.
function ThemePreview({p}:{p:Palette}){
 return <DrawnProvider p={p} letters={false}><View pointerEvents="none" style={{width:65,height:64,borderRadius:11,overflow:'hidden',backgroundColor:p.bg,borderColor:p.line,borderWidth:1,padding:5,gap:3}}>
  <SvgXml xml={p.craft?craftCore.art(p.craft.kind,themeCore.logoSvg(brand,p),6,60):themeCore.logoSvg(brand,p)} width={45} height={16}/>
  <View style={{flex:1,backgroundColor:p.surface,borderRadius:5,borderColor:p.line,borderWidth:1,padding:3,gap:3}}>
   <View style={{width:'60%',height:3,borderRadius:2,backgroundColor:p.muted}}/>
   <View style={{width:'86%',height:6,borderRadius:3,backgroundColor:p.primaryGradient[0]}}/>
  </View>
  <View style={{height:6,borderRadius:3,backgroundColor:p.surface,flexDirection:'row',gap:4,alignItems:'center',justifyContent:'center'}}>
   {[p.gold,p.season?.colors[0]||p.muted,p.season?.colors[2]||p.ink].map((color,i)=><View key={i} style={{width:4,height:4,borderRadius:2,backgroundColor:color}}/>)}
  </View>
 </View></DrawnProvider>;
}

export default function AppearancePicker({p,value,system,onChange}:{p:Palette;value:ThemeId;system?:string|null;onChange:(id:ThemeId)=>void}){
 const groups=themeCore.groups();
 return <View style={{gap:9}}>
  {([['Siempre',groups.base],['Para cada mes',groups.year]] as const).map(([title,list])=><View key={title} style={{gap:9}}><RText p={p} accessibilityRole="header" style={{fontSize:15,fontWeight:'800',marginTop:4}}>{title}</RText>{list.map(option=>{
   const selected=value===option.id;
   return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{checked:selected}} accessibilityLabel={option.label+', '+option.description} onPress={()=>onChange(option.id)} style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:72,padding:9,borderWidth:selected?1.5:1,borderColor:selected?p.gold:p.line,borderRadius:16,backgroundColor:selected?p.active:p.surface}}>
    <ThemePreview p={themeCore.resolveTheme(option.id,system)}/>
    <View style={{flex:1,gap:3}}><RText p={p} style={{fontSize:15,fontWeight:'800'}}>{option.label}</RText><Hint p={p}>{(option.month?option.month+' · ':'')+option.description}</Hint></View>
    <View style={{width:22,height:22,borderRadius:11,borderWidth:1.5,borderColor:selected?p.gold:p.line,backgroundColor:selected?p.gold:p.surface,alignItems:'center',justifyContent:'center'}}>{selected&&<RefIcon name="check" size={16} color={p.onAccent}/>}</View>
   </Pressable>
  })}</View>)}
  <Hint p={p}>Puedes cambiar la apariencia cuando quieras. Tu elección se guarda en este dispositivo.</Hint>
 </View>;
}

// A static celebration motif, not an animation or a promotional badge.
function Sparkle({color,size}:{color:string;size:number}){
 return <View style={{width:size,height:size}}>
  {[0,45,90,135].map(angle=><View key={angle} style={{position:'absolute',left:(size-2)/2,top:0,width:2,height:size,borderRadius:1,backgroundColor:color,transform:[{rotate:`${angle}deg`}]}}/>)}
 </View>;
}
export function SeasonalGreeting({p}:{p:Palette}){
 const season=p.season;
 if(!season)return null;
 return <View style={{backgroundColor:p.active,borderColor:p.line,borderWidth:1,borderRadius:14,paddingHorizontal:13,paddingVertical:9,flexDirection:'row',alignItems:'center',gap:10}}>
  <RText p={p} style={{fontSize:14,fontWeight:'800',color:p.gold,flex:1}}><CrayonLetters>{season.greeting}</CrayonLetters></RText>
  {season.motif==='crafts'?<View pointerEvents="none" style={{height:36,flexDirection:'row',gap:3}}>{seasonalArt.greeting(p.scene||'').map((xml,i)=><SvgXml key={i} xml={p.craft?craftCore.art(p.craft.kind,xml,1.2,18,.3):xml} width={31} height={36}/>)}</View>:season.motif==='sparkles'?<View pointerEvents="none" style={{height:31,flexDirection:'row',gap:5,alignItems:'center'}}>
   {season.colors.map((color,i)=><Sparkle key={i} color={color} size={i===1?22:i===0?15:10}/>)}
  </View>:<View pointerEvents="none" style={{height:31,flexDirection:'row',gap:7,alignItems:'flex-start'}}>
   {season.colors.map((color,i)=><View key={i} style={{alignItems:'center',gap:0,marginTop:i===1?0:4}}><View style={{height:i===1?6:3,width:1,backgroundColor:p.muted}}/><View style={{height:3,width:5,borderRadius:1,backgroundColor:season.colors[2]}}/><View style={{width:i===1?17:13,height:i===1?17:13,borderRadius:12,backgroundColor:color}}/></View>)}
  </View>}
 </View>;
}
