import React,{useMemo,useRef,useState} from 'react';
import {Pressable,Share,View} from 'react-native';
import {Alert} from './alert';
import {DateField} from './DateField';
import {LinearGradient} from 'expo-linear-gradient';
import {Head,Hint,Input,NavigationRow,Palette,Panel,RButton,RefIcon,Row,RText,Segments} from './ReferenceUI';
import {BusinessProfile,BusinessWorkspace,PromotionDraft,LocalStage,businessCore} from './business-types';
import {Subscriptions,subscriptionCore} from './subscription-types';
import {store} from './build-mode';
import type {AuthProfile} from './auth-types';
import {PublishPanel,usePublisher} from './MerchantPromos';
import SubscriptionPanel from './SubscriptionPanel';

type Props={p:Palette;today:string;authProfile:AuthProfile|null;workspace:BusinessWorkspace;update:(f:(v:BusinessWorkspace)=>BusinessWorkspace)=>void;subscriptions:Subscriptions;updateSubscriptions:(f:(v:Subscriptions)=>Subscriptions)=>void;openWeb:()=>void;onJump:(y:number)=>void};
type Section='overview'|'promotions'|'plans';
type Filter='all'|LocalStage;
const newProfile=():BusinessProfile=>({name:'',category:'',commune:''});
const newDraft=(today:string):PromotionDraft=>({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),title:'',offer:'',terms:'',start:today,end:today,status:'draft'});
const dateLabel=(value:string)=>value.split('-').reverse().join('/');
const stageLabel=(value:LocalStage)=>value==='ready'?'Listo para enviar':value==='archived'?'Archivado':'En preparación';
function Metric({p,label,value,onPress}:{p:Palette;label:string;value:number;onPress:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label+': '+value} onPress={onPress} style={{flex:1,minWidth:0,minHeight:91,borderRadius:16,backgroundColor:p.bg,borderWidth:1,borderColor:p.line,padding:12,gap:4}}>
  <RText p={p} style={{fontSize:28,fontWeight:'800',color:p.gold}}>{value}</RText><Hint p={p}>{label}</Hint>
 </Pressable>;
}
function PromotionPreview({p,item,profile,today}:{p:Palette;item:PromotionDraft;profile:BusinessProfile|null;today:string}){
 const date=businessCore.windowState(item,today);
 return <Panel p={p} style={{backgroundColor:p.bg,borderColor:p.gold,gap:10,overflow:'hidden'}}>
  <LinearGradient pointerEvents="none" colors={[p.active,p.bg]} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>
  <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><RText p={p} style={{color:p.gold,fontWeight:'800',fontSize:12}}>VISTA PREVIA · NO PUBLICADA</RText><RefIcon name="ranking" color={p.gold} size={23}/></Row>
  <Hint p={p}>{profile?.name||'Tu comercio'}{profile?' · '+profile.commune:''}</Hint>
  <RText p={p} style={{fontSize:28,fontWeight:'800',color:p.gold}}>{item.offer.trim()||'Tu oferta'}</RText>
  <Head p={p}>{item.title.trim()||'Nombre de la promoción'}</Head>
  <Hint p={p}>{businessCore.cleanDraft(item)?dateLabel(item.start)+' – '+dateLabel(item.end)+(date==='expired'?' · Fecha vencida':''):'Completa los datos y fechas para generar una ficha válida.'}</Hint>
  <RText p={p} style={{fontSize:13,lineHeight:20}}>{item.terms.trim()||'Aquí se mostrarán las condiciones y restricciones.'}</RText>
 </Panel>;
}
export default function BusinessAccount({p,today,authProfile,workspace,update,subscriptions,updateSubscriptions,openWeb,onJump}:Props){
 const layoutY=useRef(0);
 const jump=()=>onJump(layoutY.current);
 const [section,setSection]=useState<Section>('overview'),[filter,setFilter]=useState<Filter>('all'),[query,setQuery]=useState('');
 const [editingProfile,setEditingProfile]=useState(false),[profile,setProfile]=useState<BusinessProfile>(workspace.profile||newProfile());
 const [draft,setDraft]=useState<PromotionDraft|null>(null),[preview,setPreview]=useState<PromotionDraft|null>(null),[message,setMessage]=useState('');
 const publisher=usePublisher(authProfile,workspace.profile,today,jump);
 const subs=subscriptionCore.subscriptionView(subscriptions,'negocios',today);
 const demo=subs?.demo?subscriptionCore.plan(subs.demo.planId):undefined;
 const stats=useMemo(()=>businessCore.overview(workspace,today),[workspace,today]);
 const firstUse=stats.total===0;
 const items=useMemo(()=>businessCore.selectDrafts(workspace,today,filter,query),[workspace,today,filter,query]);
 const switchTo=(next:Section,nextFilter:Filter='all')=>{setDraft(null);setPreview(null);setEditingProfile(false);setMessage('');setSection(next);setFilter(nextFilter);setQuery('');jump()};
 const navigate=(next:Section,nextFilter:Filter='all')=>{
  if(draft||editingProfile){Alert.alert('Cambios sin guardar','Si sales de esta sección, perderás los cambios que todavía no guardaste.',[{text:'Seguir editando',style:'cancel'},{text:'Salir',style:'destructive',onPress:()=>switchTo(next,nextFilter)}]);return}
  switchTo(next,nextFilter);
 };
 const editProfile=()=>{setProfile(workspace.profile||newProfile());setEditingProfile(true);setMessage('')};
 const saveProfile=()=>{
  const cleaned=businessCore.cleanProfile(profile);
  if(!cleaned){setMessage('Completa nombre comercial, rubro y comuna.');return}
  update(v=>businessCore.saveProfile(v,cleaned));setEditingProfile(false);setMessage('Perfil guardado en este dispositivo.');jump();
 };
 const startDraft=(copy?:PromotionDraft)=>{
  if(!workspace.profile){switchTo('overview');editProfile();return}
  if(workspace.drafts.length>=businessCore.LIMIT){switchTo('promotions');setMessage('Alcanzaste el máximo de borradores locales. Puedes editar o eliminar uno.');return}
  switchTo('promotions');
  const fresh=newDraft(today);
  setDraft(copy?{...fresh,title:copy.title,offer:copy.offer,terms:copy.terms}:fresh);
 };
 const enterDraft=(item:PromotionDraft)=>{switchTo('promotions');setDraft(item)};
 const saveDraft=()=>{
  if(!draft)return;
  const cleaned=businessCore.cleanDraft(draft);
  const existing=workspace.drafts.some(item=>item.id===draft.id);
  if(!cleaned||cleaned.end<today){setMessage('Completa todos los campos. Elige una fecha de término vigente, igual o posterior al inicio.');return}
  if(!workspace.profile||!existing&&workspace.drafts.length>=businessCore.LIMIT){setMessage('No hay espacio para guardar. Edita o elimina otro borrador.');return}
  update(v=>businessCore.saveDraft(v,cleaned));setDraft(null);setPreview(null);setFilter('draft');setQuery('');setMessage('Borrador guardado en preparación. No se publicó ni se envió.');jump();
 };
 const move=(item:PromotionDraft,next:LocalStage)=>{
  if(next==='ready'&&(item.end<today||item.localStage==='archived')){setMessage('Actualiza la vigencia o recupera el borrador antes de marcarlo listo.');return}
  update(v=>businessCore.setStage(v,item.id,next,today));setPreview(null);setQuery('');setFilter(next==='archived'?'all':next);
  setMessage(next==='ready'?'Listo. Ahora puedes enviarlo a revisión.':next==='archived'?'Archivado en este dispositivo. Puedes recuperarlo desde Archivados.':'Borrador recuperado para edición.');jump();
 };
 const shareDraft=(item:PromotionDraft)=>Alert.alert('Compartir borrador','Solo compartes el texto que elijas, sin publicar ni enviar a revisión.',[{text:'Cancelar',style:'cancel'},{text:'Continuar',onPress:()=>{void Share.share({message:[workspace.profile?.name||'Borrador comercial','BORRADOR · NO PUBLICADO',item.title,item.offer,'Vigencia: '+item.start+' a '+item.end,'Condiciones: '+item.terms].join('\n')}).catch(()=>Alert.alert('No se pudo compartir'))}}]);
 const goPortal=()=>{if(draft||editingProfile){Alert.alert('Cambios sin guardar','Guarda tus cambios antes de abrir el portal.');return}openWeb()};
 const cancelDraft=()=>Alert.alert('Descartar cambios','Se conservará la versión guardada del borrador, si existe.',[{text:'Seguir editando',style:'cancel'},{text:'Descartar',style:'destructive',onPress:()=>{setDraft(null);setMessage('');jump()}}]);
 return <View onLayout={e=>{layoutY.current=e.nativeEvent.layout.y}} style={{gap:13}}>
  <Panel p={p} style={{gap:12,borderColor:p.gold,overflow:'hidden'}}>
   <LinearGradient pointerEvents="none" colors={[p.active,p.surface]} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>
   <Row style={{gap:12}}>
    <View style={{backgroundColor:p.surface,borderColor:p.gold,borderWidth:1,borderRadius:16,width:54,height:54,alignItems:'center',justifyContent:'center'}}><RefIcon name="grid" color={p.gold} size={27}/></View>
    <View style={{flex:1,gap:4}}><RText p={p} style={{fontWeight:'800',fontSize:23}}>{workspace.profile?.name||'SaleGo Empresas'}</RText><Hint p={p}>{workspace.profile?workspace.profile.category+' · '+workspace.profile.commune:'Tu espacio comercial'}</Hint></View>
   </Row>
   {!firstUse&&<Hint p={p}>Borradores en este teléfono · sin cobros activos</Hint>}
  </Panel>
  <Segments p={p} value={section} options={[{id:'overview',label:'Resumen'},{id:'promotions',label:'Promociones'},...(store?[]:[{id:'plans',label:'Planes'}])]} onChange={v=>{if(v!==section)navigate(v as Section)}}/>
  {!!message&&!draft&&!editingProfile&&<Panel p={p} style={{gap:4}}><RText p={p}>{message}</RText></Panel>}
  {section==='overview'&&<>
   {firstUse&&!editingProfile&&<Panel p={p} style={{gap:12,backgroundColor:p.active,borderColor:p.gold}}>
    <RText p={p} style={{fontSize:21,fontWeight:'800',letterSpacing:-.5,lineHeight:27}}>Publica tu primer descuento gratis por 90 días</RText>
    <RText p={p} style={{fontSize:13.5,lineHeight:20}}>Llega a personas que buscan dónde ahorrar. Tú eliges la oferta, las fechas y las condiciones.</RText>
    <RButton p={p} primary title="Crear promoción" icon="ranking" onPress={()=>startDraft()}/>
    <Hint p={p}>Para los primeros 10 comercios aprobados por SaleGo. Después, 30% de descuento en tu plan. Primero guardas un borrador y luego lo envías a revisión. No se cobra nada.</Hint>
   </Panel>}
   {!firstUse&&<>
   <Panel p={p}>
    <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>Gestión de promociones</Head><Hint p={p}>{stats.total} de {businessCore.LIMIT} borradores locales</Hint></View><RefIcon name="ranking" color={p.gold} size={26}/></Row>
    <Row style={{alignItems:'stretch',gap:8}}><Metric p={p} label="En preparación" value={stats.draft} onPress={()=>navigate('promotions','draft')}/><Metric p={p} label="Listos para enviar" value={stats.ready} onPress={()=>navigate('promotions','ready')}/><Metric p={p} label="Archivados" value={stats.archived} onPress={()=>navigate('promotions','archived')}/></Row>
    <RButton p={p} primary title="Crear promoción" icon="ranking" onPress={()=>{if(editingProfile){Alert.alert('Guarda o cancela tu perfil antes de crear una promoción.');return}startDraft()}}/>
    <Hint p={p}>Los valores corresponden a tus borradores guardados, no a promociones publicadas. Revisa el estado de tus envíos en Promociones.</Hint>
   </Panel>
   <Panel p={p} style={{gap:10}}>
    <Head p={p}>Calendario comercial</Head>
    <Row style={{alignItems:'stretch',gap:8}}><View style={{flex:1,gap:4}}><Hint p={p}>Próximas</Hint><Head p={p}>{stats.upcoming}</Head></View><View style={{flex:1,gap:4}}><Hint p={p}>En fecha</Hint><Head p={p}>{stats.current}</Head></View><View style={{flex:1,gap:4}}><Hint p={p}>Vencidas</Hint><Head p={p}>{stats.expired}</Head></View></Row>
    <Hint p={p}>Vencimientos en los próximos 7 días: {stats.expiring.length}. No implica vigencia comercial real.</Hint>
    {stats.expiring.slice(0,3).map(item=><NavigationRow key={item.id} p={p} icon="bell" title={item.title} subtitle={'Termina el '+dateLabel(item.end)} onPress={()=>{if(editingProfile){Alert.alert('Guarda o cancela tu perfil.');return}enterDraft(item)}}/>)}
    {stats.expiring.length>3&&<RButton p={p} title="Ver todas las promociones" onPress={()=>navigate('promotions')}/>}
   </Panel>
   </>}
   <Panel p={p}>
    <Head p={p}>Perfil comercial</Head>
    {editingProfile?<View style={{gap:10}}>
     <Input p={p} label="Nombre comercial" value={profile.name} maxLength={80} onChange={name=>setProfile(v=>({...v,name}))}/>
     <Input p={p} label="Rubro" value={profile.category} maxLength={60} onChange={category=>setProfile(v=>({...v,category}))}/>
     <Input p={p} label="Comuna o ciudad" value={profile.commune} maxLength={80} onChange={commune=>setProfile(v=>({...v,commune}))}/>
     <Hint p={p}>Usa datos comerciales públicos. No incluyas RUT, datos de clientes, credenciales ni datos bancarios.</Hint>
     {!!message&&<RText p={p} style={{fontWeight:'700',color:p.gold}}>{message}</RText>}
     <RButton p={p} title="Guardar perfil" primary onPress={saveProfile}/>
     <RButton p={p} title="Cancelar" onPress={()=>{setEditingProfile(false);setMessage('')}}/>
    </View>:<><Hint p={p}>{workspace.profile?workspace.profile.name+' · '+workspace.profile.commune:'Completa los datos básicos de tu comercio.'}</Hint><RButton p={p} title={workspace.profile?'Editar perfil comercial':'Crear perfil local'} onPress={editProfile}/></>}
   </Panel>
   {!store&&<><Panel p={p}>
    <Row style={{justifyContent:'space-between'}}><View style={{flex:1,gap:4}}><Head p={p}>Suscripción</Head><RText p={p} style={{fontWeight:'800',color:p.gold}}>{demo?demo.name:'Sin plan vinculado'}</RText><Hint p={p}>{demo?(subs?.demoStatus==='expired'?'Simulación finalizada':'Simulación local'):'Cobros desactivados'}</Hint></View><RefIcon name="card" color={p.gold} size={27}/></Row>
    <RButton p={p} title="Ver planes y precios" onPress={()=>navigate('plans')}/>
   </Panel>
   <Panel p={p}><Head p={p}>Rendimiento comercial</Head><Hint p={p}>Ventas, impresiones y canjes aún no están conectados al panel móvil. Consulta estadísticas reales únicamente en el portal privado, si tienes permisos.</Hint><RButton p={p} title="Abrir estadísticas del portal" icon="arrow" onPress={goPortal}/></Panel></>}
  </>}
  {section==='promotions'&&<>
   {draft?<Panel p={p}>
    <Head p={p}>{workspace.drafts.some(item=>item.id===draft.id)?'Editar promoción':'Nueva promoción'}</Head>
    <Hint p={p}>Completa los datos y revisa cómo se verá la ficha. Guardar no la publica: después puedes enviarla a revisión.</Hint>
    <Input p={p} label="Nombre de la promoción" value={draft.title} maxLength={80} onChange={title=>setDraft(v=>v&&({...v,title}))}/>
    <Input p={p} label="Descuento u oferta" placeholder="20% de descuento" value={draft.offer} maxLength={80} onChange={offer=>setDraft(v=>v&&({...v,offer}))}/>
    <DateField p={p} label="Inicio" value={draft.start} today={today} onChange={start=>setDraft(v=>v&&({...v,start}))}/>
    <DateField p={p} label="Término" value={draft.end} today={today} min={draft.start||today} onChange={end=>setDraft(v=>v&&({...v,end}))}/>
    <Input p={p} label="Condiciones, restricciones y topes" value={draft.terms} maxLength={650} onChange={terms=>setDraft(v=>v&&({...v,terms}))}/>
    <PromotionPreview p={p} item={draft} profile={workspace.profile} today={today}/>
    {!!message&&<RText p={p} style={{fontWeight:'700',color:p.gold}}>{message}</RText>}
    <RButton p={p} title="Guardar borrador" primary onPress={saveDraft}/>
    <RButton p={p} title="Cancelar" onPress={cancelDraft}/>
   </Panel>:<>
    <PublishPanel p={p} today={today} publisher={publisher} profile={authProfile} business={workspace.profile}/>
    <Panel p={p}>
     <Head p={p}>Mis borradores</Head>
     <RButton p={p} title="Crear promoción" primary onPress={()=>startDraft()}/>
     <Input p={p} label="Buscar promoción" value={query} onChange={v=>{setQuery(v);setPreview(null)}} placeholder="Nombre, oferta o condición" maxLength={100}/>
     <Segments p={p} value={filter} options={[{id:'all',label:'Todas'},{id:'draft',label:'Prep.'},{id:'ready',label:'Listas'},{id:'archived',label:'Archivo'}]} onChange={v=>{setFilter(v as Filter);setPreview(null)}}/>
     <Hint p={p}>{items.length} resultados · guardados en este teléfono</Hint>
    </Panel>
    {items.length===0&&<Panel p={p}><Head p={p}>No hay promociones aquí</Head><Hint p={p}>{stats.total?'Cambia el filtro o la búsqueda.':'Crea un borrador para comenzar.'}</Hint>{stats.total>0&&<RButton p={p} title="Ver todas" onPress={()=>{setQuery('');setFilter('all')}}/>}</Panel>}
    {items.map(item=>{
     const stage=businessCore.stage(item,today),date=businessCore.windowState(item,today);
     return <Panel p={p} key={item.id} style={{gap:10,borderColor:stage==='ready'?p.gold:p.line}}>
      <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Hint p={p}>{stageLabel(stage)} · {date==='expired'?'Vencida':date==='upcoming'?'Próxima':'En fecha'}</Hint><RefIcon name={stage==='ready'?'check':'ranking'} color={p.gold} size={19}/></Row>
      <Head p={p}>{item.title}</Head><RText p={p} style={{color:p.gold,fontWeight:'800',fontSize:21}}>{item.offer}</RText><Hint p={p}>{dateLabel(item.start)} – {dateLabel(item.end)}</Hint>
      {preview?.id===item.id&&<PromotionPreview p={p} item={item} profile={workspace.profile} today={today}/>}
      <Row><RButton p={p} title={preview?.id===item.id?'Cerrar vista':'Vista previa'} style={{flex:1}} onPress={()=>setPreview(v=>v?.id===item.id?null:item)}/>{stage!=='archived'&&<RButton p={p} title="Editar" style={{flex:1}} onPress={()=>enterDraft(item)}/>}</Row>
      {stage==='archived'?<RButton p={p} title="Recuperar borrador" primary onPress={()=>move(item,'draft')}/>:<>
       {stage==='draft'&&date!=='expired'&&<RButton p={p} title="Marcar listo para enviar" primary onPress={()=>move(item,'ready')}/>}
       {stage==='ready'&&<>{publisher.state?.company&&!publisher.state.suspended?<RButton p={p} title={publisher.busy?'Un momento…':'Enviar a revisión'} primary onPress={()=>publisher.send(item)}/>:<Hint p={p}>{publisher.signedIn?'Completa los datos de la empresa en «Publicación en SaleGo», arriba, para enviarlo.':'Inicia sesión para enviarlo a revisión.'}</Hint>}<RButton p={p} title="Volver a preparación" onPress={()=>move(item,'draft')}/></>}
       <RButton p={p} title="Archivar" onPress={()=>move(item,'archived')}/>
      </>}
      <Row><RButton p={p} title="Duplicar" style={{flex:1}} onPress={()=>startDraft(item)}/><RButton p={p} title="Compartir texto" style={{flex:1}} onPress={()=>shareDraft(item)}/></Row>
      <Pressable accessibilityRole="button" onPress={()=>Alert.alert('Eliminar borrador','Se eliminará este borrador de este dispositivo. Esta acción no se puede deshacer.',[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>{update(v=>businessCore.removeDraft(v,item.id));setPreview(null);setMessage('Borrador eliminado.');jump()}}])} style={{minHeight:44,alignItems:'center',justifyContent:'center'}}><Hint p={p}>Eliminar borrador</Hint></Pressable>
     </Panel>;
    })}
   </>}
  </>}
  {!store&&section==='plans'&&<SubscriptionPanel p={p} today={today} subscriptions={subscriptions} update={updateSubscriptions} openWeb={openWeb} audience="negocios"/>}
  {!store&&<Panel p={p} style={{gap:9}}>
   <Head p={p}>Portal SaleGo Empresas</Head><Hint p={p}>El portal web usa una cuenta aparte. Las promociones que envías desde la app se siguen aquí, en Promociones.</Hint>
   <RButton p={p} title="Abrir portal privado" onPress={goPortal} icon="arrow"/>
  </Panel>}
 </View>;
}
