export type LegalDoc='privacy'|'terms'|'merchants';
export const legal:{VERSION:string;FECHA:string;ready:boolean;DOCS:Record<LegalDoc,{label:string;title:string;sections:string[][]}>}=require('./legal-core');
