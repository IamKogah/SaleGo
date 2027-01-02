import {openAccounts} from './build-mode';
import type {GoogleAdapter,GoogleReturn} from './auth-session-types';
const core:{validClient:(id?:string)=>boolean;isReturn:(hash:string)=>boolean;
 authUrl:(v:{clientId:string;redirect:string;state:string;nonce:string;email?:string})=>string;
 readReturn:(v:{hash:string;pending:string|null;clientId:string;now:number})=>GoogleReturn|null}=require('./google-web-core');
const clientId=process.env.EXPO_PUBLIC_SALEGO_GOOGLE_WEB_CLIENT_ID||'';
const SLOT='salego.google.pending',available=openAccounts&&core.validClient(clientId);
const random=()=>[...crypto.getRandomValues(new Uint8Array(24))].map(n=>n.toString(16).padStart(2,'0')).join('');
// Se lee una sola vez al cargar y la identidad se borra de la dirección de inmediato.
let back:GoogleReturn|null=null;
if(available&&typeof location!=='undefined'&&core.isReturn(location.hash)){
 let pending:string|null=null;
 try{pending=sessionStorage.getItem(SLOT);sessionStorage.removeItem(SLOT)}catch{}
 back=core.readReturn({hash:location.hash,pending,clientId,now:Date.now()});
 history.replaceState(history.state,'',location.pathname+location.search);
}
export const googleNative:GoogleAdapter={
 available,
 chooseToken:async()=>null,
 signOut:async()=>{},
 redirect(options){
  const state=random(),nonce=random();
  try{sessionStorage.setItem(SLOT,JSON.stringify({state,nonce,at:Date.now(),intent:options.intent,uid:options.uid,remember:options.remember===true,portal:/[?&]empresas\b/.test(location.search)}))}
  catch{return false}
  location.assign(core.authUrl({clientId,redirect:location.origin+'/',state,nonce,email:options.email}));
  return true;
 },
 takeReturn(){const v=back;back=null;return v}
};
