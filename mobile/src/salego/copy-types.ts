import type {Benefit} from './types';
export const copy:{
 plural:(n:number,one:string,many:string)=>string; todayCount:(n:number)=>string; mineCount:(n:number)=>string;
 limits:(offer:Benefit)=>string; cardFooter:(card:{type?:string;tier?:string;plan?:string})=>string;
}=require('./copy-core');
