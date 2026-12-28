'use strict';
const {PROJECT}=require('./auth-core');
const SLOT='salego.beta.auth.session.v1';
const providerList=['password','google.com'];
const permanent=['INVALID_REFRESH_TOKEN','TOKEN_EXPIRED','USER_NOT_FOUND','USER_DISABLED','PROJECT_NUMBER_MISMATCH','WRONG_PROJECT','INVALID_RESPONSE','INVALID_IDP_RESPONSE','INVALID_GRANT','CREDENTIAL_TOO_OLD_LOGIN_AGAIN'];
const safeToken=value=>typeof value==='string'&&value.length>0&&value.length<=16000&&!/\s/.test(value);
function cleanRecord(raw){
 if(!raw||raw.version!==1||raw.project!==PROJECT||typeof raw.uid!=='string'||!raw.uid||raw.uid.length>128||!providerList.includes(raw.provider)||!safeToken(raw.refreshToken))return null;
 return {version:1,project:PROJECT,uid:raw.uid,provider:raw.provider,refreshToken:raw.refreshToken};
}
function recordOf(result){
 return cleanRecord({version:1,project:PROJECT,uid:result?.profile?.uid,provider:result?.provider,refreshToken:result?.refreshToken});
}
function display(result,remembered){return {...result.profile,provider:result.provider,remembered};}
function error(code){const e=new Error(code);e.code=code;return e;}
function createSession({client,storage=null,now=Date.now}){
 let memory=null,bearer=null,remembered=false,signedOut=false,epoch=0,tail=Promise.resolve();
 const run=fn=>{const next=tail.then(fn,fn);tail=next.catch(()=>{});return next};
 const usable=async()=>!!storage&&await storage.available();
 const clear=async()=>{if(storage){if(!await usable())throw error('SESSION_STORAGE');await storage.remove(SLOT)}};
 async function accept(result,wantsRemember,version){
  if(version!==epoch)return {status:'cancelled'};
  if(result.status!=='verified')return {status:result.status};
  const record=recordOf(result);
  if(!record)throw error('INVALID_RESPONSE');
  let saved=false;
  try{
   if(await usable()){
    if(wantsRemember){await storage.write(SLOT,JSON.stringify(record));saved=true}
    else await storage.remove(SLOT);
   }else if(wantsRemember||storage)throw error('SESSION_STORAGE');
  }catch{throw error('SESSION_STORAGE')}
  if(version!==epoch){return {status:'cancelled'}}
  memory=record;bearer=null;remembered=saved;signedOut=false;
  return {status:'verified',profile:display(result,saved)};
 }
 function login(email,password,resend=false,wantsRemember=false){
  const version=epoch;
  return run(async()=>{if(version!==epoch)return {status:'cancelled'};return accept(await client.loginSession(email,password,resend),wantsRemember,version)});
 }
 function google(chooseToken,wantsRemember=false){
  const version=epoch;
  return run(async()=>{
   if(version!==epoch)return {status:'cancelled'};
   // Check the isolated project before opening/accepting Google credentials.
   await client.checkProject();
   const token=await chooseToken();
   if(!token||version!==epoch)return {status:'cancelled'};
   return accept(await client.googleSession(token),wantsRemember,version);
  });
 }
 function restore(){
  const version=epoch;
  return run(async()=>{
   if(version!==epoch||signedOut)return null;
   let record=memory,wasRemembered=remembered;
   if(!record){
    try{
     if(!await usable())return null;
     const raw=await storage.read(SLOT);
     if(!raw)return null;
     try{record=cleanRecord(JSON.parse(raw))}catch{}
     if(!record){await clear();return null}
     wasRemembered=true;
    }catch{throw error('SESSION_STORAGE')}
   }
   let result;
   try{result=await client.refreshSession(record)}
   catch(e){
    if(permanent.includes(e?.code)){
     memory=null;remembered=false;
     try{await clear()}catch{throw error('SESSION_STORAGE')}
     return null;
    }
    throw e; // no stale display identity on network failure; retry manually.
   }
   if(version!==epoch)return null;
   if(result.status!=='verified'||result.profile.uid!==record.uid||result.provider!==record.provider){memory=null;remembered=false;try{await clear()}catch{throw error('SESSION_STORAGE')}return null}
   const accepted=await accept(result,wasRemembered,version);
   return accepted.status==='verified'?accepted.profile:null;
  });
 }
 function logout(){
  ++epoch;memory=null;bearer=null;remembered=false;signedOut=true;
  return run(async()=>{try{await clear()}catch{throw error('SESSION_STORAGE')}});
 }
 // Token para el servidor SaleGo: vive solo en memoria y se renueva dos minutos antes de vencer.
 function token(){
  const version=epoch;
  return run(async()=>{
   if(version!==epoch||!memory)throw error('INVALID_REFRESH_TOKEN');
   if(bearer&&bearer.expiresAt-120000>now())return bearer.token;
   const next=await client.sessionToken(memory);
   if(version!==epoch||!memory)throw error('INVALID_REFRESH_TOKEN');
   if(next.refreshToken!==memory.refreshToken){
    const record=cleanRecord({...memory,refreshToken:next.refreshToken});
    if(!record)throw error('INVALID_RESPONSE');
    memory=record;
    if(remembered)try{await storage.write(SLOT,JSON.stringify(record))}catch{throw error('SESSION_STORAGE')}
   }
   bearer={token:next.token,expiresAt:next.expiresAt};
   return bearer.token;
  });
 }
 // La identidad se elimina primero; solo después se cierra la sesión local.
 function deleteAccount(email,password){
  const version=epoch;
  return run(async()=>{
   if(version!==epoch||!memory)throw error('INVALID_REFRESH_TOKEN');
   if(memory.provider!=='password')throw error('OPERATION_NOT_ALLOWED');
   await client.deleteAccount(memory.uid,email,password);
   ++epoch;memory=null;bearer=null;remembered=false;signedOut=true;
   try{await clear();return {status:'deleted',cleared:true}}
   catch{return {status:'deleted',cleared:!storage}}
  });
 }
 // Tras volver de Google la página se recargó, por eso el identificador llega con el intento.
 function deleteGoogle(uid,token){
  return run(async()=>{
   await client.deleteGoogleAccount(uid,token);
   ++epoch;memory=null;bearer=null;remembered=false;signedOut=true;
   try{await clear();return {status:'deleted',cleared:true}}
   catch{return {status:'deleted',cleared:!storage}}
  });
 }
 return {available:async()=>{try{return await usable()}catch{return false}},login,google,restore,logout,token,deleteAccount,deleteGoogle};
}
module.exports={SLOT,cleanRecord,createSession};
