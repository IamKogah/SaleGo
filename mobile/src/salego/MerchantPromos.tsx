import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Alert,AppState,Pressable,View} from 'react-native';
import {Head,Hint,Input,Palette,Panel,RButton,RefIcon,Row,RText} from './ReferenceUI';
import {Check,LegalLink} from './LegalTexts';
import type {AuthProfile} from './auth-types';
import type {BusinessProfile,PromotionDraft} from './business-types';
import {Company,FeedPromo,OwnPromo,RemoteState,remoteCore} from './remote-types';
import {remote} from './auth-runtime';

const dateLabel=(value:string)=>value.split('-').reverse().join('/');
const errorOf=(e:unknown)=>e instanceof Error&&e.message?e.message:'No pudimos completar la operación.';

function ReportPromo({p,id}:{p:Palette;id:string}){
 const [open,setOpen]=useState(false),[status,setStatus]=useState<'idle'|'busy'|'sent'>('idle'),[message,setMessage]=useState('');
 const send=(reason:string)=>{
  if(status!=='idle')return;
  setStatus('busy');setMessage('');
  remote.report(id,reason).then(()=>{setStatus('sent');setOpen(false);setMessage('Gracias. SaleGo revisará esta promoción.')}).catch(e=>{setStatus('idle');setMessage(errorOf(e))});
 };
 return <View style={{gap:7}}>
  {status!=='sent'&&<Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>{setOpen(v=>!v);setMessage('')}} style={{minHeight:44,justifyContent:'center'}}><RText p={p} style={{fontSize:12,fontWeight:'700',color:p.muted}}>{open?'Cancelar reporte':'Reportar promoción'}</RText></Pressable>}
  {open&&(status==='busy'?<Hint p={p}>Enviando reporte…</Hint>:<><Hint p={p}>¿Qué problema tiene? El reporte es anónimo.</Hint>{remoteCore.REASONS.map(v=><RButton key={v.id} p={p} title={v.label} onPress={()=>send(v.id)}/>)}</>)}
  {!!message&&<RText p={p} style={{fontSize:13,fontWeight:'700',color:p.gold}}>{message}</RText>}
 </View>;
}
// Descuentos aprobados de comercios. Si no hay o no se pudo consultar, no ocupa espacio.
export function MerchantFeed({p,today}:{p:Palette;today:string}){
 const [items,setItems]=useState<FeedPromo[]>([]),[open,setOpen]=useState(''),[all,setAll]=useState(false);
 useEffect(()=>{
  let live=true;
  const load=()=>{remote.feed(today).then(v=>{if(live)setItems(v)}).catch(()=>{})};
  load();
  const sub=AppState.addEventListener('change',s=>{if(s==='active')load()});
  return()=>{live=false;sub.remove()};
 },[today]);
 const shown=items.filter(v=>v.end>=today);
 if(!shown.length)return null;
 return <Panel p={p} style={{gap:11}}>
  <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>Promociones de comercios</Head><Hint p={p}>Publicadas por cada comercio y revisadas por SaleGo</Hint></View><RefIcon name="store" color={p.gold} size={25}/></Row>
  {(all?shown:shown.slice(0,3)).map(v=>{
   const active=open===v.id;
   return <View key={v.id} style={{gap:2}}><Pressable accessibilityRole="button" accessibilityState={{expanded:active}} accessibilityLabel={v.merchant+', '+v.discount+'% de descuento'} onPress={()=>setOpen(active?'':v.id)} style={{borderRadius:16,borderWidth:1,borderColor:active?p.gold:p.line,backgroundColor:p.bg,padding:13,gap:6}}>
    <Row style={{justifyContent:'space-between',gap:10}}><View style={{flex:1,gap:3}}><RText p={p} style={{fontWeight:'800',fontSize:15}}>{v.merchant}</RText>{!!v.title&&<RText p={p} style={{fontSize:13}}>{v.title}</RText>}</View><RText p={p} style={{fontWeight:'800',fontSize:24,color:p.gold}}>{v.discount}%</RText></Row>
    <Hint p={p}>{v.place} · hasta el {dateLabel(v.end)}</Hint>
    {active?<RText p={p} style={{fontSize:13,lineHeight:20}}>{v.terms||'Consulta las condiciones en el comercio.'}</RText>:<RText p={p} style={{fontSize:12,fontWeight:'700',color:p.gold}}>Ver condiciones</RText>}
   </Pressable>{active&&<ReportPromo p={p} id={v.id}/>}</View>;
  })}
  {shown.length>3&&<RButton p={p} title={all?'Ver menos':'Ver las '+shown.length} onPress={()=>setAll(v=>!v)}/>}
 </Panel>;
}

