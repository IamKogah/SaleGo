import type {AuthProfile,SessionCredential,SessionRecord} from './auth-types';
export type GoogleAdapter={available:boolean;chooseToken:()=>Promise<string|null>;signOut:()=>Promise<void>};
export type SecureSessionStorage={
 available:()=>Promise<boolean>;read:(slot:string)=>Promise<string|null>;
 write:(slot:string,value:string)=>Promise<void>;remove:(slot:string)=>Promise<void>;
};
export type SessionResult={status:'verified';profile:AuthProfile}|{status:'verification-required'|'verification-sent'|'cancelled'};
type SessionClient={checkProject:()=>Promise<void>;loginSession:(email:string,password:string,resend?:boolean)=>Promise<SessionCredential>;googleSession:(token:string)=>Promise<SessionCredential>;refreshSession:(record:SessionRecord)=>Promise<SessionCredential>};
export const sessionCore:{
 createSession:(v:{client:SessionClient;storage?:SecureSessionStorage|null})=>{
  available:()=>Promise<boolean>;
  login:(email:string,password:string,resend?:boolean,remember?:boolean)=>Promise<SessionResult>;
  google:(chooseToken:()=>Promise<string|null>,remember?:boolean)=>Promise<SessionResult>;
  restore:()=>Promise<AuthProfile|null>;
  logout:()=>Promise<void>;
 };
}=require('./auth-session-core');
