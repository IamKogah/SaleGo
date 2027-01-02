import type {Benefit} from './types';
export type Entry={id:string;name:string;amount:number;date:string;paid?:number;category?:string;estimate?:number;offerId?:string;batchId?:string};
export type Budget={month:string;category:string;limit:number};
export type Plan={id:string;name:string;date:string;offerIds:string[]};
export type Income={id:string;name:string;date:string;amount:number;batchId?:string};
export type Extra={plans:Plan[];budgets:Budget[];incomes:Income[];name:string;feedback:string;interests:string[]};
export type Summary={paid:number;saved:number;estimate:number;paired:number;count:number;missing:number;income:number;balance:number;groups:{category:string;paid:number;saved:number;limit:number|null}[]};
export const screenCore:{
 CATEGORIES:string[];money:(v:number)=>boolean;parseMoney:(v:string)=>number|null;validDate:(v:string)=>boolean;monthShift:(v:string,n:number)=>string;bucket:(v:string)=>string;
 summarize:(entries:Entry[],budgets:Budget[],incomes:Income[],month:string)=>Summary;
 planChoices:(rows:Benefit[],ids:string[],day:string,now:string)=>Benefit[];
 favoriteOrder:(rows:Benefit[],period:string,now:string)=>Benefit[];
 cleanExtra:(value:unknown,now:string)=>Extra;
 cleanEntries:(value:unknown)=>Entry[];
 purchaseEntry:(input:{name:string;date:string;paid:string;saved:string;category:string;estimate?:number;offerId?:string},id:string,today:string)=>Entry|null;
 revisePurchase:(entry:Entry,input:{name:string;date:string;paid:string;saved:string;category:string},today:string)=>Entry|null;
 smartDiscount69:(input:Record<string,string|boolean>)=>{reason:string}|{base:number;prior:number;saving:number;totalSaving:number;final:number};
}=require('./screens-core');
