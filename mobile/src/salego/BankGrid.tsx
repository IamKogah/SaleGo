import React from 'react';
import {Pressable,View} from './drawn';

import {Palette,RefIcon,RText,pressed} from './ReferenceUI';
export type BankMarkType=React.ComponentType<{bank:string;size?:number;p:Palette}>;
// Bancos por su logo, de a tres. Se usa en la bienvenida y en la billetera.
export function BankGrid({p,banks,selected,locked=[],Mark,role='checkbox',cols=3,onPress}:{cols?:number;p:Palette;banks:string[];selected:string[];locked?:string[];Mark:BankMarkType;role?:'checkbox'|'button';onPress:(bank:string)=>void}){
 return <View style={{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-5,rowGap:10}}>{banks.map(bank=>{
  const on=selected.includes(bank),fixed=locked.includes(bank);
  return <View key={bank} style={{width:`${100/cols}%`,paddingHorizontal:5}}><Pressable accessibilityRole={role} accessibilityLabel={bank+(fixed?', ya está en tu billetera':'')} accessibilityState={role==='checkbox'?{checked:on,disabled:fixed}:{selected:on}} disabled={fixed} onPress={()=>onPress(bank)} style={pressed({height:104,borderRadius:18,borderWidth:on?2:1,borderColor:on?p.gold:p.line,backgroundColor:on?p.active:p.surface,alignItems:'center',justifyContent:'center',gap:9,paddingHorizontal:4},.95)}>
   <Mark bank={bank} size={42} p={p}/><RText p={p} numberOfLines={1} style={{fontSize:12,fontWeight:on?'800':'600'}}>{bank.replace(/^Banco (?!de )/,'')}</RText>
   {on&&<View style={{position:'absolute',top:7,right:7,width:21,height:21,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:p.gold}}><RefIcon name="check" color={p.onAccent} size={14}/></View>}
  </Pressable></View>;
 })}</View>;
}
