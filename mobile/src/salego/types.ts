export type Benefit = {
  id: string; name: string; bank: string; category: string; discount: string; card: string;
  terms: string; url: string; start: string; end: string; checked: string; days?: number[];
  coupon59?: string; coupon_code?: string; promo_code?: string; minimum_clp?: number; channels?: string[]; variant59?: string; hours?: {start:string;end:string}[];
};
export type Location = {name:string;address:string;commune?:string;region?:string;benefitSource?:string;id?:string;lat?:number|null;lon?:number|null;geo?:string|null};
export type BankAsset = {uri?:string;svg?:string};
export type Catalog = {base:Benefit[];itau:Benefit[];tenpo:Benefit[];locales:Location[];build:string;hash:string};
export type Filters = {q:string;bank:string;categories:string[];mine:boolean;banks:string[];onlyToday:boolean;ranking:boolean;card:string};
export const dataset:Catalog = require('./catalog-data').dataset;
export const brand:{dark:string;light:string;banks:Record<string,BankAsset>} = require('./generated/brand.json');
export const core: {
 norm:(value:unknown)=>string; day:()=>string; merged:(data:Catalog,t?:string)=>Benefit[]; eligible:(o:Benefit,t?:string)=>boolean;
 daysText:(o:Benefit,t?:string)=>string; availability:(o:Benefit,t?:string)=>{label:string;today:boolean}; select:(rows:Benefit[],filters:Filters,t?:string)=>Benefit[];
 coupon:(o:Benefit)=>{prefix:string;amount:string;label:string}; money:(n:number)=>string;
 percent:(o:Benefit)=>number|null; locations:(o:Benefit,l:Location[])=>Location[];
 safeURL:(url:string)=>boolean; capLabel:(o:Benefit)=>string; capText:(o:Benefit)=>string; eventLabels:(o:Benefit)=>string[];
} = require('./core');
