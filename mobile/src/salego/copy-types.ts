import type {Benefit} from './types';
export const copy:{
 date:(value:string,today?:string)=>string; longDate:(value:string,today?:string)=>string; monthName:(month:string)=>string; monthGrid:(month:string)=>string[][]; groupDigits:(value:string)=>string;
 purchaseProblems:(input:{name:string;date:string;paid:string;saved:string},today:string)=>Record<string,string>; incomeProblems:(input:{name:string;date:string;amount:string},today:string)=>Record<string,string>;
 plural:(n:number,one:string,many:string)=>string; todayCount:(n:number)=>string; catalogNotice:(total:number)=>{title:string;text:string}|null; MOODS:{id:string;label:string}[]; PROBLEMS:{id:string;label:string}[]; problem:(offer:Benefit,reason:string,today:string)=>string; problemMail:(address:string,offer:Benefit,reason:string,today:string)=>string; opinion:(mood:string,note:string)=>string; opinionMail:(address:string,mood:string,note:string)=>string; mineCount:(n:number)=>string;
 limits:(offer:Benefit)=>string; cardFooter:(card:{type?:string;tier?:string;plan?:string})=>string;
}=require('./copy-core');
