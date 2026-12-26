import type {Benefit} from './types';
import type {AgendaDay} from './discovery-types';
import type {ShoppingItem} from './daily-types';
import type {Entry} from './screens-types';
export type Reason='wallet'|'list'|'favorite'|'interest';
export type Recommendation={offer:Benefit;date:string;reasons:Reason[];score:number};
export type Comparison={offer:Benefit;fresh:boolean;status:string;cap:string;minimum:string;directPercent:number|null};
export type WeekOffset=0|-1|-2;
export type Weekly={start:string;end:string;through:string;saved:number;paid:number;count:number;missing:number;groups:{category:string;saved:number;count:number}[];days:{date:string;saved:number|null}[];previous:{start:string;through:string;saved:number;count:number};delta:number|null};
export const personalCore:{
 MAX_COMPARE:number;
 recommendations:(week:AgendaDay[],today:string,shopping:ShoppingItem[])=>Recommendation[];
 cleanCompare:(value:unknown,rows:Benefit[])=>string[];
 toggleCompare:(value:unknown,id:string,rows:Benefit[],today:string)=>{ids:string[];status:'added'|'removed'|'unavailable'|'full'};
 comparison:(rows:Benefit[],ids:string[],today:string)=>Comparison[];
 weekBounds:(today:string,offset?:WeekOffset)=>{start:string;end:string;through:string}|null;
 weekly:(entries:Entry[],today:string,offset?:WeekOffset)=>Weekly|null;
}=require('./personal-core');
