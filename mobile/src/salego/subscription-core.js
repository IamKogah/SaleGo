'use strict';
const life=require('./generated/lifecycle696');
// Product prices are catalog data, not payment authorization. The mobile
// prototype never grants entitlements; purchase/trial simulations are local.
const PLANS=Object.freeze([
 {id:'personas-free',audience:'personas',name:'SaleGo Free',monthly:0,features:['Acceso a descuentos','Personalización básica','Publicidad discreta']},
 {id:'personas-plus',audience:'personas',name:'SaleGo Plus',monthly:1990,annual:19104,trialDays:7,features:['Análisis de ahorro y datos','Beneficios exclusivos previstos','Sin publicidad cuando Plus esté habilitado']},
 {id:'negocios-plus',audience:'negocios',name:'Negocios Plus',monthly:9990,features:['Hasta 3 descuentos simultáneos','Publicación con revisión','Estadísticas y canjes']},
 {id:'negocios-premium',audience:'negocios',name:'Negocios Premium',monthly:19990,features:['Hasta 10 descuentos simultáneos','Publicación con revisión','Estadísticas y canjes']}
].map(x=>Object.freeze({...x,features:Object.freeze(x.features)})));
const plan=(id)=>PLANS.find(p=>p.id===id);
function addDays(day,days){const date=new Date(day+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);}
function addMonths(day,months){const date=new Date(day+'T00:00:00Z'),original=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+months);const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();date.setUTCDate(Math.min(original,last));return date.toISOString().slice(0,10);}
function quote(id,period,mode,day){
 const p=plan(id);
 if(!p||!p.monthly||!life.valid(day)||!['monthly','annual'].includes(period)||!['purchase','trial'].includes(mode)||period==='annual'&&!p.annual||mode==='trial'&&!p.trialDays)return null;
 const referencePrice=period==='annual'?p.annual:p.monthly;
 const expires=mode==='trial'?addDays(day,p.trialDays):addMonths(day,period==='annual'?12:1);
 return {planId:id,audience:p.audience,period,mode,started:day,expires,referencePrice,charge:0,renews:false,environment:'demo'};
}
function cleanDemo(value,day){
 if(!life.valid(day)||!value||typeof value!=='object'||value.environment!=='demo'||!life.valid(value.started)||value.started>day)return null;
 // Derive price, end date and audience from the plan, never from stored claims.
 const result=quote(value.planId,value.period,value.mode,value.started);
 if(!result||result.audience!==value.audience)return null;
 return result;
}
function cleanSubscriptions(value,day){
 const result={personas:null,negocios:null};
 if(!value||typeof value!=='object')return result;
 for(const audience of ['personas','negocios']){
  const demo=cleanDemo(value[audience],day);
  if(demo&&demo.audience===audience)result[audience]=demo;
 }
 return result;
}
function subscriptionView(value,audience,day){
 if(!['personas','negocios'].includes(audience))return null;
 const demo=cleanSubscriptions(value,day)[audience];
 // No linked account/provider: never infer a paid status from local demo data.
 return {actualPlan:audience==='personas'?'personas-free':null,linked:false,billingEnabled:false,demo,demoStatus:!demo?'none':day<demo.expires?'preview':'expired'};
}
function saveDemo(value,proposal,day){
 const cleaned=cleanSubscriptions(value,day);
 if(!proposal||proposal.started!==day||proposal.environment!=='demo')return cleaned;
 const demo=cleanDemo(proposal,day);
 if(!demo)return cleaned;
 return {...cleaned,[demo.audience]:demo};
}
function clearDemo(value,audience,day){
 const clean=cleanSubscriptions(value,day);
 return ['personas','negocios'].includes(audience)?{...clean,[audience]:null}:clean;
}
module.exports={PLANS,plan,quote,cleanSubscriptions,subscriptionView,saveDemo,clearDemo};
