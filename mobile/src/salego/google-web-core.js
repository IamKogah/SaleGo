'use strict';
// Google en la web por redirección de página completa: sin código de terceros dentro de SaleGo.
// Google devuelve la identidad en el fragmento de la dirección, que nunca llega a un servidor.
const LIFE=10*60*1000;
const validClient=id=>typeof id==='string'&&/^[A-Za-z0-9-]{6,120}\.apps\.googleusercontent\.com$/.test(id);
const validRandom=v=>typeof v==='string'&&/^[a-f0-9]{32,64}$/.test(v);
function authUrl({clientId,redirect,state,nonce,email}){
 if(!validClient(clientId)||!/^https:\/\/[a-z0-9.-]+\/$/.test(redirect)||!validRandom(state)||!validRandom(nonce))throw Error('INVALID_INPUT');
 const q=new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:'id_token',scope:'openid email',state,nonce,prompt:'select_account',hl:'es'});
 if(email)q.set('login_hint',email);
 return 'https://accounts.google.com/o/oauth2/v2/auth?'+q;
}
function claims(token){
 try{
  const part=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  return JSON.parse(atob(part+'='.repeat((4-part.length%4)%4)));
 }catch{return null}
}
const isReturn=hash=>/^#(?:.*&)?(?:id_token|error)=/.test(hash)&&/[#&]state=/.test(hash);
// Firebase vuelve a comprobar la firma; aquí solo se confirma que la respuesta es de este intento.
function readReturn({hash,pending,clientId,now}){
 if(!isReturn(hash))return null;
 const q=new URLSearchParams(hash.slice(1));let p;
 try{p=JSON.parse(pending)}catch{p=null}
 if(!p||!validRandom(p.state)||p.state!==q.get('state')||!(now-p.at>=0&&now-p.at<LIFE))return {error:'INVALID_IDP_RESPONSE'};
 if(q.get('error'))return q.get('error')==='access_denied'?{cancelled:true}:{error:'INVALID_IDP_RESPONSE'};
 const token=q.get('id_token')||'',c=claims(token);
 if(!c||c.nonce!==p.nonce||c.aud!==clientId||!['https://accounts.google.com','accounts.google.com'].includes(c.iss)||!(c.exp*1000>now))return {error:'INVALID_IDP_RESPONSE'};
 if(p.intent==='delete')return typeof p.uid==='string'&&p.uid?{intent:'delete',uid:p.uid,token,...(p.portal===true?{portal:true}:{})}:{error:'INVALID_IDP_RESPONSE'};
 return {intent:'login',remember:p.remember===true,token,...(p.portal===true?{portal:true}:{})};
}
module.exports={LIFE,validClient,authUrl,isReturn,readReturn};
