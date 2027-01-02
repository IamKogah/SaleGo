import React,{useEffect,useRef,useState} from 'react';
import {Pressable,View} from './drawn';

import {Text,TextInput} from './text';
import {Alert} from './alert';
import Ionicons from './Glyph';
import {Head,Hint,Palette,Panel,RButton,RText,Segments,NavigationRow,ui} from './ReferenceUI';
import {Check,LegalLink} from './LegalTexts';
import {openBeta,store,unavailable} from './build-mode';
import {AuthProfile,authCore} from './auth-types';
import {authClient as client,authConfigured as configured,configStatus,authSession,googleNative} from './auth-runtime';

const setupCodes=['WRONG_PROJECT','API_KEY_RESTRICTED','API_KEY_INVALID','NOT_CONFIGURED','MISSING_API_KEY','CONFIGURATION_NOT_FOUND','OPERATION_NOT_ALLOWED'];
// En la tienda no se muestran instrucciones ni códigos técnicos.
const explain=(code:string)=>store&&setupCodes.includes(code)?unavailable:authCore.errorText(code);
type Mode='register'|'login'|'reset';
type Age='own'|'guardian'|null;
const device=openBeta?'navegador':'teléfono';
export default function AccountAccess({p,profile,onProfile,compact=false,business=false,restoring,restoreIssue,retryRestore}:{p:Palette;profile:AuthProfile|null;onProfile:(v:AuthProfile|null)=>void;compact?:boolean;business?:boolean;restoring:boolean;restoreIssue:string;retryRestore:()=>void}){
 const [mode,setMode]=useState<Mode|null>(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[resend,setResend]=useState(false),[age,setAge]=useState<Age>(null);
 const [expanded,setExpanded]=useState(false),[connection,setConnection]=useState('');
 const [storageAvailable,setStorageAvailable]=useState(false),[remember,setRemember]=useState(openBeta),[clearFailed,setClearFailed]=useState(false),[deleting,setDeleting]=useState(false);
 const mounted=useRef(true),locked=useRef(false);
 useEffect(()=>{mounted.current=true;void authSession.available().then(v=>{if(mounted.current)setStorageAvailable(v)});return()=>{mounted.current=false}},[]);
 const choose=(next:Mode|null)=>{if(locked.current||clearFailed)return;setMode(next);setPassword('');setMessage('');setResend(false);setAge(null)};
 const checkConnection=async()=>{
  if(locked.current)return;
  if(!configured){setConnection(authCore.errorText(configStatus));return}
  locked.current=true;setBusy(true);setConnection('Comprobando conexión con salego-beta…');
  try{await client.checkProject();if(mounted.current)setConnection('Proyecto beta confirmado. Puedes iniciar sesión o crear una cuenta con correo. Esta prueba no confirma tu identidad.')}
  catch(e){if(mounted.current){const code=authCore.safeDiagnostic((e as {code?:string})?.code||'REQUEST_FAILED');setConnection(authCore.errorText(code)+' ('+code+')')}}
  finally{locked.current=false;if(mounted.current)setBusy(false)}
 };
 const submit=async(sendAgain=false)=>{
  if(locked.current||clearFailed||!mode||!configured)return;
  const address=email.trim();
  if(!authCore.validEmail(address)){setMessage('Escribe un correo válido.');return}
  if(mode!=='reset'&&(!password||mode==='register'&&password.length<8)){setMessage(mode==='register'?'Usa al menos 8 caracteres.':'Escribe tu contraseña.');return}
  if(mode==='register'&&!age){setMessage('Indica tu edad para continuar.');return}
  locked.current=true;setBusy(true);setMessage('');setResend(false);
  try{
   if(mode==='reset'){await client.reset(address);if(mounted.current){setMessage('Si existe una cuenta, recibirás las instrucciones para recuperar tu acceso.');setMode('login')}}
   else if(mode==='register'){await client.register(address,password);if(mounted.current){setMode('login');setMessage('Revisa tu correo para verificar tu cuenta. Después inicia sesión.')}}
   else{
    const result=await authSession.login(address,password,sendAgain,remember);
    if(result.status==='verified')onProfile(result.profile);
    if(mounted.current){
     if(result.status==='verified'){setMode(null);setEmail('');setMessage('');setClearFailed(false);}
     else if(result.status!=='cancelled'){setResend(true);setMessage(result.status==='verification-sent'?'Se solicitó un nuevo correo de verificación.':'Verifica tu correo antes de iniciar sesión. Escribe de nuevo la contraseña si necesitas reenviar la verificación.')}
    }
   }
  }catch(e){if(mounted.current){
   const code=(e as {code?:string})?.code||'REQUEST_FAILED';
   if(code==='VERIFY_SEND_FAILED'){setMode('login');setResend(true)}
   if(!store&&['WRONG_PROJECT','API_KEY_RESTRICTED','API_KEY_INVALID','NOT_CONFIGURED','MISSING_API_KEY','TIMEOUT','NETWORK','CONFIGURATION_NOT_FOUND','OPERATION_NOT_ALLOWED'].includes(code))setConnection(authCore.errorText(code)+' ('+authCore.safeDiagnostic(code)+')');
   setMessage(explain(code));
  }}finally{locked.current=false;if(mounted.current){setPassword('');setBusy(false)}}
 };
 const loginGoogle=async()=>{
  if(locked.current||clearFailed||!configured||!googleNative.available)return;
  if(googleNative.redirect){if(!googleNative.redirect({intent:'login',remember}))setMessage('Tu navegador bloquea el almacenamiento que necesita Google. Entra con tu correo.');return}
  locked.current=true;setBusy(true);setMessage('');
  try{
   const result=await authSession.google(()=>googleNative.chooseToken(),remember);
   if(result.status==='verified'){onProfile(result.profile);if(mounted.current){setMode(null);setMessage('');setClearFailed(false)}}
  }catch(e){if(mounted.current)setMessage(explain((e as {code?:string})?.code||'REQUEST_FAILED'))}
  finally{locked.current=false;if(mounted.current)setBusy(false)}
 };
 const logout=async()=>{
  if(locked.current)return;
  locked.current=true;setBusy(true);
  try{await authSession.logout();onProfile(null);if(mounted.current){setMode(null);setMessage('Sesión cerrada.');setClearFailed(false);setPassword('');setEmail('')}
   // Google SDK cleanup applies only to a configured native build. No underlying identity deletion.
   if(googleNative.available)try{await googleNative.signOut()}catch{}
  }catch{onProfile(null);if(mounted.current){setClearFailed(true);setMessage('No se pudo eliminar la sesión guardada. Vuelve a intentar cerrar sesión antes de cambiar de cuenta.');setMode(null)}}
  finally{locked.current=false;if(mounted.current)setBusy(false)}
 };
 const removeAccount=async()=>{
  if(locked.current||!profile)return;
  locked.current=true;setBusy(true);setMessage('');
  try{
   const result=await authSession.deleteAccount(profile.email,password);
   onProfile(null);
   if(mounted.current){setDeleting(false);setMode(null);setEmail('');setExpanded(true);setClearFailed(!result.cleared);setMessage(result.cleared?'Tu cuenta se eliminó. Lo guardado en este '+device+' sigue aquí.':'Tu cuenta se eliminó, pero no se pudo borrar la sesión guardada en este '+device+'. Vuelve a intentarlo.')}
  }catch(e){if(mounted.current)setMessage(explain((e as {code?:string})?.code||'REQUEST_FAILED'))}
  finally{locked.current=false;if(mounted.current){setPassword('');setBusy(false)}}
 };
 const confirmRemoval=()=>{
  if(!password){setMessage('Escribe tu contraseña para continuar.');return}
  Alert.alert('¿Eliminar tu cuenta?','Se borrará de forma permanente. No se puede deshacer.',[{text:'Cancelar',style:'cancel'},{text:'Eliminar cuenta',style:'destructive',onPress:()=>void removeAccount()}]);
 };
 const removeGoogle=()=>Alert.alert('¿Eliminar tu cuenta?','Google te pedirá elegir la cuenta '+(profile?.email||'')+' para confirmar que eres tú. Después se borrará de forma permanente.',[{text:'Cancelar',style:'cancel'},{text:'Eliminar cuenta',style:'destructive',onPress:()=>{if(profile&&!googleNative.redirect?.({intent:'delete',uid:profile.uid,email:profile.email}))setMessage('Tu navegador bloquea el almacenamiento que necesita Google.')}}]);
 const rememberOption=storageAvailable?<Pressable accessibilityRole="checkbox" accessibilityState={{checked:remember}} onPress={()=>{if(!busy)setRemember(v=>!v)}} style={{flexDirection:'row',alignItems:'center',gap:9,minHeight:44}}><Ionicons name={remember?'checkbox-outline':'square-outline'} color={p.gold} size={22}/><RText p={p} style={{flex:1}}>Recordar sesión en este dispositivo</RText></Pressable>:store?null:<Hint p={p}>Al cerrar la app tendrás que volver a entrar.</Hint>;
 const confirm=()=>{if(mode==='register'&&!age)setMessage('Indica tu edad para continuar.');else if(mode==='register')Alert.alert(store?'Crear cuenta':'Crear cuenta beta',(store?'':'Tu correo y contraseña se enviarán a Firebase de pruebas. No se vincularán a tus datos locales ni a un plan de pago. ')+'Al continuar aceptas los términos de uso y la política de privacidad.',[{text:'Cancelar',style:'cancel'},{text:'Crear cuenta',onPress:()=>void submit()}]);else void submit()};
 if(restoring)return <Panel p={p}><Head p={p}>Comprobando sesión</Head><Hint p={p}>{store?'Verificando tu identidad.':'Verificando la identidad con SaleGo Beta.'} Puedes seguir explorando los beneficios.</Hint></Panel>;
 if(compact&&!expanded&&!mode&&!profile&&!busy&&!restoreIssue&&!clearFailed)return <Panel p={p} style={{paddingVertical:3}}><NavigationRow p={p} icon="user" title="Cuenta de acceso" subtitle={configured?(googleNative.available?"Opcional · con Google o tu correo":openBeta?"Opcional · con tu correo":"Iniciar sesión o registrarse por correo"):store?"No disponible por ahora":"Configurar acceso por correo"} onPress={()=>setExpanded(true)}/></Panel>;
 if(profile)return <Panel p={p} style={{borderColor:p.gold}}><Head p={p}>{store?'Tu cuenta':'Cuenta beta'}</Head><View style={{flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name="checkmark-circle" color={p.green} size={22}/><View style={{flex:1}}><RText p={p} style={{fontWeight:'800'}}>{profile.provider==='google.com'?'Google verificado':'Correo verificado'}</RText><Hint p={p}>{profile.email}</Hint></View></View><Hint p={p}>{profile.remembered?(openBeta?'Sesión recordada en este navegador.':'Sesión recordada en almacenamiento seguro.'):'Tendrás que iniciar sesión otra vez al cerrar la app.'}{store?'':' Se comprueba con Firebase al renovar. No acredita admisión a la beta.'} Tu billetera, ahorro y borradores siguen solo en este {device}.</Hint>
  {!deleting?<><RButton p={p} title={busy?"Cerrando sesión…":"Cerrar sesión"} onPress={()=>void logout()}/>
   {(profile.provider!=='google.com'||!!googleNative.redirect)&&!busy&&<Pressable accessibilityRole="button" onPress={()=>{setMessage('');if(profile.provider==='google.com'){removeGoogle();return}setPassword('');setDeleting(true)}} style={{minHeight:44,alignItems:'center',justifyContent:'center'}}><RText p={p} style={{fontSize:13,fontWeight:'700',color:p.muted}}>Eliminar mi cuenta</RText></Pressable>}</>
  :<View style={{gap:11,borderTopWidth:1,borderColor:p.line,paddingTop:13}}>
   <Head p={p}>Eliminar mi cuenta</Head>
   <Hint p={p}>{openBeta?'Se borran de forma permanente tu correo, tu acceso y, si tienes una empresa, sus datos y promociones. Tu billetera, favoritos y ahorro no se borran, porque solo están en este navegador.':'Se borran de forma permanente tu correo, tu acceso, tus canjes y, si tienes una empresa, sus datos y promociones en SaleGo. Tu billetera, favoritos, ahorro y borradores no se borran, porque solo están en este teléfono.'}</Hint>
   <TextInput accessibilityLabel="Contraseña para eliminar la cuenta" placeholder="Tu contraseña" placeholderTextColor={p.muted} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" maxLength={128} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/>
   {!!message&&<Text accessibilityLiveRegion="polite" style={{color:p.ink,lineHeight:19,fontSize:13}}>{message}</Text>}
   {busy?<Hint p={p}>Eliminando cuenta…</Hint>:<><RButton p={p} title="Eliminar cuenta definitivamente" primary onPress={confirmRemoval}/><RButton p={p} title="Cancelar" onPress={()=>{setDeleting(false);setPassword('');setMessage('')}}/></>}
  </View>}
 </Panel>;
 return <Panel p={p} style={{borderColor:p.gold,gap:12}}>
  <Head p={p}>Tu cuenta SaleGo</Head>
  {!!restoreIssue&&<Panel p={p} style={{gap:6}}><Hint p={p}>{restoreIssue}</Hint><RButton p={p} title="Reintentar sesión guardada" onPress={retryRestore}/><RButton p={p} title="Borrar sesión guardada" onPress={()=>void logout()}/></Panel>}
  {clearFailed&&<Panel p={p}><Hint p={p}>{message}</Hint><RButton p={p} title="Reintentar cerrar sesión" onPress={()=>void logout()}/></Panel>}
  {!clearFailed&&!!message&&!mode&&<RText p={p}>{message}</RText>}
  <Hint p={p}>{business?'Entra con la cuenta con la que registraste tu empresa. Verás solo tus propias estadísticas.':openBeta?'La cuenta es opcional y todavía no guarda tus datos en internet: siguen solo en este navegador. Para llevarlos a otro equipo usa «Guardar copia».':'Usa cualquier correo y crea una contraseña nueva para SaleGo. Tu billetera y tu ahorro siguen solo en este dispositivo.'}</Hint>
  {!configured&&store&&<RText p={p}>{unavailable}</RText>}
  {!configured&&!store&&<Panel p={p} style={{gap:7,backgroundColor:p.bg}}><RText p={p} style={{fontWeight:'800',color:p.gold}}>Acceso por correo sin configurar</RText><Hint p={p}>En el PC ejecuta node scripts/setup-beta-auth.cjs dentro de mobile y reinicia Expo. Solo pide la API key pública de salego-beta.</Hint><Hint p={p}>Diagnóstico: {configStatus}</Hint></Panel>}
  {!!connection&&<Text accessibilityLiveRegion="polite" style={{color:p.muted,fontSize:13,lineHeight:19}}>{connection}</Text>}
  {store&&!configured?null:!mode?<>{configured&&rememberOption}<RButton p={p} title="Crear cuenta con correo" primary onPress={()=>choose('register')}/><RButton p={p} title="Ya tengo cuenta · Iniciar sesión" onPress={()=>choose('login')}/></>:<>
   <Segments p={p} value={mode} options={[{id:'register',label:'Registrarme'},{id:'login',label:'Entrar'}]} onChange={v=>choose(v as Mode)}/>
   {!configured?<Hint p={p}>Completa la configuración en el PC antes de introducir credenciales.</Hint>:<>
    {mode==='reset'&&<Head p={p}>Recuperar acceso</Head>}
    <TextInput accessibilityLabel="Correo electrónico" placeholder="Correo electrónico" placeholderTextColor={p.muted} value={email} onChangeText={setEmail} editable={!busy} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={254} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/>
    {mode!=='reset'&&<TextInput accessibilityLabel="Contraseña" placeholder={mode==='register'?'Contraseña (mín. 8 caracteres)':'Contraseña'} placeholderTextColor={p.muted} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete={mode==='register'?'new-password':'current-password'} maxLength={128} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/>}
    {mode==='login'&&rememberOption}
    {mode==='register'&&<View style={{gap:2}}>
     <Check p={p} radio checked={age==='own'} label="Tengo 14 años o más" onPress={()=>{if(!busy){setAge('own');setMessage('')}}}/>
     <Check p={p} radio checked={age==='guardian'} label="Tengo menos de 14 años y mi madre, padre o representante legal autoriza esta cuenta" onPress={()=>{if(!busy){setAge('guardian');setMessage('')}}}/>
     <LegalLink p={p} title="Leer privacidad y términos" start="privacy"/>
    </View>}
    {message!==''&&<Text accessibilityLiveRegion="polite" style={{color:p.ink,lineHeight:19,fontSize:13}}>{message}</Text>}
    {busy?<Hint p={p}>Procesando solicitud…</Hint>:<><RButton p={p} primary title={mode==='register'?(store?'Crear cuenta':'Crear cuenta beta'):mode==='reset'?'Enviar instrucciones':'Iniciar sesión'} onPress={confirm}/>
    {mode==='login'&&<><RButton p={p} title="Olvidé mi contraseña" onPress={()=>choose('reset')}/>{resend&&<RButton p={p} title="Reenviar verificación" onPress={()=>void submit(true)}/>}</>}</>}
   </>}
   {!busy&&<RButton p={p} title="Seguir como invitado" onPress={()=>{choose(null);setEmail('');setExpanded(false)}}/>}
  </>}
  {!mode&&(googleNative.available&&configured?<RButton p={p} title={busy?'Abriendo Google…':'Continuar con Google'} onPress={()=>Alert.alert('Continuar con Google','Si es tu primera vez, se creará una cuenta. Confirmas que tienes 14 años o más, o que tu madre, padre o representante legal lo autoriza, y aceptas los términos de uso y la política de privacidad.',[{text:'Cancelar',style:'cancel'},{text:'Continuar',onPress:()=>void loginGoogle()}])}/>:null)}
  {!mode&&(configured||!store)&&compact&&<Pressable accessibilityRole="button" onPress={()=>setExpanded(false)} style={{minHeight:44,alignItems:'center',justifyContent:'center'}}><RText p={p} style={{fontSize:13,fontWeight:'700',color:p.muted}}>Ahora no</RText></Pressable>}
  {!store&&configured&&!busy&&!mode&&<Pressable accessibilityRole="button" onPress={()=>void checkConnection()} style={{minHeight:40,alignItems:'center',justifyContent:'center'}}><RText p={p} style={{fontSize:12.5,color:p.muted}}>Comprobar conexión</RText></Pressable>}
 </Panel>
}
