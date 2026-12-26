import type {Benefit} from './types';
import type {Program,CampaignNotice,ProgramConvenio} from './wallet-types';
import type {MemberItem} from './my-benefits-types';
export type OfferContext={offerId:string;name:string;bank:string;category:string;discount:string;mode:'purchase'|'simulate';rate:string};
export const experience:{
 favoriteView:(rows:Benefit[],period:string,day:string)=>Benefit[];
 orderDiscovery:(rows:Benefit[],interests:string[],day:string)=>Benefit[];
 offerContext:(offer:Benefit,day:string,mode:OfferContext['mode'])=>OfferContext|null;
 memberKey:(programId:string,id:string)=>string;
 cleanMemberFavorites:(value:unknown,programs:Program[],campaigns:CampaignNotice[],convenios:ProgramConvenio[])=>string[];
 memberFavorites:(value:unknown,programs:Program[],campaigns:CampaignNotice[],convenios:ProgramConvenio[],day:string)=>{live:MemberItem<CampaignNotice|ProgramConvenio>[];archived:{key:string;name:string;provider:string;kind:Program['kind']}[]};
}=require('./experience-core');
