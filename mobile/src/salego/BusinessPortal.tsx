import React from 'react';
import {ScrollView} from 'react-native';
import {View} from './drawn';
import {BusinessStats} from './BusinessStats';
import {type Palette,RButton,RText} from './ReferenceUI';
// Entrada propia para empresas: salego-beta.pages.dev/empresas. No aparece en la app de las personas.
export function BusinessPortal({p,logo,access,signedIn,onExit}:{p:Palette;logo:React.ReactNode;access:React.ReactNode;signedIn:boolean;onExit:()=>void}){
 return <ScrollView style={{flex:1}} contentContainerStyle={{padding:18,paddingBottom:50,gap:14,width:'100%',maxWidth:820,alignSelf:'center'}}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}>{logo}<RButton p={p} title="Ir a SaleGo" onPress={onExit}/></View>
  <RText p={p} accessibilityRole="header" style={{fontSize:28,fontWeight:'800',letterSpacing:-.8}}>Portal de empresas</RText>
  {signedIn&&<BusinessStats p={p}/>}
  {access}
 </ScrollView>;
}
