import React,{useState} from 'react';
import {Alert,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon} from './ReferenceUI';
import {core} from './types';
import {Audience,BillingPeriod,DemoMode,SubscriptionPlan,Subscriptions,subscriptionCore} from './subscription-types';

type Props={p:Palette;today:string;subscriptions:Subscriptions;update:(f:(value:Subscriptions)=>Subscriptions)=>void;openWeb:()=>void};
const dateLabel=(value:string)=>value.split('-').reverse().join('-');
export default function SubscriptionPanel({p,today,subscriptions,update,openWeb}:Props){
 const [audience,setAudience]=useState<Audience>('personas');
 const [period,setPeriod]=useState<BillingPeriod>('monthly');
 const status=subscriptionCore.subscriptionView(subscriptions,audience,today);
 if(!status)return null;
 const demo=status.demo;
 const demoPlan=demo?subscriptionCore.plan(demo.planId):undefined;
 const choose=(plan:SubscriptionPlan,mode:DemoMode)=>{
  const quote=subscriptionCore.quote(plan.id,audience==='personas'?period:'monthly',mode,today);
  if(!quote)return;
  Alert.alert(mode==='trial'?'Probar suscripción':'Simular compra',plan.name+' · '+core.money(quote.referencePrice)+' CLP / '+(quote.period==='annual'?'año':'mes')+'\n'+(mode==='trial'?'Prueba de 7 días, fin simulado '+dateLabel(quote.expires)+'.\n':'Período simulado hasta '+dateLabel(quote.expires)+'.\n')+'Cobro real: $0. Sin renovación, sin contrato y sin activar permisos ni beneficios Plus.',[
   {text:'Cancelar',style:'cancel'},
   {text:'Confirmar simulación',onPress:()=>update(value=>subscriptionCore.saveDemo(value,quote,today))}
  ]);
 };
 return <Panel p={p} style={{gap:14}}>
  <Head p={p}>Suscripción</Head>
  <Row style={{gap:8}}><RButton p={p} title="Personas" active={audience==='personas'} style={{flex:1}} onPress={()=>setAudience('personas')}/><RButton p={p} title="Negocios" active={audience==='negocios'} style={{flex:1}} onPress={()=>{setAudience('negocios');setPeriod('monthly')}}/></Row>
  <View style={{backgroundColor:p.bg,borderColor:p.line,borderWidth:1,borderRadius:15,padding:12,gap:5}}>
   <Hint p={p}>Plan de esta cuenta</Hint>
   <RText p={p} style={{fontWeight:'800',fontSize:17}}>{status.actualPlan?'SaleGo Free · local':'Sin suscripción de negocios vinculada'}</RText>
   <Hint p={p}>Sin sesión de pago vinculada. Los cobros reales están desactivados.</Hint>
   {demo&&demoPlan&&<View style={{borderTopWidth:1,borderColor:p.line,paddingTop:10,marginTop:5,gap:6}}>
    <RText p={p} style={{color:p.gold,fontWeight:'800'}}>{status.demoStatus==='expired'?'Simulación finalizada':demo.mode==='trial'?'Prueba gratuita simulada':'Contratación simulada'} · {demoPlan.name}</RText>
    <Hint p={p}>{core.money(demo.referencePrice)} CLP / {demo.period==='annual'?'año':'mes'} · fin simulado {dateLabel(demo.expires)} · sin renovación</Hint>
    <Hint p={p}>No es un plan pagado. No activa funciones ni permisos.</Hint>
    <RButton p={p} title="Quitar simulación" onPress={()=>Alert.alert('Quitar simulación','Solo se elimina la selección local.',[{text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:()=>update(value=>subscriptionCore.clearDemo(value,audience,today))}])}/>
   </View>}
  </View>
  {audience==='personas'&&<Row style={{gap:8}}><RButton p={p} title="Mensual" active={period==='monthly'} onPress={()=>setPeriod('monthly')} style={{flex:1}}/><RButton p={p} title="Anual · 20% menos" active={period==='annual'} onPress={()=>setPeriod('annual')} style={{flex:1}}/></Row>}
  {subscriptionCore.PLANS.filter(plan=>plan.audience===audience).map(plan=>{
   const annual=audience==='personas'&&period==='annual'&&!!plan.annual;
   const price=annual?plan.annual!:plan.monthly;
   const selected=demo?.planId===plan.id&&status.demoStatus==='preview';
   const isFree=plan.id==='personas-free';
   return <View key={plan.id} style={{borderRadius:18,borderWidth:1.3,borderColor:isFree?p.line:p.gold,backgroundColor:p.surface,overflow:'hidden',padding:15,gap:12}}>
    {!isFree&&<LinearGradient pointerEvents="none" colors={[p.active,p.surface]} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>}
    <Row style={{justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
     <RText p={p} style={{fontSize:19,fontWeight:'800',flexShrink:1}}>{plan.name}</RText>
     {(isFree||selected)&&<View style={{backgroundColor:isFree?p.active:'#FFDB7B',paddingHorizontal:9,paddingVertical:5,borderRadius:16}}><Text style={{fontSize:11,fontWeight:'800',color:isFree?p.ink:'#332305'}}>{isFree?'Plan local':'Simulación'}</Text></View>}
    </Row>
    <Row style={{flexWrap:'wrap',alignItems:'baseline',gap:5}}><RText p={p} style={{fontSize:34,fontWeight:'800',letterSpacing:-1}}>{core.money(price)}</RText><Hint p={p}>CLP / {annual?'año':'mes'}</Hint></Row>
    {annual&&<Hint p={p}>Equivale a $1.592 al mes · 20% respecto del mensual.</Hint>}
    {plan.features.map(feature=><Row key={feature} style={{alignItems:'flex-start',gap:8}}><RefIcon name="check" size={19} color={p.gold}/><RText p={p} style={{fontSize:14,flex:1,lineHeight:20}}>{feature}</RText></Row>)}
    {!isFree&&<><RButton p={p} title={selected?'Cambiar simulación':'Comprar · simulación'} primary onPress={()=>choose(plan,'purchase')}/>{!!plan.trialDays&&<RButton p={p} title={'Simular prueba gratuita de '+plan.trialDays+' días'} onPress={()=>choose(plan,'trial')}/>}</>}
   </View>;
  })}
  <Hint p={p}>Precios en pesos chilenos. Las simulaciones se guardan en este dispositivo; no solicitan medios de pago, no generan cobros y no otorgan acceso de negocio.</Hint>
  <RButton p={p} title="Consultar cuenta en beta web" onPress={openWeb}/>
 </Panel>;
}
