import React,{useState} from 'react';
import {Keyboard,Modal,Pressable,ScrollView,TextInput,View} from 'react-native';
import {Head,Hint,Palette,Panel,RButton,RefIcon,RefIconName,RText,ui} from './ReferenceUI';
import {Audience,OnboardingDraft,onboardingCore} from './onboarding-types';
import type {Program} from './wallet-types';

type Option={id:string;label:string;detail?:string};
type Props={p:Palette;top:number;bottom:number;audience:Audience;allBanks:string[];banks:string[];programs:Program[];selectedPrograms:string[];allInterests:string[];interests:string[];onFinish:(value:OnboardingDraft)=>void;onSkip:()=>void;onClose:()=>void};
const stepTitles=['Tu espacio','Tus bancos','Tarjetas vecinales','Telefonía','Tus intereses'];
function ChoiceRow({p,option,active,existing,onPress}:{p:Palette;option:Option;active:boolean;existing?:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="checkbox" accessibilityState={{checked:active,disabled:!!existing}} disabled={existing} onPress={onPress} style={{minHeight:52,padding:12,borderWidth:1,borderColor:active?p.gold:p.line,borderRadius:13,backgroundColor:active?p.active:p.surface,flexDirection:'row',alignItems:'center',gap:10}}>
  <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'700'}}>{option.label}</RText>{!!(existing||option.detail)&&<Hint p={p}>{[option.detail,existing?'Ya guardado':null].filter(Boolean).join(' · ')}</Hint>}</View>
  <View style={{width:26,height:26,borderRadius:8,borderColor:active?p.gold:p.line,borderWidth:1,backgroundColor:active?p.gold:p.bg,alignItems:'center',justifyContent:'center'}}>{active&&<RefIcon name="check" color={p.bg} size={17}/>}</View>
 </Pressable>;
}
function ModeCard({p,title,description,icon,active,onPress}:{p:Palette;title:string;description:string;icon:RefIconName;active:boolean;onPress:()=>void}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:active}} onPress={onPress} style={{padding:16,borderRadius:19,borderWidth:1,borderColor:active?p.gold:p.line,backgroundColor:active?p.active:p.surface,gap:12}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:10}}><RefIcon name={icon} size={25} color={p.gold}/><View style={{flex:1}}><Head p={p}>{title}</Head></View>{active&&<RefIcon name="check" color={p.gold}/>}</View>
  <Hint p={p}>{description}</Hint>
 </Pressable>;
}
export default function Onboarding({p,top,bottom,audience:initial,allBanks,banks,programs,selectedPrograms,allInterests,interests,onFinish,onSkip,onClose}:Props){
 const [step,setStep]=useState(0),[audience,setAudience]=useState<Audience>(initial),[newBanks,setNewBanks]=useState<string[]>([]),[newPrograms,setNewPrograms]=useState<string[]>([]),[newInterests,setNewInterests]=useState<string[]>([]),[query,setQuery]=useState('');
 const business=audience==='negocios';
 const finish=()=>{Keyboard.dismiss();onFinish({audience,banks:business?[]:newBanks,programs:business?[]:newPrograms,interests:business?[]:newInterests})};
 const changeStep=(next:number)=>{Keyboard.dismiss();setQuery('');setStep(next)};
 const toggle=(v:string[],id:string)=>v.includes(id)?v.filter(x=>x!==id):[...v,id];
 const options:Option[]=step===1?allBanks.map(b=>({id:b,label:b})):step===2||step===3?programs.filter(o=>o.kind===(step===2?'municipal':'telefonia')).map(o=>({id:o.id,label:o.name,detail:step===2?o.region:o.program})):step===4?allInterests.map(i=>({id:i,label:i})):[];
 const existing=step===1?banks:step===4?interests:selectedPrograms;
 const added=step===1?newBanks:step===4?newInterests:newPrograms;
 const select=(id:string)=>{if(step===1)setNewBanks(v=>toggle(v,id));else if(step===4)setNewInterests(v=>toggle(v,id));else setNewPrograms(v=>toggle(v,id))};
 const filtered=options.filter(o=>onboardingCore.matches(o.label+' '+(o.detail||''),query));
 const count=options.filter(o=>existing.includes(o.id)||added.includes(o.id)).length;
 const last=step===4||step===0&&business;
 return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
  <View style={{flex:1,backgroundColor:p.bg,paddingTop:Math.max(top,12),paddingBottom:Math.max(bottom,10)}}>
   <View style={{width:'100%',maxWidth:700,alignSelf:'center',flex:1}}>
    <View style={{paddingHorizontal:20,paddingVertical:10,gap:13}}>
     <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10}}>
      <RText p={p} style={{fontSize:21,fontWeight:'800',color:p.gold}}>SaleGo</RText>
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar configuración sin guardar" onPress={onClose} style={{minHeight:44,justifyContent:'center',paddingHorizontal:10}}><RText p={p} style={{color:p.muted}}>Cerrar ×</RText></Pressable>
     </View>
     {!business&&<View style={{flexDirection:'row',gap:5}}>{stepTitles.map((_,i)=><View key={i} style={{flex:1,height:4,borderRadius:3,backgroundColor:i<=step?p.gold:p.line}}/>)}</View>}
     <Hint p={p}>{business?'Configura tu espacio de empresa':`Paso ${step+1} de ${stepTitles.length}`}</Hint>
    </View>
    <ScrollView key={step} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{paddingHorizontal:20,paddingBottom:20,gap:12}}>
     <RText p={p} style={{fontSize:29,fontWeight:'800',letterSpacing:-.9}}>{stepTitles[step]}</RText>
     {step===0?<><Hint p={p}>Elige cómo quieres usar SaleGo. Puedes cambiar de espacio en Mi cuenta en cualquier momento, incluso sin registrarte.</Hint>
      <ModeCard p={p} title="Personas" description="Descubre descuentos de tus bancos y membresías, organiza tus favoritos y registra tu ahorro." icon="user" active={!business} onPress={()=>setAudience('personas')}/>
      <ModeCard p={p} title="Empresas" description="Abre tu espacio comercial para preparar promociones, gestionar tu perfil local y conocer los planes para negocios." icon="grid" active={business} onPress={()=>setAudience('negocios')}/>
      {business&&<Panel p={p}><Head p={p}>Tu espacio comercial</Head><Hint p={p}>Al continuar, podrás crear o editar el perfil desde Mi cuenta. No se concede ningún rol comercial, no se publica nada ni se activa un plan.</Hint></Panel>}
      <Hint p={p}>Tus preferencias se guardan en este dispositivo. No modificaremos las tarjetas, membresías ni datos que ya tengas.</Hint></>:<>
      <Hint p={p}>{step===1?'Selecciona los bancos que usas. Podrás precisar tipos y redes de tarjeta después en tu billetera.':step===2?'Selecciona las credenciales vecinales que tienes. SaleGo no comprueba residencia ni elegibilidad individual.':step===3?'Agrega las compañías de telecomunicaciones de las que eres cliente. Las condiciones dependen de tu plan.':'Elige las categorías que más te interesan. Se priorizarán en Inicio sin ocultar los demás descuentos.'}</Hint>
      <RText p={p} style={{color:p.gold,fontWeight:'700'}}>{count} seleccionados</RText>
      {step!==4&&<View style={[ui.input,{flexDirection:'row',alignItems:'center',gap:9,borderColor:p.line,backgroundColor:p.input}]}><RefIcon name="search" color={p.muted} size={19}/><TextInput accessibilityLabel={'Buscar '+stepTitles[step].toLowerCase()} placeholder="Buscar" placeholderTextColor={p.muted} value={query} onChangeText={setQuery} returnKeyType="done" style={{flex:1,minWidth:0,color:p.ink,fontSize:15}}/></View>}
      {filtered.map(o=><ChoiceRow key={o.id} p={p} option={o} active={existing.includes(o.id)||added.includes(o.id)} existing={existing.includes(o.id)} onPress={()=>select(o.id)}/>)}
      {filtered.length===0&&<Hint p={p}>Sin resultados. Prueba otro término o continúa sin agregar.</Hint>}
      <Hint p={p}>Este paso es opcional. Tus selecciones anteriores se conservan; puedes quitarlas en Billetera o Preferencias.</Hint>
     </>}
    </ScrollView>
    <View style={{paddingHorizontal:20,paddingTop:10,gap:8,borderTopWidth:1,borderColor:p.line}}>
     <RButton p={p} primary title={last?business?'Ir a Empresas':'Guardar y ver mis beneficios':'Continuar'} onPress={()=>last?finish():changeStep(step+1)}/>
     <View style={{flexDirection:'row',gap:8}}>
      {step>0&&<RButton p={p} title="Atrás" style={{flex:1}} onPress={()=>changeStep(step-1)}/>}
      <RButton p={p} title="Omitir configuración" style={{flex:1}} onPress={()=>{Keyboard.dismiss();onSkip()}}/>
     </View>
    </View>
   </View>
  </View>
 </Modal>;
}
