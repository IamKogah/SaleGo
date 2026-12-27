import type {CraftKind} from './theme-types';
export type Layer={d:string;fill?:string;stroke?:string;w?:number;o:number;dash?:number[];butt?:boolean;dy?:number};
export const craftCore:{
 layers:(kind:CraftKind,w:number,h:number,r:number,seed:number,look:{fill:string;stroke:string;base:boolean;deep:boolean;edge:string;paper:string})=>Layer[];
 rule:(kind:CraftKind,length:number,seed:number,color:string)=>Layer[];
 art:(kind:CraftKind,svg:string,unit?:number,cols?:number,extra?:number)=>string;
}=require('./craft-core');
export const seasonalArt:{
 scene:(id:string,w:number)=>{sky:string;ground:string;figures:string;wide:boolean}|null;
 greeting:(id:string)=>string[];
}=require('./seasonal-art');
