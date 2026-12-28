import React from 'react';
import {Platform,ScrollView} from 'react-native';
import AppearancePicker from './AppearancePicker';
import {View} from './drawn';
import {BusinessStats} from './BusinessStats';
import {type Palette,Panel,RButton,Row,RText} from './ReferenceUI';
import {CrayonLetters} from './text';
import type {ThemeId} from './theme-types';
// Entrada propia para empresas: salego-beta.pages.dev/empresas. No aparece en la app de las personas.
export function BusinessPortal({p,logo,access,background,theme,system,onTheme,signedIn,onExit,picking,setPicking}:{picking:boolean;setPicking:(v:boolean)=>void;p:Palette;logo:React.ReactNode;access:React.ReactNode;background:React.ReactNode;theme:ThemeId;system:React.ComponentProps<typeof AppearancePicker>['system'];onTheme:(v:ThemeId)=>void;signedIn:boolean;onExit:()=>void}){
 return <View style={{flex:1}}>{background}<ScrollView style={{flex:1}} contentContainerStyle={{padding:18,paddingBottom:50,gap:14,width:'100%',maxWidth:820,alignSelf:'center'}}>
  <Row style={{justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>{logo}<Row style={{gap:8}}><RButton p={p} title="Apariencia" active={picking} onPress={()=>setPicking(!picking)}/><RButton p={p} title="Ir a SaleGo" onPress={onExit}/></Row></Row>
  <RText p={p} accessibilityRole="header" {...(Platform.OS==='web'?{'aria-level':1} as object:{})} style={{fontSize:28,fontWeight:'800',letterSpacing:-.8}}><CrayonLetters>Portal de empresas</CrayonLetters></RText>
  {picking&&<Panel p={p}><AppearancePicker p={p} value={theme} system={system} onChange={onTheme}/><RButton p={p} primary title="Listo" onPress={()=>setPicking(false)}/></Panel>}
  {signedIn&&<BusinessStats p={p}/>}
  {access}
 </ScrollView></View>;
}
