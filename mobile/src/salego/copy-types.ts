import type {Benefit} from './types';
export const copy:{
 date:(value:string,today?:string)=>string; longDate:(value:string,today?:string)=>string; monthName:(month:string)=>string; monthGrid:(month:string)=>string[][]; groupDigits:(value:string)=>string;
 plural:(n:number,one:string,many:string)=>string; todayCount:(n:number)=>string; mineCount:(n:number)=>string;
 limits:(offer:Benefit)=>string; cardFooter:(card:{type?:string;tier?:string;plan?:string})=>string;
}=require('./copy-core');
