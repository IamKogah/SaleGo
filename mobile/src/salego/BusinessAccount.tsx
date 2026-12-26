import React,{useState} from 'react';
import {Alert,Share,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Head,Hint,Input,NavigationRow,Palette,Panel,RButton,RefIcon,Row,RText,Segments} from './ReferenceUI';
import {BusinessProfile,BusinessWorkspace,PromotionDraft,businessCore} from './business-types';
import {Subscriptions,subscriptionCore} from './subscription-types';
import SubscriptionPanel from './SubscriptionPanel';
type Props={p:Palette;today:string;workspace:BusinessWorkspace;update:(f:(v:BusinessWorkspace)=>BusinessWorkspace)=>void;subscriptions:Subscriptions;updateSubscriptions:(f:(v:Subscriptions)=>Subscriptions)=>void;openWeb:()=>void};
type Section='overview'|'promotions'|'plans';
const newProfile=():BusinessProfile=>({name:'',category:'',commune:''});
const newDraft=(today:string):PromotionDraft=>({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),title:'',offer:'',terms:'',start:today,end:today,status:'draft'});
const dateLabel=(value:string)=>value.split('-').reverse().join('/');
export default function BusinessAccount({p,today,workspace,update,subscriptions,updateSubscriptions,openWeb}:Props){
 const [section,setSection]=useState<Section>('overview');
 const [editingProfile,setEditingProfile]=useState(false);
 const [profile,setProfile]=useState<BusinessProfile>(workspace.profile||newProfile());
 const [draft,setDraft]=useState<PromotionDraft|null>(null);
 const [message,setMessage]=useState('');
 const subs=subscriptionCore.subscriptionView(subscriptions,'negocios',today);
 const demo=subs?.demo?subscriptionCore.plan(subs.demo.planId):undefined;
 const navigate=(next:Section)=>{setDraft(null);setEditingProfile(false);setMessage('');setSection(next)};
 const editProfile=()=>{setProfile(workspace.profile||newProfile());setEditingProfile(true);setMessage('')};
 const saveProfile=()=>{
  const cleaned=businessCore.cleanProfile(profile);
  if(!cleaned){setMessage('Completa nombre comercial, rubro y comuna.');return}
  update(v=>businessCore.saveProfile(v,cleaned));setEditingProfile(false);setMessage('Perfil guardado en este dispositivo.');
 };
 const startDraft=()=>{
  if(!workspace.profile){navigate('overview');editProfile();return}
  if(workspace.drafts.length>=businessCore.LIMIT){setMessage('Alcanzaste el máximo de borradores locales. Edita o elimina uno.');return}
  setMessage('');setDraft(newDraft(today));
 };
 const saveDraft=()=>{
  if(!draft)return;
  const cleaned=businessCore.cleanDraft(draft);
  if(!cleaned||cleaned.end<today){setMessage('Completa todos los campos. Usa fechas AAAA-MM-DD y una fecha de término vigente, igual o posterior al inicio.');return}
  update(v=>businessCore.saveDraft(v,cleaned));setDraft(null);setMessage('Borrador guardado. Todavía no se publica ni envía.');
 };
 const shareDraft=(item:PromotionDraft)=>Alert.alert('Compartir borrador','Solo compartes el texto que elijas, sin publicar ni enviar a revisión.',[{text:'Cancelar',style:'cancel'},{text:'Continuar',onPress:()=>{void Share.share({message:[workspace.profile?.name||'Borrador comercial','BORRADOR · NO PUBLICADO',item.title,item.offer,'Vigencia: '+item.start+' a '+item.end,'Condiciones: '+item.terms].join('\n')}).catch(()=>Alert.alert('No se pudo compartir'))}}]);
 return <View style={{gap:13}}>
  <Panel p={p} style={{gap:12,borderColor:p.gold,overflow:'hidden'}}>
   <LinearGradient pointerEvents="none" colors={[p.active,p.surface]} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>
   <Row style={{gap:12}}>
    <View style={{backgroundColor:p.surface,borderColor:p.gold,borderWidth:1,borderRadius:16,width:54,height:54,alignItems:'center',justifyContent:'center'}}><RefIcon name="grid" color={p.gold} size={27}/></View>
    <View style={{flex:1,gap:4}}>
     <RText p={p} style={{fontWeight:'800',fontSize:21}}>{workspace.profile?.name||'SaleGo Empresas'}</RText>
     <Hint p={p}>{workspace.profile?workspace.profile.category+' · '+workspace.profile.commune:'Tu espacio comercial'}</Hint>
    </View>
   </Row>
   <Hint p={p}>Espacio de preparación local, no cuenta de comercio verificada. No otorga cupos, publicación ni permisos.</Hint>
  </Panel>
  <Segments p={p} value={section} options={[{id:'overview',label:'Resumen'},{id:'promotions',label:'Promociones'},{id:'plans',label:'Planes'}]} onChange={v=>navigate(v as Section)}/>
  {!!message&&<Panel p={p} style={{gap:4}}><RText p={p}>{message}</RText></Panel>}
  {section==='overview'&&<>
   <Row style={{gap:9,alignItems:'stretch'}}>
    <View style={{flex:1,padding:13,borderRadius:17,borderWidth:1,borderColor:p.line,backgroundColor:p.surface,gap:6}}>
     <Hint p={p}>Borradores locales</Hint><RText p={p} style={{fontSize:29,fontWeight:'800',color:p.gold}}>{workspace.drafts.length}</RText>
     <RButton p={p} title="Ver borradores" onPress={()=>navigate('promotions')}/>
    </View>
    <View style={{flex:1,padding:13,borderRadius:17,borderWidth:1,borderColor:p.line,backgroundColor:p.surface,gap:6}}>
     <Hint p={p}>Suscripción</Hint><RText p={p} style={{fontWeight:'800',fontSize:15}}>{demo?demo.name:'Sin plan vinculado'}</RText>
     <Hint p={p}>{demo?(subs?.demoStatus==='expired'?'Simulación finalizada':'Simulación local'):'Cobros desactivados'}</Hint>
     <RButton p={p} title="Ver planes" onPress={()=>navigate('plans')}/>
    </View>
   </Row>
   <Panel p={p}>
    <Head p={p}>Perfil comercial</Head>
    {editingProfile?<View style={{gap:10}}>
     <Input p={p} label="Nombre comercial" value={profile.name} maxLength={80} onChange={name=>setProfile(v=>({...v,name}))}/>
     <Input p={p} label="Rubro" value={profile.category} maxLength={60} onChange={category=>setProfile(v=>({...v,category}))}/>
     <Input p={p} label="Comuna o ciudad" value={profile.commune} maxLength={80} onChange={commune=>setProfile(v=>({...v,commune}))}/>
     <Hint p={p}>Usa datos comerciales públicos. No incluyas RUT, datos de clientes, credenciales ni información bancaria.</Hint>
     <RButton p={p} title="Guardar perfil" primary onPress={saveProfile}/>
     <RButton p={p} title="Cancelar" onPress={()=>{setEditingProfile(false);setMessage('')}}/>
    </View>:<>
     {workspace.profile?<><RText p={p} style={{fontWeight:'700'}}>{workspace.profile.name}</RText><Hint p={p}>{workspace.profile.category} · {workspace.profile.commune}</Hint></>:<Hint p={p}>Completa los datos básicos de tu comercio para empezar a preparar promociones.</Hint>}
     <RButton p={p} title={workspace.profile?'Editar perfil comercial':'Crear perfil local'} primary onPress={editProfile}/>
    </>}
   </Panel>
   <Panel p={p} style={{gap:4}}>
    <Head p={p}>Herramientas del comercio</Head>
    <NavigationRow p={p} icon="ranking" title="Promociones" subtitle="Crea y edita tus borradores" onPress={()=>navigate('promotions')}/>
    <View style={{height:1,backgroundColor:p.line}}/>
    <NavigationRow p={p} icon="card" title="Publicaciones, canjes y estadísticas" subtitle="Consulta en el portal privado" onPress={openWeb}/>
   </Panel>
  </>}
  {section==='promotions'&&<Panel p={p}>
   <Head p={p}>Mis promociones</Head>
   <Hint p={p}>Los borradores se guardan únicamente en este teléfono. No aparecen como descuentos para usuarios ni cuentan como cupos activos.</Hint>
   {draft?<View style={{gap:10}}>
    <Input p={p} label="Nombre de la promoción" value={draft.title} maxLength={80} onChange={title=>setDraft(v=>v&&({...v,title}))}/>
    <Input p={p} label="Descuento u oferta (texto)" value={draft.offer} maxLength={80} onChange={offer=>setDraft(v=>v&&({...v,offer}))}/>
    <Input p={p} label="Fecha de inicio · AAAA-MM-DD" value={draft.start} maxLength={10} onChange={start=>setDraft(v=>v&&({...v,start}))}/>
    <Input p={p} label="Fecha de término · AAAA-MM-DD" value={draft.end} maxLength={10} onChange={end=>setDraft(v=>v&&({...v,end}))}/>
    <Input p={p} label="Condiciones, restricciones y topes" value={draft.terms} maxLength={650} onChange={terms=>setDraft(v=>v&&({...v,terms}))}/>
    <RButton p={p} title="Guardar borrador" primary onPress={saveDraft}/>
    <RButton p={p} title="Cancelar" onPress={()=>{setDraft(null);setMessage('')}}/>
   </View>:<RButton p={p} title="Crear borrador" primary onPress={startDraft}/>}
   {!draft&&!workspace.drafts.length&&<Hint p={p}>Todavía no tienes borradores.</Hint>}
   {workspace.drafts.map(item=><View key={item.id} style={{borderWidth:1,borderColor:p.line,borderRadius:14,padding:12,gap:8,backgroundColor:p.bg}}>
    <Hint p={p}>BORRADOR · {item.end<today?'fecha vencida':'no publicado'}</Hint>
    <RText p={p} style={{fontWeight:'800',fontSize:18}}>{item.title}</RText>
    <RText p={p} style={{color:p.gold,fontWeight:'700'}}>{item.offer}</RText>
    <Hint p={p}>{dateLabel(item.start)} – {dateLabel(item.end)}</Hint>
    <Hint p={p}>{item.terms}</Hint>
    {!draft&&<><Row style={{gap:7}}><RButton p={p} title="Editar" style={{flex:1}} onPress={()=>{setMessage('');setDraft(item)}}/><RButton p={p} title="Compartir" style={{flex:1}} onPress={()=>shareDraft(item)}/></Row><RButton p={p} title="Eliminar borrador" onPress={()=>Alert.alert('Eliminar borrador','Se eliminará solo este borrador de este dispositivo.',[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>update(v=>businessCore.removeDraft(v,item.id))}])}/></>}
   </View>)}
   <RButton p={p} title="Abrir portal para revisión" onPress={openWeb}/>
  </Panel>}
  {section==='plans'&&<SubscriptionPanel p={p} today={today} subscriptions={subscriptions} update={updateSubscriptions} openWeb={openWeb} audience="negocios"/>}
  <Panel p={p} style={{gap:9}}>
   <Head p={p}>Portal SaleGo Empresas</Head>
   <Hint p={p}>Accede al flujo web existente con sus permisos y revisión. El perfil local no acredita propiedad de un comercio y no se sincroniza de forma automática.</Hint>
   <RButton p={p} title="Abrir portal privado" onPress={openWeb} icon="arrow"/>
  </Panel>
 </View>;
}