export type Publisher={signedIn:boolean;state:RemoteState|null;busy:boolean;message:string;refresh:()=>void;register:(v:Company)=>Promise<boolean>;send:(draft:PromotionDraft)=>void;withdraw:(v:OwnPromo)=>void};
export function usePublisher(profile:AuthProfile|null,business:BusinessProfile|null,today:string,onSent:()=>void):Publisher{
 const uid=profile?.uid||'';
 const [state,setState]=useState<RemoteState|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const current=useRef(uid),working=useRef(false);
 current.current=uid;
 const run=useCallback(async(action:()=>Promise<unknown>,done:string)=>{
  if(!uid||working.current)return false;
  working.current=true;setBusy(true);setMessage('');
  let ok=false;
  try{
   await action();ok=true;
   const next=await remote.state();
   if(current.current===uid){setState(next);setMessage(done)}
  }catch(e){if(current.current===uid)setMessage(ok&&done?done+' No se pudo actualizar el estado.':errorOf(e))}
  finally{working.current=false;setBusy(false)}
  return ok&&current.current===uid;
 },[uid]);
 const refresh=useCallback(()=>{void run(async()=>{},'')},[run]);
 useEffect(()=>{setState(null);setMessage('');if(uid)refresh()},[uid,refresh]);
 const send=(draft:PromotionDraft)=>{
  const {body,error}=remoteCore.payload(draft,business?.commune||'',today);
  if(!body){Alert.alert('Falta un ajuste',error);return}
  Alert.alert('Enviar a revisión','SaleGo revisará «'+draft.title+'». Si la aprueba, cualquier persona podrá verla en la app. No se cobra nada.',[{text:'Cancelar',style:'cancel'},{text:'Enviar',onPress:()=>{void run(()=>remote.submit(body),'Enviada a revisión. Todavía no es pública.').then(ok=>{if(ok)onSent()})}}]);
 };
 const withdraw=(v:OwnPromo)=>Alert.alert('Retirar promoción',v.state==='published'?'Dejará de aparecer en SaleGo.':'Se cancelará la revisión.',[{text:'Volver',style:'cancel'},{text:'Retirar',style:'destructive',onPress:()=>{void run(()=>remote.withdraw(v.id),'Promoción retirada.')}}]);
 return {signedIn:!!uid,state,busy,message,refresh,register:v=>run(()=>remote.register(v),'Datos guardados. Ya puedes enviar promociones.'),send,withdraw};
}

const fields:{key:Exclude<keyof Company,'updated'>;label:string;max:number;hint?:string}[]=[
 {key:'name',label:'Nombre comercial',max:70},{key:'rut',label:'RUT de la empresa',max:12,hint:'12.345.678-5'},{key:'address',label:'Dirección, comuna y región',max:160},
 {key:'contact',label:'Persona de contacto',max:80},{key:'email',label:'Correo de contacto',max:150},{key:'phone',label:'Teléfono',max:22,hint:'+56 9 1234 5678'}];
