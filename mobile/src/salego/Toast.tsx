import React from 'react';
import {Pressable,View} from './drawn';
import {Palette,RText} from './ReferenceUI';
export default function Toast({p,text,bottom,onUndo}:{p:Palette;text:string;bottom:number;onUndo:()=>void}){
 return <View pointerEvents="box-none" accessibilityLiveRegion="polite" style={{position:'absolute',left:14,right:14,bottom,zIndex:40,alignItems:'center'}}>{!!text&&<View style={{width:'100%',maxWidth:420,minHeight:50,borderRadius:16,paddingLeft:16,paddingRight:6,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:p.ink}}>
  <RText p={p} style={{flex:1,color:p.bg,fontSize:14.5,fontWeight:'600'}}>{text}</RText>
  <Pressable accessibilityRole="button" onPress={onUndo} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12}}><RText p={p} style={{color:p.bg,fontSize:14.5,fontWeight:'800',textDecorationLine:'underline'}}>Deshacer</RText></Pressable>
 </View>}</View>;
}
