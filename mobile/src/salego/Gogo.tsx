import React,{useEffect,useMemo,useState} from 'react';
import {Pressable,View,useDrawn} from './drawn';
import {AccessibilityInfo,Animated,AppState,Platform} from 'react-native';

import {SvgXml} from 'react-native-svg';
import {craftCore} from './craft-types';
import type {Craft} from './theme-types';
import {Head,Hint,Palette,Panel,RefIcon,Row,RText,RButton,pressed,NavigationRow,Segments} from './ReferenceUI';
import {gogoCore,GogoAchievement,GogoMessage,GogoMood,GogoOutfit,GogoState,GogoSmartTip,GogoMissionId,GogoMissionView,GogoLook} from './gogo-types';

const art:{svg:(p:Palette,outfit:GogoOutfit,mood:GogoMood,blink?:boolean)=>string}=require('./gogo-art');
// En las apariencias hechas a mano, Gogo toma los colores del logo de esa apariencia, el trazo de su
// material y un contorno. Con «Por apariencia» también se pone el traje de la fiesta.
function craftedGogo(p:Palette,craft:Craft,outfit:GogoOutfit,mood:GogoMood,blink:boolean){
 const {foreground:top,ribbon:low}=p.logo,ink=p.dark?p.bg:'#2B2740';
 const svg=art.svg({...p,season:undefined,smile:craft.smile} as Palette,outfit==='theme'?craft.look:outfit,mood,blink);
 const lined=svg.replace(new RegExp('fill="(?:'+top+'|'+low+')" stroke="none" stroke-width="[\\d.]+"','g'),m=>m.replace(/stroke="none" stroke-width="[\d.]+"/,'stroke="'+ink+'" stroke-width="4"')).replace(/<ellipse cx="39" cy="149"[^>]*>/,m=>m+'<path d="M46 128A20 22 0 0 0 44 170" fill="none" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/>');
 return craftCore.art(craft.kind,lined,1.5,84,.35);
}
export function useGogoForeground(){
 const [active,setActive]=useState(()=>AppState.currentState!=='background'&&AppState.currentState!=='inactive');
 useEffect(()=>{const sub=AppState.addEventListener('change',value=>setActive(value!=='background'&&value!=='inactive'));return()=>sub.remove()},[]);
 return active;
}
export function useGogoMotion(enabled:boolean){
 const [reduce,setReduce]=useState(true);
 const active=useGogoForeground();
 useEffect(()=>{
  if(!enabled)return;
  if(Platform.OS==='web'&&typeof window!=='undefined'&&typeof window.matchMedia==='function'){
   const query=window.matchMedia('(prefers-reduced-motion: reduce)');
   const update=()=>setReduce(query.matches);
   // Initial sync scheduled to avoid an extra synchronous render during the effect.
   const timer=setTimeout(update,0);
   query.addEventListener?.('change',update);
   return()=>{clearTimeout(timer);query.removeEventListener?.('change',update)};
  }
  let mounted=true;
  if(typeof AccessibilityInfo.isReduceMotionEnabled==='function')AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(mounted)setReduce(v)}).catch(()=>{});
  const sub=typeof AccessibilityInfo.addEventListener==='function'?AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce):undefined;
  return()=>{mounted=false;sub?.remove?.()};
 },[enabled]);
 return enabled&&active&&!reduce;
}
export function GogoMascot({p,size=116,outfit='theme',mood='wave',animate=false,idle=false}:{p:Palette;size?:number;outfit?:GogoOutfit;mood?:GogoMood;animate?:boolean;idle?:boolean}){
 const motion=useGogoMotion(animate);
 const [blink,setBlink]=useState(false);
 const craft=useDrawn()?.craft,xml=useMemo(()=>craft?craftedGogo(p,craft,outfit,mood,motion&&blink):art.svg(p,outfit,mood,motion&&blink),[p,outfit,mood,motion,blink,craft]);
 const [bounce]=useState(()=>new Animated.Value(0));
 useEffect(()=>{
  bounce.setValue(0);
  if(!motion)return;
  let sequence:Animated.CompositeAnimation|undefined,blinkTimer:ReturnType<typeof setTimeout>|undefined;
  const makeBlink=()=>{setBlink(true);if(blinkTimer)clearTimeout(blinkTimer);blinkTimer=setTimeout(()=>setBlink(false),130)};
  const react=(greeting:boolean)=>{
   sequence?.stop();bounce.setValue(0);
   const options={duration:greeting?280:850,useNativeDriver:Platform.OS!=='web',isInteraction:false};
   sequence=Animated.sequence([Animated.timing(bounce,{...options,toValue:greeting?1:.35}),Animated.timing(bounce,{...options,toValue:0})]);sequence.start();
   makeBlink();
  };
  const entrance=setTimeout(()=>react(true),250);
  const breathe=idle?setInterval(()=>react(false),12000):undefined;
  const greet=idle?setInterval(()=>react(true),45000):undefined;
  return()=>{clearTimeout(entrance);if(breathe)clearInterval(breathe);if(greet)clearInterval(greet);if(blinkTimer)clearTimeout(blinkTimer);sequence?.stop();bounce.setValue(0)};
 },[bounce,motion,mood,outfit,idle]);
 return <Animated.View pointerEvents="none" style={{width:size,height:size,transform:[{translateY:bounce.interpolate({inputRange:[0,1],outputRange:[0,-2]})},{scale:bounce.interpolate({inputRange:[0,1],outputRange:[1,1.035]})}]}}><SvgXml xml={xml} width={size} height={size}/></Animated.View>;
}
export function GogoLink({p,pending,onPress}:{p:Palette;pending:number;onPress:()=>void}){
 return <NavigationRow p={p} icon="gogo" title="Gogo · Asistente de ahorro" subtitle={pending?pending+' artículos programados pendientes':'Consejos, misiones y accesorios'} onPress={onPress}/>;
}
export function GogoSettings({p,state,onChange,onOpen,compact=false}:{p:Palette;state:GogoState;onChange:(state:GogoState)=>void;onOpen?:()=>void;compact?:boolean}){
 return <View style={{gap:10}}>
  {!compact&&<Row style={{gap:10}}><GogoMascot p={p} size={66} outfit={state.outfit}/><View style={{flex:1,gap:3}}><Head p={p}>Gogo flotante</Head><Hint p={p}>Toca a Gogo para abrir el asistente. Arrástralo y se quedará en el lateral más cercano.</Hint></View></Row>}
  <Pressable accessibilityRole="switch" accessibilityState={{checked:state.floating}} onPress={()=>onChange({...state,floating:!state.floating})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.floating?'check':'gogo'} color={p.gold} size={21}/><RText p={p} style={{flex:1,fontWeight:'700'}}>Mostrar a Gogo sobre la app</RText><Hint p={p}>{state.floating?'Sí':'No'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityState={{checked:state.motion}} onPress={()=>onChange({...state,motion:!state.motion})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.motion?'check':'settings'} color={p.gold} size={21}/><RText p={p} style={{flex:1,fontWeight:'700'}}>Animaciones de Gogo</RText><Hint p={p}>{state.motion?'Activadas':'Desactivadas'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityLabel="Consejos de Gogo" accessibilityState={{checked:state.smartTips}} onPress={()=>onChange({...state,smartTips:!state.smartTips})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.smartTips?'check':'gogo'} color={p.gold} size={21}/><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>Consejos de Gogo</RText><Hint p={p}>Un globo útil al día como máximo.</Hint></View><Hint p={p}>{state.smartTips?'Sí':'No'}</Hint></Pressable>
  <Pressable accessibilityRole="switch" accessibilityLabel="Descanso de Gogo" accessibilityState={{checked:state.discreet}} onPress={()=>onChange({...state,discreet:!state.discreet})} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}><RefIcon name={state.discreet?'check':'settings'} color={p.gold} size={21}/><View style={{flex:1}}><RText p={p} style={{fontWeight:'700'}}>Descanso de Gogo</RText><Hint p={p}>Tras 30 segundos sin usarlo se asoma desde el lado de la pantalla y luego se duerme. Tócalo para que vuelva.</Hint></View><Hint p={p}>{state.discreet?'Sí':'No'}</Hint></Pressable>
  <RButton p={p} title="Restablecer posición" onPress={()=>onChange({...state,position:{x:1,y:1}})}/>
  {onOpen&&<RButton p={p} title="Abrir asistente, misiones y armario" onPress={onOpen} primary/>}
  <Hint p={p}>Puedes ocultarlo sin perder tus accesorios. Respeta el movimiento reducido del dispositivo.</Hint>
 </View>;
}
function GogoMissions({p,week,onMission,onCloset}:{p:Palette;week:GogoMissionView;onMission:(id:GogoMissionId)=>void;onCloset:()=>void}){
 const short=(d:string)=>d.slice(8)+'/'+d.slice(5,7);
 const completed=week.complete===week.total;
 const next=week.rewards.find(r=>!r.achieved);
 return <View style={{gap:10}}>
  <View style={{backgroundColor:p.input,borderRadius:14,padding:12,gap:7}}>
   <Row style={{justifyContent:'space-between',alignItems:'center'}}>
    <RText p={p} style={{fontWeight:'800'}}>{completed?'¡Semana completada!':week.complete+' de '+week.total+' misiones'}</RText><Hint p={p}>{short(week.start)} – {short(week.end)}</Hint>
   </Row>
   <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:week.total,now:week.complete}} style={{height:6,backgroundColor:p.line,borderRadius:8,overflow:'hidden'}}><View style={{height:6,borderRadius:8,backgroundColor:p.gold,width:`${week.complete/Math.max(1,week.total)*100}%`}}/></View>
   <Hint p={p}>{week.completedWeeks} {week.completedWeeks===1?'semana completada':'semanas completadas'}. Tus premios no caducan.</Hint>
  </View>
  {week.items.map(m=><View key={m.id} style={{gap:7,borderBottomWidth:1,borderColor:p.line,paddingBottom:10}}>
   <Row style={{gap:9,alignItems:'flex-start'}}>
    <View style={{width:34,height:34,alignItems:'center',justifyContent:'center',borderRadius:12,backgroundColor:p.input}}><RefIcon name={m.done?'check':m.id==='list'?'cart':m.id==='conditions'?'ranking':'calendar'} color={p.gold} size={19}/></View>
    <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800'}}>{m.label}</RText><Hint p={p}>{m.description}</Hint>{m.done&&<RText p={p} style={{fontWeight:'700',color:p.gold,fontSize:12}}>Completada</RText>}</View>
   </Row>
   {!m.done&&<RButton p={p} title={m.action} onPress={()=>onMission(m.id)}/>}
  </View>)}
  <Row style={{gap:10,alignItems:'center'}}>
   <GogoMascot p={p} outfit={next?.id||'champion'} mood={completed?'celebrate':'wave'} size={80}/>
   <View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800'}}>{next?'Próximo premio: '+next.label:'¡Colección de misiones completa!'}</RText><Hint p={p}>{next?next.current+' de '+next.target+' semanas · '+next.description:'Puedes seguir organizando tu ahorro a tu ritmo.'}</Hint></View>
  </Row>
  <RButton p={p} title="Ver el ropero de Gogo" onPress={onCloset}/>
  <Hint p={p}>Las misiones se renuevan cada lunes. No necesitas comprar, gastar ni registrar montos. No hay penalizaciones por saltar una semana.</Hint>
 </View>
}
const closetTabs=[{id:'basic',label:'Básicos'},{id:'season',label:'Temporadas'},{id:'legacy',label:'Logros'},{id:'weekly',label:'Misiones'}];
function GogoCloset({p,state,progress,week,onChange}:{p:Palette;state:GogoState;progress:GogoAchievement[];week:GogoMissionView;onChange:(state:GogoState)=>void}){
 const [category,setCategory]=useState('basic');
 const reward=category==='legacy'?progress:category==='weekly'?week.rewards:[];
 const looks:GogoLook[]=category==='basic'?gogoCore.basicLooks:category==='season'?gogoCore.seasonalLooks:reward;
 return <View style={{gap:10}}>
  <Hint p={p}>Equipa tu conjunto favorito. Las temporadas son gratuitas todo el año y los conjuntos especiales se desbloquean con tus hábitos.</Hint>
  <Segments p={p} value={category} options={closetTabs} onChange={setCategory}/>
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:8}}>
   {looks.map(look=>{
    const achievement=reward.find(r=>r.id===look.id);
    const available=!achievement||state.unlocked.includes(achievement.id),active=state.outfit===look.id;
    return <View key={look.id} style={{width:'48%',borderRadius:15,borderWidth:active?2:1,borderColor:active?p.gold:p.line,backgroundColor:p.input,padding:9,gap:5}}>
     <View style={{alignItems:'center',paddingVertical:5}}><GogoMascot p={p} size={94} outfit={look.id}/></View>
     <RText p={p} style={{fontWeight:'800',textAlign:'center'}}>{look.label}</RText>
     <Hint p={p}>{look.description}</Hint>
     <Hint p={p}>{active?'Equipado':available?achievement?'Desbloqueado':'Gratis':achievement?achievement.current+' de '+achievement.target+(category==='weekly'?' semanas':'')+' · Bloqueado':'Bloqueado'}</Hint>
     {available&&!active&&<RButton p={p} title={'Equipar '+look.label} onPress={()=>onChange(gogoCore.choose(state,look.id))}/>}
    </View>
   })}
  </View>
  <Hint p={p}>Tu aspecto elegido y los premios se guardan en este dispositivo, incluso si cambias de tema.</Hint>
 </View>
}
export function GogoPanel({p,state,progress,tip,smartTips,onSmartTip,onChange,onList,onBenefits,onSavings,today,onMission}:{p:Palette;state:GogoState;progress:GogoAchievement[];tip:GogoMessage;smartTips:GogoSmartTip[];onSmartTip:(tip:GogoSmartTip)=>void;onChange:(state:GogoState)=>void;onList:()=>void;onBenefits:()=>void;onSavings:()=>void;today:string;onMission:(id:GogoMissionId)=>void}){
 const [section,setSection]=useState<'missions'|'closet'|'settings'|null>(null);
 const unlocked=gogoCore.reconcile(state,progress),week=gogoCore.missionsFor(unlocked,today);
 const action=tip.action==='list'?{title:'Ver lista de compras',go:onList}:tip.action==='benefits'?{title:'Ver agenda de hoy',go:onBenefits}:{title:'Ver mi ahorro',go:onSavings};
 const toggle=(id:'missions'|'closet'|'settings')=>setSection(v=>v===id?null:id);
 return <Panel p={p} style={{gap:11}}>
  <Row style={{alignItems:'center',gap:9}}>
   <GogoMascot p={p} size={104} outfit={unlocked.outfit} mood={tip.mood} animate={unlocked.motion}/>
   <View style={{flex:1,minWidth:0,gap:5}}>
    <Head p={p}>¡Hola! Soy Gogo</Head><RText p={p} style={{lineHeight:20}}>{tip.message}</RText>
   </View>
  </Row>
  <RButton p={p} title={action.title} onPress={action.go} primary/>
  {smartTips.length>0&&<View style={{borderTopWidth:1,borderColor:p.line,paddingTop:9,gap:6}}>
   <Head p={p}>Consejos de hoy</Head>
   {smartTips.slice(0,3).map(t=><NavigationRow key={t.key} p={p} icon={t.action==='list'?'cart':t.action==='savings'?'wallet':'gogo'} title={t.title} subtitle={t.message} onPress={()=>onSmartTip(t)}/>)}
  </View>}
  {([{id:'missions',icon:'calendar',title:'Misiones de la semana',subtitle:week.complete===week.total?'¡Semana completada!':week.complete+' de '+week.total+' misiones semanales'},{id:'closet',icon:'gogo',title:'Ropero de Gogo',subtitle:unlocked.unlocked.length+' de '+(progress.length+week.rewards.length)+' conjuntos especiales desbloqueados'},{id:'settings',icon:'settings',title:'Ajustes de Gogo',subtitle:'Posición, consejos y animaciones'}] as const).map(item=><View key={item.id} style={{borderTopWidth:1,borderColor:p.line,gap:10,paddingTop:8}}>
   <Pressable accessibilityRole="button" accessibilityLabel={item.title} accessibilityState={{expanded:section===item.id}} onPress={()=>toggle(item.id)} style={pressed({minHeight:44,flexDirection:'row',alignItems:'center',gap:9})}>
    <View style={{width:36,height:36,borderRadius:12,backgroundColor:p.input,justifyContent:'center',alignItems:'center'}}><RefIcon name={item.icon} color={p.gold} size={20}/></View>
    <View style={{flex:1,gap:2}}><RText p={p} style={{fontWeight:'800'}}>{item.title}</RText><Hint p={p}>{item.subtitle}</Hint></View><RefIcon name={section===item.id?'down':'right'} color={p.gold} size={18}/>
   </Pressable>
   {section===item.id&&(item.id==='missions'?<GogoMissions p={p} week={week} onMission={onMission} onCloset={()=>setSection('closet')}/>:item.id==='closet'?<GogoCloset p={p} state={unlocked} progress={progress} week={week} onChange={onChange}/>:<GogoSettings p={p} state={unlocked} onChange={onChange} compact/>)}
  </View>)}
  <Hint p={p}>Consejos basados en tu lista y registros locales. No garantiza descuentos ni te recomienda gastar más.</Hint>
 </Panel>;
}
