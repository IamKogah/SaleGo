export type AuthProfile={uid:string;email:string;expiresAt:number};
type LoginResult={status:'verified';profile:AuthProfile}|{status:'verification-required'|'verification-sent'};
type AuthClient={checkProject:()=>Promise<void>;register:(email:string,password:string)=>Promise<'verification-sent'>;login:(email:string,password:string,resend?:boolean)=>Promise<LoginResult>;reset:(email:string)=>Promise<'reset-requested'>};
export const authCore:{
 configured:(enabled:string|undefined,key:string|undefined)=>boolean;
 validEmail:(email:string)=>boolean;
 createAuth:(options:{enabled:string|undefined;key:string|undefined;fetcher:typeof fetch})=>AuthClient;
 errorText:(code:string)=>string;
}=require('./auth-core');
