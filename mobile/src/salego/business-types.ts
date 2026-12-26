export type BusinessProfile={name:string;category:string;commune:string};
export type LocalStage='draft'|'ready'|'archived';
export type PromotionDraft={id:string;title:string;offer:string;terms:string;start:string;end:string;status:'draft';localStage?:'ready'|'archived'};
export type BusinessWorkspace={profile:BusinessProfile|null;drafts:PromotionDraft[]};
export const businessCore:{
 LIMIT:number;
 cleanProfile:(v:unknown)=>BusinessProfile|null;
 cleanDraft:(v:unknown)=>PromotionDraft|null;
 cleanWorkspace:(v:unknown)=>BusinessWorkspace;
 saveProfile:(workspace:unknown,raw:unknown)=>BusinessWorkspace;
 saveDraft:(workspace:unknown,raw:unknown)=>BusinessWorkspace;
 removeDraft:(workspace:unknown,id:string)=>BusinessWorkspace;
 stage:(item:PromotionDraft,day:string)=>LocalStage;
 windowState:(item:PromotionDraft,day:string)=>'unknown'|'expired'|'upcoming'|'current';
 setStage:(workspace:unknown,id:string,next:LocalStage,day:string)=>BusinessWorkspace;
 selectDrafts:(workspace:unknown,day:string,filter?:LocalStage|'all',query?:string)=>PromotionDraft[];
 overview:(workspace:unknown,day:string)=>{total:number;draft:number;ready:number;archived:number;upcoming:number;current:number;expired:number;expiring:PromotionDraft[]};
}=require('./business-core');
