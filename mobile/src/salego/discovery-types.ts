import type {Benefit} from './types';
import type {WalletCard} from './wallet-types';
export type AgendaScope='all'|'wallet'|'favorites';
export type AgendaOrigin='Inicio'|'Mis beneficios'|'Favoritos';
export type AgendaItem={offer:Benefit;wallet:boolean;favorite:boolean;interest:boolean};
export type AgendaDay={date:string;items:AgendaItem[]};
export type PlanSeed={offerId:string;date:string};
export const discovery:{
 buildWeek:(rows:Benefit[],today:string,banks:string[],cards:WalletCard[],saved:string[],interests:string[])=>AgendaDay[];
 scopeItems:(items:AgendaItem[],scope:AgendaScope)=>AgendaItem[];
 isHealth:(offer:Benefit)=>boolean;
 highlight:(items:AgendaItem[])=>AgendaItem|null;
 showcase:(rows:Benefit[],date:string)=>Benefit[];
 planDate:(week:AgendaDay[],offerId:string,preferred?:string)=>string|null;
}=require('./discovery-core');
