export type Audience='personas'|'negocios';
export type OnboardingPreference={status:'pending'|'completed'|'skipped';audience:Audience};
export type OnboardingDraft={audience:Audience;banks:string[];programs:string[];interests:string[]};
export const onboardingCore:{
 clean:(value:unknown)=>OnboardingPreference;
 mergeIds:(existing:unknown,added:unknown,allowed:string[])=>string[];
 finish:(current:unknown,audience:Audience)=>OnboardingPreference;
 skip:(current:unknown)=>OnboardingPreference; shouldWelcome:(current:unknown,lists:unknown[])=>boolean;
 matches:(label:string,query:string)=>boolean;
}=require('./onboarding-core');