export function PublishPanel({p,today,publisher,profile,business}:{p:Palette;today:string;publisher:Publisher;profile:AuthProfile|null;business:BusinessProfile|null}){
 const {signedIn,state,busy,message}=publisher;
 const [form,setForm]=useState<Company|null>(null),[accepted,setAccepted]=useState(false);
 useEffect(()=>setForm(null),[profile?.uid]);
 const start=()=>{setAccepted(false);setForm(state?.company||{name:business?.name.slice(0,70)||'',rut:'',address:business?.commune||'',contact:'',email:profile?.email||'',phone:'',updated:0})};
 const plan=state?.plan;
 return <Panel p={p} style={{gap:12,borderColor:p.gold}}>
  <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>Publicación en SaleGo</Head><Hint p={p}>SaleGo revisa cada promoción antes de mostrarla</Hint></View><RefIcon name="store" color={p.gold} size={25}/></Row>
  {!signedIn&&<RText p={p} style={{fontSize:13,lineHeight:20}}>Inicia sesión en Mi cuenta, más arriba, para enviar promociones a revisión. Puedes preparar borradores sin sesión.</RText>}
  {signedIn&&!state&&<Hint p={p}>{busy?'Consultando tu espacio…':'Sin información del servidor.'}</Hint>}
  {state&&<>
   {state.suspended?<RText p={p} style={{fontWeight:'700'}}>Tu empresa está suspendida. Contacta a SaleGo.</RText>:
    <RText p={p} style={{fontSize:13,lineHeight:20}}>{plan?.approved?plan.active?(plan.founder?'Gratis hasta el ':'Vigente hasta el ')+new Date(plan.until).toLocaleDateString('es-CL')+' · '+state.used+' de '+state.limit+' promociones en uso':'Tu período terminó. Los planes pagados aún no están disponibles.':
     plan?'Tu primera promoción está pendiente de aprobación. Los 90 días gratis empiezan cuando la aprobemos.':state.founderSlots?'Quedan '+state.founderSlots+' de 10 cupos gratis por 90 días. El cupo se asigna al aprobar tu primera promoción.':'Los 10 cupos gratuitos ya fueron asignados.'}</RText>}
   {form?<View style={{gap:10}}>
    {fields.map(f=>f.key==='rut'&&state.company?<Hint key={f.key} p={p}>RUT {state.company.rut} · no se puede modificar</Hint>:<Input key={f.key} p={p} label={f.label} value={form[f.key]} maxLength={f.max} placeholder={f.hint} onChange={v=>setForm(x=>x&&({...x,[f.key]:v}))}/>)}
    <Hint p={p}>Estos datos se envían a SaleGo para comprobar que la empresa existe y contactarte. No se muestran al público, salvo el nombre comercial.</Hint>
    <Check p={p} checked={accepted} label="Soy mayor de 18 años, puedo representar a esta empresa y acepto la política de privacidad, los términos y las condiciones para comercios" onPress={()=>setAccepted(v=>!v)}/>
    <LegalLink p={p} title="Leer condiciones para comercios" start="merchants"/>
    <RButton p={p} primary title={busy?'Guardando…':'Guardar datos'} onPress={()=>{if(!accepted){Alert.alert('Falta tu confirmación','Marca la casilla para guardar los datos de la empresa.');return}void publisher.register(form).then(ok=>{if(ok)setForm(null)})}}/>
    <RButton p={p} title="Cancelar" onPress={()=>setForm(null)}/>
   </View>:<RButton p={p} primary={!state.company} title={state.company?'Editar datos de la empresa':'Completar datos de la empresa'} onPress={start}/>}
   {state.promotions.map(v=><View key={v.id} style={{borderTopWidth:1,borderColor:p.line,paddingTop:11,gap:5}}>
    <Row style={{justifyContent:'space-between',gap:8}}><RText p={p} style={{flex:1,fontWeight:'700'}}>{v.title||'Promoción'} · {v.discount}%</RText><RText p={p} style={{fontSize:12,fontWeight:'800',color:p.gold}}>{remoteCore.stateLabel(v,today)}</RText></Row>
    <Hint p={p}>{dateLabel(v.start)} – {dateLabel(v.end)}</Hint>
    {!!v.note&&<RText p={p} style={{fontSize:13,lineHeight:19}}>Corrección pedida: {v.note}</RText>}
    {['pending','published'].includes(v.state)&&v.end>=today&&<RButton p={p} title="Retirar" onPress={()=>publisher.withdraw(v)}/>}
   </View>)}
  </>}
  {!!message&&<RText p={p} style={{fontWeight:'700',color:p.gold,lineHeight:20}}>{message}</RText>}
  {signedIn&&!form&&<RButton p={p} title={busy?'Actualizando…':'Actualizar estado'} onPress={publisher.refresh}/>}
 </Panel>;
}
