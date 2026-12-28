import type {AuthProfile,SessionCredential,SessionRecord} from './auth-types';
export type GoogleReturn={intent:'login';remember:boolean;token:string;portal?:true;error?:undefined;cancelled?:undefined}|{intent:'delete';uid:string;token:string;portal?:true;error?:undefined;cancelled?:undefined}|{error:string;cancelled?:undefined}|{cancelled:true;error?:undefined};
// redirect y takeReturn existen solo en la web: Google se abre en la misma página y vuelve.
export type GoogleAdapter={available:boolean;chooseToken:()=>Promise<string|null>;signOut:()=>Promise<void>;redirect?:(v:{intent:'login'|'delete';remember?:boolean;uid?:string;email?:string})=>boolean;takeReturn?:()=>GoogleReturn|null};
export type SecureSessionStorage={
 available:()=>Promise<boolean>;read:(slot:string)=>Promise<string|null>;
 write:(slot:string,value:string)=>Promise<void>;remove:(slot:string)=>Promise<void>;
};
export type SessionResult={status:'verified';profile:AuthProfile}|{status:'verification-required'|'verification-sent'|'cancelled'};
type SessionClient={checkProject:()=>Promise<void>;loginSession:(email:string,password:string,resend?:boolean)=>Promise<SessionCredential>;googleSession:(token:string)=>Promise<SessionCredential>;refreshSession:(record:SessionRecord)=>Promise<SessionCredential>;deleteAccount:(uid:string,email:string,password:string)=>Promise<'deleted'>;deleteGoogleAccount?:(uid:string,token:string)=>Promise<'deleted'>;sessionToken:(record:SessionRecord)=>Promise<{token:string;refreshToken:string;expiresAt:number}>};
export const sessionCore:{
 createSession:(v:{client:SessionClient;storage?:SecureSessionStorage|null})=>{
  available:()=>Promise<boolean>;
  login:(email:string,password:string,resend?:boolean,remember?:boolean)=>Promise<SessionResult>;
  google:(chooseToken:()=>Promise<string|null>,remember?:boolean)=>Promise<SessionResult>;
  restore:()=>Promise<AuthProfile|null>;
  logout:()=>Promise<void>;
  token:()=>Promise<string>;
  deleteAccount:(email:string,password:string)=>Promise<{status:'deleted';cleared:boolean}>;
  deleteGoogle:(uid:string,token:string)=>Promise<{status:'deleted';cleared:boolean}>;
 };
}=require('./auth-session-core');
