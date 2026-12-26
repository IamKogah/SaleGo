import type {PromotionDraft} from './business-types';
export type RemotePromo={id:string;discount:number;place:string;title:string;terms:string;start:string;end:string};
export type FeedPromo=RemotePromo&{merchant:string};
export type OwnPromo=RemotePromo&{state:'pending'|'published'|'rejected'|'withdrawn';note:string};
export type Company={name:string;rut:string;address:string;contact:string;email:string;phone:string;updated:number};
export type RemoteState={company:Company|null;suspended:boolean;used:number;limit:number;founderSlots:number;plan:{founder:boolean;approved:boolean;active:boolean;until:number}|null;promotions:OwnPromo[]};
type Submission={action:'submit';draft:string;discount:number;terms:string;place:string;starts:string;ends:string};
export type Remote={feed:(today:string)=>Promise<FeedPromo[]>;report:(id:string,reason:string)=>Promise<unknown>;state:()=>Promise<RemoteState>;register:(v:Company)=>Promise<unknown>;submit:(v:Submission)=>Promise<unknown>;withdraw:(id:string)=>Promise<unknown>};
export const remoteCore:{
 ORIGIN:string;REASONS:{id:string;label:string}[];percent:(offer:string)=>number;
 payload:(draft:PromotionDraft,commune:string,today:string)=>{body:Submission;error?:undefined}|{error:string;body?:undefined};
 cleanFeed:(v:unknown,today:string)=>FeedPromo[];cleanState:(v:unknown)=>RemoteState;
 stateLabel:(v:OwnPromo,today:string)=>string;
 createRemote:(v:{fetcher:typeof fetch;token:()=>Promise<string>})=>Remote;
 eraser:(fetcher:typeof fetch)=>(idToken:string)=>Promise<void>;
}=require('./remote-core');
