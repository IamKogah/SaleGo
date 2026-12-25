import type { Benefit } from './types';
export type CardType='Crédito'|'Débito'|'Prepago';
export type WalletCard={bank:string;type:CardType|'';network:string;tier:string;plan:string};
export type ProgramLink={label:string;url:string;note:string};
export type Program={id:string;kind:'municipal'|'telefonia';name:string;program:string;url:string;note:string;status:'portal'|'unconfirmed';checked:string;links?:ProgramLink[]};
export type CampaignNotice={id:string;programId?:string;category:string;name:string;provider:string;discount:string;start:string;end:string;checked:string;windowLabel:string;requirement:string;terms:string;url:string;scope:'conditional';status:'announcement'|'verified'};
export const programs:Program[]=require('./programs.json');
export const programCampaigns:CampaignNotice[]=require('./program-campaigns.json');
export const wallet:{
 TYPES:CardType[];NETWORKS:string[];TIERS:string[];PLANS:string[];
 key:(c:WalletCard)=>string;cleanCards:(rows:unknown,banks:string[])=>WalletCard[];
 match:(offer:Benefit,c:WalletCard)=>'match'|'unknown'|'mismatch';
 matchesWallet:(offer:Benefit,banks:string[],cards:WalletCard[])=>boolean;
 deck:(cards:WalletCard[],banks:string[],star:string)=>WalletCard[];
 walletDeals:(rows:Benefit[],c:WalletCard,day:string)=>Benefit[];
 programDeck:(rows:Program[],selected:string[],kind:Program['kind'])=>{saved:Program[];available:Program[]};
 campaignNotices:(items:CampaignNotice[],day:string,programId?:string)=>CampaignNotice[];
}=require('./wallet-core');
