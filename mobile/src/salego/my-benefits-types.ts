import type {Benefit} from './types';
import type {WalletCard,Program,CampaignNotice,ProgramConvenio} from './wallet-types';
export type MyKind='all'|'bank'|'municipal'|'telefonia';
export type MemberItem<T>={program:Program;item:T};
export type MyBenefitsView={
 bankRows:Benefit[];dated:MemberItem<CampaignNotice>[];undated:MemberItem<ProgramConvenio>[];datedServices:MemberItem<CampaignNotice>[];services:MemberItem<ProgramConvenio>[];
 counts:Record<Exclude<MyKind,'all'>,number>;categories:string[];count:number;total:number;bankCount:number;programCount:number;emptyPrograms:Program[];
};
export const myBenefits:(rows:Benefit[],programs:Program[],campaigns:CampaignNotice[],convenios:ProgramConvenio[],banks:string[],cards:WalletCard[],selected:string[],day:string,filters?:{kind?:MyKind;category?:string;query?:string})=>MyBenefitsView=require('./my-benefits-core').myBenefits;
