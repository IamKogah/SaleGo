import type { Benefit } from './types';
export type CardType='Crédito'|'Débito'|'Prepago';
export type WalletCard={bank:string;type:CardType|'';network:string;tier:string;plan:string};
export type Program={id:string;kind:'municipal'|'telefonia';name:string;program:string;url:string;note:string;status:'portal'|'unconfirmed';checked:string};
export const programs:Program[]=require('./programs.json');
export const wallet:{
 TYPES:CardType[];NETWORKS:string[];TIERS:string[];PLANS:string[];
 key:(c:WalletCard)=>string;cleanCards:(rows:unknown,banks:string[])=>WalletCard[];
 match:(offer:Benefit,c:WalletCard)=>'match'|'unknown'|'mismatch';
 matchesWallet:(offer:Benefit,banks:string[],cards:WalletCard[])=>boolean;
 deck:(cards:WalletCard[],banks:string[],star:string)=>WalletCard[];
 walletDeals:(rows:Benefit[],c:WalletCard,day:string)=>Benefit[];
}=require('./wallet-core');
