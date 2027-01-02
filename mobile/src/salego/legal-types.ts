export type LegalDoc='privacy'|'terms'|'merchants';
export const legal:{VERSION:string;FECHA:string;CONTACT:string;ready:boolean;DOCS:Record<LegalDoc,{label:string;title:string;sections:string[][]}>;OPEN:string[][];openWith:(owner:{nombre:string;domicilio:string})=>string[][]}=require('./legal-core');
