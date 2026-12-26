import React,{useEffect,useRef,useState} from 'react';
import {Alert,Text,TextInput,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Head,Hint,Palette,Panel,RButton,RText,Segments,NavigationRow,ui} from './ReferenceUI';
import {AuthProfile,authCore} from './auth-types';

// The beta must be explicitly enabled in local configuration. These are public
// client config values, never OAuth secrets or privileged Firebase credentials.
const enabled=process.env.EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED;
const apiKey=process.env.EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY;
const configStatus=authCore.configurationStatus(enabled,apiKey);
const configured=configStatus==='READY';
const client=authCore.createAuth({enabled,key:apiKey,fetcher:fetch});
type Mode='register'|'login'|'reset';
export default function AccountAccess({p,profile,onProfile,compact=false}:{p:Palette;profile:AuthProfile|null;onProfile:(v:AuthProfile|null)=>void;compact?:boolean}){
 const [mode,setMode]=useState<Mode|null>(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[resend,setResend]=useState(false);
 const [expanded,setExpanded]=useState(false),[connection,setConnection]=useState('');
 const mounted=useRef(true),locked=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 const choose=(next:Mode|null)=>{if(locked.current)return;setMode(next);setPassword('');setMessage('');setResend(false)};
 const checkConnection=async()=>{
  if(locked.current)return;
  if(!configured){setConnection(authCore.errorText(configStatus));return}
  locked.current=true;setBusy(true);setConnection('Comprobando conexión con salego-beta…');
  try{await client.checkProject();if(mounted.current)setConnection('Proyecto beta confirmado. Puedes iniciar sesión o crear una cuenta con correo. Esta prueba no confirma tu identidad.')}
  catch(e){if(mounted.current){const code=authCore.safeDiagnostic((e as {code?:string})?.code||'REQUEST_FAILED');setConnection(authCore.errorText(code)+' ('+code+')')}}
  finally{locked.current=false;if(mounted.current)setBusy(false)}
 };
 const submit=async(sendAgain=false)=>{
  if(locked.current||!mode||!configured)return;
  const address=email.trim();
  if(!authCore.validEmail(address)){setMessage('Escribe un correo válido.');return}
  if(mode!=='reset'&&(!password||mode==='register'&&password.length<8)){setMessage(mode==='register'?'Usa al menos 8 caracteres.':'Escribe tu contraseña.');return}
  locked.current=true;setBusy(true);setMessage('');setResend(false);
  try{
   if(mode==='reset'){await client.reset(address);if(mounted.current){setMessage('Si existe una cuenta, recibirás las instrucciones para recuperar tu acceso.');setMode('login')}}
   else if(mode==='register'){await client.register(address,password);if(mounted.current){setMode('login');setMessage('Revisa tu correo para verificar tu cuenta. Después inicia sesión.')}}
   else{
    const result=await client.login(address,password,sendAgain);
    if(mounted.current){
     if(result.status==='verified'){onProfile(result.profile);setMode(null);setEmail('');setMessage('');}
     else {setResend(true);setMessage(result.status==='verification-sent'?'Se solicitó un nuevo correo de verificación.':'Verifica tu correo antes de iniciar sesión. Escribe de nuevo la contraseña si necesitas reenviar la verificación.')}
    }
   }
  }catch(e){if(mounted.current){
   const code=(e as {code?:string})?.code||'REQUEST_FAILED';
   if(code==='VERIFY_SEND_FAILED'){setMode('login');setResend(true)}
   if(['WRONG_PROJECT','API_KEY_RESTRICTED','API_KEY_INVALID','NOT_CONFIGURED','MISSING_API_KEY','TIMEOUT','NETWORK','CONFIGURATION_NOT_FOUND','OPERATION_NOT_ALLOWED'].includes(code))setConnection(authCore.errorText(code)+' ('+authCore.safeDiagnostic(code)+')');
   setMessage(authCore.errorText(code));
  }}finally{locked.current=false;if(mounted.current){setPassword('');setBusy(false)}}
 };
 const confirm=()=>{if(mode==='register')Alert.alert('Crear cuenta beta','Tu correo y contraseña se enviarán a Firebase de pruebas. No se vincularán a tus datos locales ni a un plan de pago.',[{text:'Cancelar',style:'cancel'},{text:'Crear cuenta',onPress:()=>void submit()}]);else void submit()};
 if(compact&&!expanded&&!mode&&!profile&&!busy)return <Panel p={p} style={{paddingVertical:3}}><NavigationRow p={p} icon="user" title="Cuenta de acceso" subtitle={configured?"Iniciar sesión o registrarse por correo":"Configurar acceso por correo"} onPress={()=>setExpanded(true)}/></Panel>;
 if(profile)return <Panel p={p} style={{borderColor:p.gold}}><Head p={p}>Cuenta beta</Head><View style={{flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name="checkmark-circle" color={p.green} size={22}/><View style={{flex:1}}><RText p={p} style={{fontWeight:'800'}}>Correo verificado</RText><Hint p={p}>{profile.email}</Hint></View></View><Hint p={p}>Identidad temporal de prueba; no acredita admisión a la beta. Vuelve a iniciar sesión al vencer o cerrar la app. Tu billetera, ahorro, borradores comerciales y suscripciones de prueba permanecen en este dispositivo, no en esta cuenta.</Hint><RButton p={p} title="Cerrar sesión" onPress={()=>{onProfile(null);choose(null)}}/></Panel>;
 return <Panel p={p} style={{borderColor:p.gold,gap:12}}>
  <Head p={p}>Tu cuenta SaleGo</Head>
  <Hint p={p}>Puedes usar tu dirección Gmail u otro correo con una contraseña propia de SaleGo; no uses tu contraseña de Google. Tus datos personales y comerciales siguen siendo locales.</Hint>
  {!configured&&<Panel p={p} style={{gap:7,backgroundColor:p.bg}}><RText p={p} style={{fontWeight:'800',color:p.gold}}>Acceso por correo sin configurar</RText><Hint p={p}>En el PC ejecuta node scripts/setup-beta-auth.cjs dentro de mobile y reinicia Expo. Solo pide la API key pública de salego-beta.</Hint><Hint p={p}>Diagnóstico: {configStatus}</Hint></Panel>}
  {!!connection&&<Text accessibilityLiveRegion="polite" style={{color:p.muted,fontSize:13,lineHeight:19}}>{connection}</Text>}
  {configured&&!busy&&<RButton p={p} title="Comprobar conexión beta" onPress={()=>void checkConnection()}/>}
  {!mode?<><RButton p={p} title="Crear cuenta con correo" primary onPress={()=>choose('register')}/><RButton p={p} title="Ya tengo cuenta · Iniciar sesión" onPress={()=>choose('login')}/>{compact&&<RButton p={p} title="Ocultar opciones de acceso" onPress={()=>setExpanded(false)}/>}</>:<>
   <Segments p={p} value={mode} options={[{id:'register',label:'Registrarme'},{id:'login',label:'Entrar'}]} onChange={v=>choose(v as Mode)}/>
   {!configured?<Hint p={p}>Completa la configuración en el PC antes de introducir credenciales.</Hint>:<>
    {mode==='reset'&&<Head p={p}>Recuperar acceso</Head>}
    <TextInput accessibilityLabel="Correo electrónico" placeholder="Correo electrónico" placeholderTextColor={p.muted} value={email} onChangeText={setEmail} editable={!busy} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={254} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/>
    {mode!=='reset'&&<TextInput accessibilityLabel="Contraseña" placeholder={mode==='register'?'Contraseña (mín. 8 caracteres)':'Contraseña'} placeholderTextColor={p.muted} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete={mode==='register'?'new-password':'current-password'} maxLength={128} style={[ui.input,{borderColor:p.line,backgroundColor:p.bg,color:p.ink}]}/>}
    {message!==''&&<Text accessibilityLiveRegion="polite" style={{color:p.ink,lineHeight:19,fontSize:13}}>{message}</Text>}
    {busy?<Hint p={p}>Procesando solicitud…</Hint>:<><RButton p={p} primary title={mode==='register'?'Crear cuenta beta':mode==='reset'?'Enviar instrucciones':'Iniciar sesión'} onPress={confirm}/>
    {mode==='login'&&<><RButton p={p} title="Olvidé mi contraseña" onPress={()=>choose('reset')}/>{resend&&<RButton p={p} title="Reenviar verificación" onPress={()=>void submit(true)}/>}</>}</>}
   </>}
   {!busy&&<RButton p={p} title="Seguir como invitado" onPress={()=>{choose(null);setEmail('');setExpanded(false)}}/>}
  </>}
  {!mode&&<><View accessibilityLabel="Google, próximamente" style={[ui.button,{backgroundColor:p.bg,borderColor:p.line,opacity:.75}]}><Ionicons name="logo-google" size={21} color={p.muted}/><Text style={{fontWeight:'700',color:p.muted,flexShrink:1}}>Google · Próximamente</Text></View><Hint p={p}>Iniciar con Google necesita una compilación de desarrollo y habilitar el proveedor. Por ahora usa el acceso por correo (también admite Gmail).</Hint></>}
 </Panel>
}
