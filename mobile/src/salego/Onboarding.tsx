import {openAccounts,openBeta} from './build-mode';
import {Pressable,View} from './drawn';
import React,{useMemo,useState} from 'react';
import {useDialogName} from './a11y';
import {Platform,Keyboard,Modal,ScrollView} from 'react-native';

import {TextInput} from './text';
import {Hint,Palette,RButton,RefIcon,RefIconName,RText,Row,ui,pressed} from './ReferenceUI';
import {Audience,OnboardingDraft,onboardingCore} from './onboarding-types';
import type {Program} from './wallet-types';
import {BankGrid,BankMarkType} from './BankGrid';
import {GogoMascot} from './Gogo';
import {copy} from './copy-types';

type Props={p:Palette;top:number;bottom:number;allBanks:string[];banks:string[];programs:Program[];selectedPrograms:string[];allInterests:string[];interests:string[];Mark:BankMarkType;motion:boolean;countToday:(banks:string[])=>number;onFinish:(value:OnboardingDraft)=>void;onSkip:()=>void;onClose:()=>void};
const STEPS=4;
const icons:Record<string,RefIconName>={'Súper':'cart','Gastronomía':'food','Farmacias':'pill','Combustible':'fuel','Compras':'store','Panoramas':'ticket','Transporte':'bus','Delivery':'bag','Otros':'grid','Viajes':'pin','Hogar':'home','Salud':'heart'};
const toggle=(v:string[],id:string)=>v.includes(id)?v.filter(x=>x!==id):[...v,id];
function Chip({p,label,icon,on,fixed,onPress}:{p:Palette;label:string;icon?:RefIconName;on:boolean;fixed:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="checkbox" accessibilityLabel={label+(fixed?', ya guardado':'')} accessibilityState={{checked:on,disabled:fixed}} disabled={fixed} onPress={onPress} style={pressed({flexDirection:'row',alignItems:'center',gap:8,minHeight:48,paddingHorizontal:15,borderRadius:24,borderWidth:on?2:1,borderColor:on?p.gold:p.line,backgroundColor:on?p.active:p.surface},.95)}>{on?<RefIcon name="check" color={p.gold} size={18}/>:icon?<RefIcon name={icon} color={p.muted} size={18}/>:null}<RText p={p} style={{fontSize:14.5,fontWeight:on?'800':'600'}}>{label}</RText></Pressable>;
}
export default function Onboarding({p,top,bottom,allBanks,banks,programs,selectedPrograms,allInterests,interests,Mark,motion,countToday,onFinish,onSkip,onClose}:Props){
 const [step,setStep]=useState(0),[newBanks,setNewBanks]=useState<string[]>([]),[newPrograms,setNewPrograms]=useState<string[]>([]),[newInterests,setNewInterests]=useState<string[]>([]),[query,setQuery]=useState('');
 const chosen=useMemo(()=>[...banks,...newBanks],[banks,newBanks]),today=useMemo(()=>countToday(chosen),[chosen,countToday]);
 const go=(next:number)=>{Keyboard.dismiss();setQuery('');setStep(next)};
 const finish=(audience:Audience)=>{Keyboard.dismiss();onFinish(audience==='negocios'?{audience,banks:[],programs:[],interests:[]}:{audience,banks:newBanks,programs:newPrograms,interests:newInterests})};
 const heading=(title:string,text:string)=><View style={{gap:7}}><RText p={p} accessibilityRole="header" style={{fontSize:30,lineHeight:35,fontWeight:'800',letterSpacing:-1}}>{title}</RText><RText p={p} style={{fontSize:15,lineHeight:22,color:p.muted}}>{text}</RText></View>;
 const point=(icon:RefIconName,title:string,text:string)=><Row style={{gap:14}}><View style={{width:46,height:46,borderRadius:23,alignItems:'center',justifyContent:'center',backgroundColor:p.active}}><RefIcon name={icon} color={p.gold} size={22}/></View><View style={{flex:1,gap:2}}><RText p={p} style={{fontSize:15.5,fontWeight:'800'}}>{title}</RText><Hint p={p}>{text}</Hint></View></Row>;
 const programList=(kind:Program['kind'])=>programs.filter(o=>o.kind===kind&&onboardingCore.matches([o.name,o.program,o.region].join(' '),query));
 const primary=step===0?'Empezar':step===STEPS-1?(today?'Ver mis '+copy.plural(today,'descuento de hoy','descuentos de hoy'):'Entrar a SaleGo'):'Continuar';
 useDialogName('Bienvenida a SaleGo');
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>step?go(step-1):onClose()}>
  <View {...(Platform.OS==='web'?{tabIndex:-1 as const}:null)} style={{outlineWidth:0,flex:1,backgroundColor:p.bg,paddingTop:Math.max(top,12),paddingBottom:Math.max(bottom,12)}}>
   <View style={{width:'100%',maxWidth:560,alignSelf:'center',flex:1}}>
    <Row style={{paddingHorizontal:16,minHeight:52,gap:12}}>
     {step>0?<Pressable accessibilityRole="button" accessibilityLabel="Paso anterior" onPress={()=>go(step-1)} style={pressed({width:44,height:44,alignItems:'center',justifyContent:'center'},.92)}><RefIcon name="left" color={p.ink} size={23}/></Pressable>:<View style={{width:44}}/>}
     <View accessible accessibilityRole="image" accessibilityLabel={`Paso ${step+1} de ${STEPS}`} style={{flex:1,flexDirection:'row',gap:6}}>{Array.from({length:STEPS},(_,i)=><View key={i} style={{flex:1,height:4,borderRadius:2,backgroundColor:i<=step?p.gold:p.line}}/>)}</View>
     <Pressable accessibilityRole="button" onPress={()=>{Keyboard.dismiss();onSkip()}} style={pressed({minWidth:44,height:44,alignItems:'center',justifyContent:'center'})}><RText p={p} style={{fontSize:14.5,fontWeight:'700',color:p.muted}}>Omitir</RText></Pressable>
    </Row>
    <ScrollView key={step} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{flexGrow:1,paddingHorizontal:22,paddingTop:14,paddingBottom:26,gap:22}}>
     {step===0&&<>
      <View style={{alignItems:'center',justifyContent:'center',height:196,borderRadius:28,backgroundColor:p.active}}><GogoMascot p={p} size={160} mood="wave" animate={motion} idle/></View>
      {heading('Los descuentos de tus bancos, en un solo lugar','Soy Gogo. Dime qué bancos usas y te muestro dónde ahorrar hoy.')}
      <View style={{gap:16}}>{point('ranking','Qué descuentos tienes hoy','Según tus bancos y el día.')}{point('pin','Dónde usarlos','Locales cerca de ti, en el mapa.')}{point('wallet','Cuánto vas ahorrando','Anota compras o sube tu cartola.')}</View>
     </>}
     {step===1&&<>{heading('¿Qué bancos usas?','Solo necesitamos el nombre. Nunca pedimos claves ni números de tarjeta.')}<BankGrid p={p} banks={allBanks} selected={chosen} locked={banks} Mark={Mark} onPress={b=>setNewBanks(v=>toggle(v,b))}/></>}
     {step===2&&<>{heading('¿En qué te gustaría ahorrar?','Lo que elijas aparece primero. Igual verás los demás descuentos.')}<View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{allInterests.map(x=><Chip key={x} p={p} label={x} icon={icons[x]||'ranking'} on={interests.includes(x)||newInterests.includes(x)} fixed={interests.includes(x)} onPress={()=>setNewInterests(v=>toggle(v,x))}/>)}</View></>}
     {step===3&&<>{heading('¿Tienes alguna de estas?','Tu tarjeta vecinal y tu compañía de teléfono también dan beneficios. Es opcional.')}
      <View style={[ui.input,{flexDirection:'row',alignItems:'center',gap:9,paddingVertical:0,borderColor:p.line,backgroundColor:p.input}]}><RefIcon name="search" color={p.muted} size={19}/><TextInput accessibilityLabel="Buscar comuna o compañía" placeholder="Comuna o compañía" placeholderTextColor={p.muted} value={query} onChangeText={setQuery} returnKeyType="done" style={{flex:1,minWidth:0,minHeight:46,color:p.ink,fontSize:15}}/></View>
      {([['telefonia','Telefonía e internet'],['municipal','Tarjetas vecinales']] as [Program['kind'],string][]).map(([kind,title])=>{const list=programList(kind);return list.length>0&&<View key={kind} style={{gap:11}}><RText p={p} style={{fontSize:16,fontWeight:'800'}}>{title}</RText><View style={{flexDirection:'row',flexWrap:'wrap',gap:9}}>{list.map(o=><Chip key={o.id} p={p} label={o.name} on={selectedPrograms.includes(o.id)||newPrograms.includes(o.id)} fixed={selectedPrograms.includes(o.id)} onPress={()=>setNewPrograms(v=>toggle(v,o.id))}/>)}</View></View>})}
      {!programList('municipal').length&&!programList('telefonia').length&&<Hint p={p}>No encontramos ese nombre. Puedes seguir sin agregar nada.</Hint>}
     </>}
    </ScrollView>
    <View style={{paddingHorizontal:22,paddingTop:12,gap:10,borderTopWidth:step?1:0,borderColor:p.line}}>
     {step===1&&<View accessibilityLiveRegion="polite"><RText p={p} style={{textAlign:'center',fontSize:14,fontWeight:'700',color:chosen.length?p.gold:p.muted}}>{!chosen.length?'Elige al menos uno para ver tus descuentos':today?copy.plural(today,'descuento','descuentos')+' para hoy':'Hoy no hay descuentos confirmados; sí otros días'}</RText></View>}
     <RButton p={p} primary title={primary} onPress={()=>step===STEPS-1?finish('personas'):go(step+1)} style={{minHeight:52}}/>
     {step===0&&openBeta&&<RText p={p} style={{textAlign:'center',fontSize:14,color:p.muted}}>{openAccounts?'Beta gratis · sin pagos y con cuenta opcional':'Beta gratis · sin cuenta ni pagos'}</RText>}
     {step===0&&!openBeta&&<Pressable accessibilityRole="button" onPress={()=>finish('negocios')} style={pressed({minHeight:44,alignItems:'center',justifyContent:'center'})}><RText p={p} style={{fontSize:14.5,fontWeight:'700',color:p.gold}}>Tengo un comercio</RText></Pressable>}
    </View>
   </View>
  </View>
 </Modal>;
}
