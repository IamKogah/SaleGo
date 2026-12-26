'use strict';
// Account identity only. No cloud sync, entitlement or document access.
// Always verify the API key belongs to the isolated beta before sending credentials.
const PROJECT='salego-beta';
// Identity Toolkit v1 emits the numeric project ID for this real project.
// Both identifiers were verified in the SaleGo Beta Firebase console.
const PROJECT_NUMBER='132333756407';
const BASE='https://identitytoolkit.googleapis.com/v1/';
const validKey=key=>typeof key==='string'&&/^AIza[0-9A-Za-z_-]{30,60}$/.test(key);
const configured=(enabled,key)=>enabled==='true'&&validKey(key);
const validEmail=email=>typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
function errorText(code){
 if(['OPERATION_NOT_ALLOWED','CONFIGURATION_NOT_FOUND','API_KEY_INVALID','WRONG_PROJECT','NOT_CONFIGURED'].includes(code))return 'El acceso por correo no está habilitado en el proyecto beta.';
 if(code==='TOO_MANY_ATTEMPTS_TRY_LATER')return 'Demasiados intentos. Espera unos minutos.';
 if(code==='WEAK_PASSWORD'||code==='PASSWORD_DOES_NOT_MEET_REQUIREMENTS')return 'La contraseña no cumple los requisitos del proveedor.';
 if(code==='NETWORK')return 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.';
 if(code==='VERIFY_SEND_FAILED')return 'Se creó la cuenta, pero no se confirmó el envío del correo. Inicia sesión y usa Reenviar verificación.';
 return 'No se pudo completar la solicitud. Revisa tus datos o intenta recuperar el acceso.';
}
function fail(code){const e=new Error(errorText(code));e.code=code;throw e;}
function createAuth({key,enabled,fetcher,now=Date.now}){
 async function request(path,body){
  if(!configured(enabled,key))fail('NOT_CONFIGURED');
  let response;
  try{
   response=await fetcher(BASE+path+'?key='+encodeURIComponent(key),body===undefined?{method:'GET',headers:{Accept:'application/json'}}:{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(body)});
  }catch{fail('NETWORK')}
  let data;
  try{data=await response.json()}catch{fail('INVALID_RESPONSE')}
  if(!response.ok)fail(typeof data?.error?.message==='string'?data.error.message.split(' : ')[0]:'REQUEST_FAILED');
  if(!data||typeof data!=='object')fail('INVALID_RESPONSE');
  return data;
 }
 async function checkProject(){
  const info=await request('projects');
  if(info.projectId!==PROJECT&&info.projectId!==PROJECT_NUMBER)fail('WRONG_PROJECT');
 }
 async function authenticate(action,email,password){
  if(!validEmail(email)||typeof password!=='string'||!password.length||password.length>128||(action==='signUp'&&password.length<8))fail('INVALID_INPUT');
  await checkProject();
  const response=await request('accounts:'+action,{email,password,returnSecureToken:true});
  if(typeof response.idToken!=='string'||!response.idToken||typeof response.localId!=='string'||!response.localId)fail('INVALID_RESPONSE');
  return response;
 }
 async function verifyEmail(token){await request('accounts:sendOobCode',{requestType:'VERIFY_EMAIL',idToken:token});}
 return {
  checkProject,
  async register(email,password){
   const response=await authenticate('signUp',email,password);
   try{await verifyEmail(response.idToken)}catch{fail('VERIFY_SEND_FAILED')}
   return 'verification-sent';
  },
  async login(email,password,resend=false){
   const started=now();
   const response=await authenticate('signInWithPassword',email,password);
   const lookup=await request('accounts:lookup',{idToken:response.idToken});
   const user=Array.isArray(lookup.users)?lookup.users.find(u=>u.localId===response.localId):null;
   if(!user||!validEmail(user.email)||user.email.toLowerCase()!==email.toLowerCase()||user.disabled===true)fail('INVALID_RESPONSE');
   if(user.emailVerified!==true){
    if(resend){await verifyEmail(response.idToken);return {status:'verification-sent'};}
    return {status:'verification-required'};
   }
   const ttl=Math.min(Number(response.expiresIn),3600);
   if(!Number.isFinite(ttl)||ttl<=0||started+ttl*1000<=now())fail('INVALID_RESPONSE');
   // Keep only the provider-confirmed display identity, never the ID/refresh token.
   return {status:'verified',profile:{uid:response.localId,email:user.email,expiresAt:started+ttl*1000}};
  },
  async reset(email){
   if(!validEmail(email))fail('INVALID_INPUT');
   await checkProject();
   try{await request('accounts:sendOobCode',{requestType:'PASSWORD_RESET',email});}
   catch(e){if(e.code!=='EMAIL_NOT_FOUND')throw e;}
   return 'reset-requested';
  }
 };
}
module.exports={PROJECT,configured,validEmail,createAuth,errorText};
