export type BusinessProfile={name:string;category:string;commune:string};
export type PromotionDraft={id:string;title:string;offer:string;terms:string;start:string;end:string;status:'draft'};
export type BusinessWorkspace={profile:BusinessProfile|null;drafts:PromotionDraft[]};
export const businessCore:{
 LIMIT:number;
 cleanProfile:(v:unknown)=>BusinessProfile|null;
 cleanDraft:(v:unknown)=>PromotionDraft|null;
 cleanWorkspace:(v:unknown)=>BusinessWorkspace;
 saveProfile:(workspace:unknown,raw:unknown)=>BusinessWorkspace;
 saveDraft:(workspace:unknown,raw:unknown)=>BusinessWorkspace;
 removeDraft:(workspace:unknown,id:string)=>BusinessWorkspace;
}=require('./business-core');
