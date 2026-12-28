export type IdentityProvider='password'|'google.com';
export type AuthProfile={uid:string;email:string;expiresAt:number;provider?:IdentityProvider;remembered?:boolean};
type LoginResult={status:'verified';profile:AuthProfile}|{status:'verification-required'|'verification-sent'};
export type SessionCredential={status:'verified';profile:AuthProfile;refreshToken:string;provider:IdentityProvider}|{status:'verification-required'|'verification-sent'};
export type SessionRecord={version:1;project:'salego-beta';uid:string;provider:IdentityProvider;refreshToken:string};
type AuthClient={checkProject:()=>Promise<void>;register:(email:string,password:string)=>Promise<'verification-sent'>;login:(email:string,password:string,resend?:boolean)=>Promise<LoginResult>;loginSession:(email:string,password:string,resend?:boolean)=>Promise<SessionCredential>;googleSession:(token:string)=>Promise<SessionCredential>;refreshSession:(record:SessionRecord)=>Promise<SessionCredential>;reset:(email:string)=>Promise<'reset-requested'>;deleteAccount:(uid:string,email:string,password:string)=>Promise<'deleted'>;deleteGoogleAccount:(uid:string,token:string)=>Promise<'deleted'>;sessionToken:(record:SessionRecord)=>Promise<{token:string;refreshToken:string;expiresAt:number}>};
export const authCore:{
 configured:(enabled:string|undefined,key:string|undefined)=>boolean;
 configurationStatus:(enabled:string|undefined,key:string|undefined)=>'READY'|'NOT_CONFIGURED'|'MISSING_API_KEY'|'API_KEY_INVALID';
 safeDiagnostic:(code:string)=>string;
 validEmail:(email:string)=>boolean;
 createAuth:(options:{enabled:string|undefined;key:string|undefined;fetcher:typeof fetch;beforeDelete?:((idToken:string)=>Promise<unknown>)|null})=>AuthClient;
 errorText:(code:string)=>string;
}=require('./auth-core');
