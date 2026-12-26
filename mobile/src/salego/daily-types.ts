import type {Benefit} from './types';
import type {Plan} from './screens-types';
import type {Program,CampaignNotice,ProgramConvenio} from './wallet-types';
export type ShoppingItem={id:string;name:string;category:string;quantity:string;done:boolean};
export type DailyState={items:ShoppingItem[];goal:number|null;readDay:string;readIds:string[]};
export type WatchEvent='new'|'ending'|'today';
export type Notice={id:string;kind:'agenda'|'plans'|'offer'|'municipal'|'telefonia'|'watch';offerId?:string;watchEvent?:WatchEvent;title:string;description:string};
export type FavoriteView='bank'|'plans'|'municipal'|'telefonia';
export const dailyCore:{
 MAX_ITEMS:number;
 clean:(value:unknown)=>DailyState;
 upsert:(items:ShoppingItem[],input:Pick<ShoppingItem,'name'|'category'|'quantity'>,id:string)=>ShoppingItem[]|null;
 toggle:(items:ShoppingItem[],id:string)=>ShoppingItem[];
 reuse:(items:ShoppingItem[])=>ShoppingItem[];
 goalProgress:(goal:number|null,actual:number)=>{target:number|null;saved:number;remaining:number;percent:number;reached:boolean};
 notices:(rows:Benefit[],saved:string[],plans:Plan[],memberSaved:string[],programs:Program[],campaigns:CampaignNotice[],convenios:ProgramConvenio[],today:string)=>Notice[];
 read:(state:DailyState,ids:string[],today:string)=>DailyState;
 unread:(state:DailyState,alerts:Notice[],today:string)=>Notice[];
}=require('./daily-core');
