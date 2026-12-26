export const shoppingCore:{
 parse:(text:string)=>{name:string;quantity:string;category:string}|null;
 guess:(name:string)=>string;
}=require('./shopping-core');
