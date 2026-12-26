export type Audience='personas'|'negocios';
export type PlanId='personas-free'|'personas-plus'|'negocios-plus'|'negocios-premium';
export type BillingPeriod='monthly'|'annual';
export type DemoMode='purchase'|'trial';
export type SubscriptionPlan={id:PlanId;audience:Audience;name:string;monthly:number;annual?:number;trialDays?:number;features:readonly string[]};
export type SubscriptionDemo={planId:PlanId;audience:Audience;period:BillingPeriod;mode:DemoMode;started:string;expires:string;referencePrice:number;charge:0;renews:false;environment:'demo'};
export type Subscriptions=Record<Audience,SubscriptionDemo|null>;
export const subscriptionCore:{
 PLANS:readonly SubscriptionPlan[];
 plan:(id:PlanId)=>SubscriptionPlan|undefined;
 quote:(id:PlanId,period:BillingPeriod,mode:DemoMode,day:string)=>SubscriptionDemo|null;
 cleanSubscriptions:(data:unknown,day:string)=>Subscriptions;
 subscriptionView:(data:unknown,audience:Audience,day:string)=>{actualPlan:'personas-free'|null;linked:false;billingEnabled:false;demo:SubscriptionDemo|null;demoStatus:'none'|'preview'|'expired'}|null;
 saveDemo:(data:unknown,proposal:SubscriptionDemo,day:string)=>Subscriptions;
 clearDemo:(data:unknown,audience:Audience,day:string)=>Subscriptions;
}=require('./subscription-core');
