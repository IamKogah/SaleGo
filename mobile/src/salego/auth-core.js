'use strict';
// Account identity only. No cloud sync, entitlement or document access.
// Always verify the API key belongs to the isolated beta before sending credentials.
const PROJECT='salego-beta';
// Identity Toolkit v1 emits the numeric project ID for this real project.
// Both identifiers were verified in the SaleGo Beta Firebase console.
const PROJECT_NUMBER='132333756407';
const BASE='https://identitytoolkit.googleapis.com/v1/';
const REFRESH='https://securetoken.googleapis.com/v1/token';
const GOOGLE='google.com';
const isBetaProject=value=>value===PROJECT||value===PROJECT_NUMBER;
const validToken=value=>typeof value==='string'&&value.length>0&&value.length<=16000&&!/\s/.test(value);
const validKey=key=>typeof key==='string'&&/^AIza[0-9A-Za-z_-]{30,60}$/.test(key);
const configurationStatus=(enabled,key)=>{
 if(enabled!=='true')return 'NOT_CONFIGURED';
 if(typeof key!=='string'||!key.trim())return 'MISSING_API_KEY';
 return validKey(key)?'READY':'API_KEY_INVALID';
};
const configured=(enabled,key)=>configurationStatus(enabled,key)==='READY';
const techCodes=['NOT_CONFIGURED','MISSING_API_KEY','API_KEY_INVALID','API_KEY_RESTRICTED','WRONG_PROJECT','OPERATION_NOT_ALLOWED','CONFIGURATION_NOT_FOUND','NETWORK','TIMEOUT','INVALID_RESPONSE','REQUEST_FAILED','TOO_MANY_ATTEMPTS_TRY_LATER'];
const safeDiagnostic=code=>techCodes.includes(code)?code:'REQUEST_FAILED';
function providerCode(error){
 const message=typeof error?.message==='string'?error.message.split(' : ')[0]:'';
 const reasons=Array.isArray(error?.details)?error.details.map(v=>v?.reason):[];
 if(message==='API_KEY_INVALID'||reasons.includes('API_KEY_INVALID'))return 'API_KEY_INVALID';
 if([message,...reasons].some(v=>typeof v==='string'&&/^API_KEY_.*(?:BLOCKED|RESTRICTED)$/.test(v)))return 'API_KEY_RESTRICTED';
 if(error?.status==='PERMISSION_DENIED')return 'API_KEY_RESTRICTED';
 const allowed=['OPERATION_NOT_ALLOWED','CONFIGURATION_NOT_FOUND','TOO_MANY_ATTEMPTS_TRY_LATER','WEAK_PASSWORD','PASSWORD_DOES_NOT_MEET_REQUIREMENTS','INVALID_LOGIN_CREDENTIALS','EMAIL_NOT_FOUND','INVALID_PASSWORD','USER_DISABLED','EMAIL_EXISTS','INVALID_EMAIL','INVALID_ID_TOKEN','TOKEN_EXPIRED','INVALID_REFRESH_TOKEN','USER_NOT_FOUND','PROJECT_NUMBER_MISMATCH','INVALID_IDP_RESPONSE','FEDERATED_USER_ID_ALREADY_LINKED','NEED_CONFIRMATION','CREDENTIAL_TOO_OLD_LOGIN_AGAIN','INVALID_GRANT'];
 return allowed.includes(message)?message:'REQUEST_FAILED';
}
const validEmail=email=>typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
function errorText(code){
 if(code==='NOT_CONFIGURED'||code==='MISSING_API_KEY')return 'Falta configurar el acceso por correo en este dispositivo. Ejecuta el asistente de configuración en el PC.';
 if(code==='API_KEY_INVALID'||code==='API_KEY_RESTRICTED')return 'La clave pública del proyecto beta no es válida o su uso está restringido. Comprueba la configuración en el PC.';
 if(code==='WRONG_PROJECT')return 'Configuración de otro proyecto. Por seguridad no se enviaron credenciales.';
 if(['OPERATION_NOT_ALLOWED','CONFIGURATION_NOT_FOUND'].includes(code))return 'El método de acceso no está habilitado en el proyecto beta.';
 if(['NEED_CONFIRMATION','FEDERATED_USER_ID_ALREADY_LINKED'].includes(code))return 'Este correo requiere acceso con el método anterior. No se vinculó ninguna cuenta automáticamente.';
 if(code==='INVALID_IDP_RESPONSE')return 'Google no pudo confirmar la identidad. Revisa la configuración del proveedor.';
 if(['INVALID_REFRESH_TOKEN','TOKEN_EXPIRED','USER_NOT_FOUND','PROJECT_NUMBER_MISMATCH','INVALID_GRANT','CREDENTIAL_TOO_OLD_LOGIN_AGAIN'].includes(code))return 'Tu sesión ya no es válida. Vuelve a iniciar sesión.';
 if(code==='ACCOUNT_MISMATCH')return 'Ese acceso corresponde a otra cuenta. No se eliminó nada.';
 if(code==='DELETE_UNCONFIRMED')return 'No pudimos confirmar si la cuenta se eliminó. Revisa tu conexión e intenta iniciar sesión para comprobarlo.';
 if(code==='REMOTE_DELETE')return 'No pudimos eliminar los datos de tu empresa en SaleGo, así que tu cuenta sigue activa. Intenta de nuevo.';
 if(code==='SESSION_STORAGE')return 'No se pudo acceder al almacenamiento seguro. Revisa la configuración y vuelve a intentarlo.';
 if(code==='TIMEOUT')return 'La conexión tardó demasiado. Revisa tu internet y vuelve a intentarlo.';
 if(['INVALID_LOGIN_CREDENTIALS','EMAIL_NOT_FOUND','INVALID_PASSWORD','USER_DISABLED'].includes(code))return 'No se pudo iniciar sesión. Comprueba tu correo y contraseña o recupera tu acceso.';
 if(code==='EMAIL_EXISTS')return 'No se pudo crear la cuenta. Intenta iniciar sesión o recuperar el acceso.';
 if(code==='INVALID_EMAIL')return 'Revisa el formato del correo.';
 if(code==='INVALID_RESPONSE')return 'No pudimos confirmar la identidad con el proveedor. Intenta de nuevo.';
 if(code==='TOO_MANY_ATTEMPTS_TRY_LATER')return 'Demasiados intentos. Espera unos minutos.';
 if(code==='WEAK_PASSWORD'||code==='PASSWORD_DOES_NOT_MEET_REQUIREMENTS')return 'La contraseña no cumple los requisitos del proveedor.';
 if(code==='NETWORK')return 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.';
 if(code==='VERIFY_SEND_FAILED')return 'Se creó la cuenta, pero no se confirmó el envío del correo. Inicia sesión y usa Reenviar verificación.';
 return 'No se pudo completar la solicitud. Revisa tus datos o intenta recuperar el acceso.';
}
function fail(code){const e=new Error(errorText(code));e.code=code;throw e;}
function createAuth({key,enabled,fetcher,now=Date.now,timeoutMs=15000,beforeDelete=null}){
 async function request(path,body,form=false){
  const status=configurationStatus(enabled,key);
  if(status!=='READY')fail(status);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   let response;
   try{response=await fetcher((form?REFRESH:BASE+path)+'?key='+encodeURIComponent(key),body===undefined?{method:'GET',headers:{Accept:'application/json'},signal:controller.signal}:{method:'POST',headers:{Accept:'application/json','Content-Type':form?'application/x-www-form-urlencoded':'application/json','X-Firebase-Locale':'es'},body:form?body:JSON.stringify(body),signal:controller.signal});}
   catch{fail(controller.signal.aborted?'TIMEOUT':'NETWORK')}
   let data;
   try{data=await response.json()}catch{fail(controller.signal.aborted?'TIMEOUT':'INVALID_RESPONSE')}
   if(!response.ok)fail(providerCode(data?.error));
   if(!data||typeof data!=='object')fail('INVALID_RESPONSE');
   return data;
  }finally{clearTimeout(timer)}
 }
 async function checkProject(){
  const info=await request('projects');
  if(!isBetaProject(info.projectId))fail('WRONG_PROJECT');
 }
 async function authenticate(action,email,password){
  if(!validEmail(email)||typeof password!=='string'||!password.length||password.length>128||(action==='signUp'&&password.length<8))fail('INVALID_INPUT');
  await checkProject();
  const response=await request('accounts:'+action,{email,password,returnSecureToken:true});
  if(typeof response.idToken!=='string'||!response.idToken||typeof response.localId!=='string'||!response.localId)fail('INVALID_RESPONSE');
  return response;
 }
 async function verifyEmail(token){await request('accounts:sendOobCode',{requestType:'VERIFY_EMAIL',idToken:token});}
 async function lookupIdentity(response,started,expectedEmail,provider){
  if(!validToken(response.idToken)||typeof response.localId!=='string'||!response.localId)fail('INVALID_RESPONSE');
  const lookup=await request('accounts:lookup',{idToken:response.idToken});
  const user=Array.isArray(lookup.users)?lookup.users.find(u=>u.localId===response.localId):null;
  if(!user||!validEmail(user.email)||expectedEmail&&user.email.toLowerCase()!==expectedEmail.toLowerCase()||user.disabled===true)fail('INVALID_RESPONSE');
  if(provider===GOOGLE&&(!Array.isArray(user.providerUserInfo)||!user.providerUserInfo.some(p=>p.providerId===GOOGLE)))fail('INVALID_IDP_RESPONSE');
  if(user.emailVerified!==true)return {status:'verification-required'};
  const ttl=Math.min(Number(response.expiresIn),3600);
  if(!Number.isFinite(ttl)||ttl<=0||started+ttl*1000<=now())fail('INVALID_RESPONSE');
  return {status:'verified',profile:{uid:response.localId,email:user.email,expiresAt:started+ttl*1000}};
 }
 function withRefresh(result,response,provider){
  if(result.status!=='verified')return result;
  if(!validToken(response.refreshToken))fail('INVALID_RESPONSE');
  return {...result,refreshToken:response.refreshToken,provider};
 }
 async function passwordLogin(email,password,resend=false){
  const started=now(),response=await authenticate('signInWithPassword',email,password);
  const result=await lookupIdentity(response,started,email,'password');
  if(result.status==='verification-required'&&resend){await verifyEmail(response.idToken);return {result:{status:'verification-sent'},response};}
  return {result,response};
 }
 // Primero los datos de empresa del servidor: después ya no habría identidad para pedirlo.
 async function erase(idToken){
  if(beforeDelete){try{await beforeDelete(idToken)}catch{fail('REMOTE_DELETE')}}
  try{await request('accounts:delete',{idToken})}
  catch(e){fail(['NETWORK','TIMEOUT','INVALID_RESPONSE'].includes(e.code)?'DELETE_UNCONFIRMED':e.code)}
  return 'deleted';
 }
 const googleRequest=token=>({
  postBody:'id_token='+encodeURIComponent(token)+'&providerId=google.com',
  requestUri:'http://localhost',returnIdpCredential:false,returnSecureToken:true
 });
 const googleToken=token=>validToken(token)&&token.split('.').length===3;
 return {
  checkProject,
  async register(email,password){
   const response=await authenticate('signUp',email,password);
   try{await verifyEmail(response.idToken)}catch{fail('VERIFY_SEND_FAILED')}
   return 'verification-sent';
  },
  async login(email,password,resend=false){
   // Legacy display-only flow; existing integrations cannot accidentally get tokens.
   return (await passwordLogin(email,password,resend)).result;
  },
  async loginSession(email,password,resend=false){
   const {result,response}=await passwordLogin(email,password,resend);
   return withRefresh(result,response,'password');
  },
  async googleSession(googleIdToken){
   if(!googleToken(googleIdToken))fail('INVALID_IDP_RESPONSE');
   const started=now();
   await checkProject();
   const response=await request('accounts:signInWithIdp',googleRequest(googleIdToken));
   if(response.needConfirmation===true||response.pendingToken)fail('NEED_CONFIRMATION');
   if(response.providerId!==GOOGLE||!validEmail(response.email))fail('INVALID_IDP_RESPONSE');
   const result=await lookupIdentity(response,started,response.email,GOOGLE);
   if(result.status!=='verified')fail('INVALID_IDP_RESPONSE');
   return withRefresh(result,response,GOOGLE);
  },
  async refreshSession(record){
   if(!record||typeof record.uid!=='string'||!record.uid||!validToken(record.refreshToken)||!['password',GOOGLE].includes(record.provider))fail('INVALID_REFRESH_TOKEN');
   const started=now();
   await checkProject();
   const result=await request('', 'grant_type=refresh_token&refresh_token='+encodeURIComponent(record.refreshToken),true);
   if(!isBetaProject(result.project_id)||result.user_id!==record.uid)fail('WRONG_PROJECT');
   if(result.token_type!=='Bearer')fail('INVALID_RESPONSE');
   const response={idToken:result.id_token,localId:result.user_id,expiresIn:result.expires_in,refreshToken:result.refresh_token};
   const identity=await lookupIdentity(response,started,undefined,record.provider);
   if(identity.status!=='verified')fail('INVALID_RESPONSE');
   return withRefresh(identity,response,record.provider);
  },
  // Token breve para el servidor SaleGo. La capa de sesión lo guarda solo en memoria.
  async sessionToken(record){
   if(!record||typeof record.uid!=='string'||!record.uid||!validToken(record.refreshToken))fail('INVALID_REFRESH_TOKEN');
   const started=now();
   await checkProject();
   const result=await request('','grant_type=refresh_token&refresh_token='+encodeURIComponent(record.refreshToken),true);
   if(!isBetaProject(result.project_id)||result.user_id!==record.uid)fail('WRONG_PROJECT');
   const ttl=Math.min(Number(result.expires_in),3600);
   if(result.token_type!=='Bearer'||!validToken(result.id_token)||!validToken(result.refresh_token)||!Number.isFinite(ttl)||ttl<=0)fail('INVALID_RESPONSE');
   return {token:result.id_token,refreshToken:result.refresh_token,expiresAt:started+ttl*1000};
  },
  // Exige la contraseña de nuevo: Firebase requiere un inicio de sesión reciente
  // y así nadie borra la cuenta con un teléfono desbloqueado.
  async deleteAccount(uid,email,password){
   if(typeof uid!=='string'||!uid)fail('INVALID_INPUT');
   const response=await authenticate('signInWithPassword',email,password);
   if(response.localId!==uid)fail('ACCOUNT_MISMATCH');
   return erase(response.idToken);
  },
  // Con Google se vuelve a elegir la cuenta. autoCreate:false evita crear otra si se elige una distinta.
  async deleteGoogleAccount(uid,googleIdToken){
   if(typeof uid!=='string'||!uid||!googleToken(googleIdToken))fail('INVALID_IDP_RESPONSE');
   await checkProject();
   let response;
   try{response=await request('accounts:signInWithIdp',{...googleRequest(googleIdToken),autoCreate:false})}
   catch(e){fail(['USER_NOT_FOUND','EMAIL_NOT_FOUND'].includes(e.code)?'ACCOUNT_MISMATCH':e.code)}
   if(response.localId!==uid)fail('ACCOUNT_MISMATCH');
   if(response.needConfirmation===true||response.providerId!==GOOGLE||!validToken(response.idToken))fail('INVALID_IDP_RESPONSE');
   return erase(response.idToken);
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
module.exports={PROJECT,configured,configurationStatus,validEmail,createAuth,errorText,safeDiagnostic};
