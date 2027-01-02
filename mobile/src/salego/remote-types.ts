import type {PromotionDraft} from './business-types';
export type OfferKind='2x1';
export type RemotePromo={id:string;discount:number;kind?:OfferKind;place:string;title:string;terms:string;start:string;end:string};
export type FeedPromo=RemotePromo&{merchant:string};
export type OwnPromo=RemotePromo&{state:'pending'|'published'|'rejected'|'withdrawn';note:string;redeemed:number};
export type CodeView={status:'none'|'used'}|{status:'active';code:string;expires:number};
export type Company={name:string;rut:string;address:string;contact:string;email:string;phone:string;updated:number};
export type RemoteState={company:Company|null;suspended:boolean;used:number;limit:number;founderSlots:number;plan:{founder:boolean;approved:boolean;active:boolean;until:number}|null;promotions:OwnPromo[]};
export type CompanyStats={company:null}|{company:string;since:string;until:string;totals:{views:number;codes:number;redeemed:number};days:{day:string;views:number;redeemed:number}[];promotions:(OwnPromo&{views:number;codes:number})[]};
type Submission={action:'submit';draft:string;discount:number;kind?:OfferKind;terms:string;place:string;starts:string;ends:string};
export type Remote={feed:(today:string)=>Promise<FeedPromo[]>;report:(id:string,reason:string)=>Promise<unknown>;code:(id:string)=>Promise<CodeView>;issue:(id:string)=>Promise<CodeView>;redeem:(code:string)=>Promise<{discount:number;kind?:OfferKind;title:string}>;state:()=>Promise<RemoteState>;stats:()=>Promise<CompanyStats>;register:(v:Company)=>Promise<unknown>;submit:(v:Submission)=>Promise<unknown>;withdraw:(id:string)=>Promise<unknown>};
export const remoteCore:{
 ORIGIN:string;REASONS:{id:string;label:string}[];prettyCode:(v:string)=>string;cleanCode:(v:string)=>string;codeView:(v:unknown,now:number)=>CodeView;timeLeft:(ms:number)=>string;percent:(offer:string)=>number;offerLabel:(v:{discount:number;kind?:OfferKind})=>string;
 payload:(draft:PromotionDraft,commune:string,today:string)=>{body:Submission;error?:undefined}|{error:string;body?:undefined};
 cleanFeed:(v:unknown,today:string)=>FeedPromo[];cleanState:(v:unknown)=>RemoteState;
 stateLabel:(v:OwnPromo,today:string)=>string;
 createRemote:(v:{fetcher:typeof fetch;token:()=>Promise<string>})=>Remote;
 eraser:(fetcher:typeof fetch)=>(idToken:string)=>Promise<void>;
}=require('./remote-core');
