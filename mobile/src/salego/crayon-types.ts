export type CrayonFrame={w:number;h:number;fill:string;hatch:string;line:string;again:string};
export const crayonCore:{
 hash:(v:string)=>number;
 points:(d:string)=>{pts:[number,number][];closed:boolean}[]|null;
 rough:(d:string,amount:number,seed:number|string)=>string;
 redraw:(svg:string,amount:number,extra?:number)=>string;
 frame:(w:number,h:number,radius:number,seed:number|string)=>CrayonFrame;
 rule:(length:number,seed:number|string)=>string;
}=require('./crayon-core');
