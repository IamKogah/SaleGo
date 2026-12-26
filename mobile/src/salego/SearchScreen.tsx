import React,{useMemo,useState} from 'react';
import {Pressable,TextInput,View} from 'react-native';
import {Alert} from './alert';
import {core,Benefit} from './types';
import {Program,WalletCard,programs,programCampaigns,publishedConvenios} from './wallet-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon,Segments,NavigationRow,ui} from './ReferenceUI';
import {searchCore,SearchHistory,SearchScope,SearchMember} from './search-types';
import MemberBenefitCard from './MemberBenefitCard';

type Props={p:Palette;today:string;rows:Benefit[];banks:string[];cards:WalletCard[];selected:string[];memberSaved:string[];toggleMember:(key:string)=>void;query:string;setQuery:(v:string)=>void;scope:SearchScope;setScope:(v:SearchScope)=>void;mine:boolean;setMine:(v:boolean)=>void;history:SearchHistory;canStore:boolean;onHistory:(enabled:boolean)=>void;onClearHistory:()=>void;onRecordQuery:(q:string)=>void;onProgram:(p:Program)=>void;renderCoupon:(o:Benefit)=>React.ReactNode;compareIds:string[];onCompare:()=>void;onToggleCompare:(id:string)=>void;onWallet:()=>void};
const categorySuggestions=['Súper','Farmacias','Combustible','Gastronomía'];
export default function SearchScreen({p,today,rows,banks,cards,selected,memberSaved,toggleMember,query,setQuery,scope,setScope,mine,setMine,history,canStore,onHistory,onClearHistory,onRecordQuery,onProgram,renderCoupon,compareIds,onCompare,onToggleCompare,onWallet}:Props){
 const [compareMode,setCompareMode]=useState(false),[limits,setLimits]=useState<Record<string,number>>({});
 const results=useMemo(()=>searchCore.searchCatalog({rows,programs,campaigns:programCampaigns,convenios:publishedConvenios,banks,cards,selected,today,query,mine}),[rows,banks,cards,selected,today,query,mine]);
 const recent=useMemo(()=>searchCore.recentViews(history,rows,today),[history,rows,today]);
 const change=(v:string)=>{setQuery(v);setLimits({})};
 const displayPrograms=results.programs.filter(x=>scope==='all'||scope===x.program.kind);
 const bank=scope==='all'||scope==='bank'?results.bank:[];
 const municipal=scope==='all'||scope==='municipal'?results.municipal:[];
 const telecom=scope==='all'||scope==='telefonia'?results.telefonia:[];
 const conditional=scope==='all'?results.conditional:[];
 const shown=bank.length+municipal.length+telecom.length+displayPrograms.length+conditional.length;
 const record=()=>{if(shown&&query.trim())onRecordQuery(query)};
 const more=(key:string)=>setLimits(v=>({...v,[key]:(v[key]||6)+6}));
 const programResults=()=>displayPrograms.length>0?<Panel p={p} style={{gap:8}}>
  <Head p={p}>Programas y membresías ({displayPrograms.length})</Head>
  {displayPrograms.slice(0,limits.programs||6).map(({program,saved})=><NavigationRow key={program.id} p={p} icon={program.kind==='municipal'?'benefits':'card'} title={program.name+' · '+program.program} subtitle={[program.region,saved?'En tu billetera':'Consultar programa',program.status==='unconfirmed'?'Portal por confirmar':'Directorio de referencia'].filter(Boolean).join(' · ')} onPress={()=>{record();onProgram(program)}}/>)}
  {displayPrograms.length>(limits.programs||6)&&<RButton p={p} title="Mostrar más programas" onPress={()=>more('programs')}/>}
 </Panel>:null;
 const memberSection=(title:string,list:SearchMember[],key:string)=>list.length>0?<View style={{gap:9}}>
  <Head p={p}>{title} ({list.length})</Head>
  <Hint p={p}>Son campañas y convenios con requisitos propios; no confirman acceso ni vigencia de convenios sin fecha.</Hint>
  {list.slice(0,limits[key]||6).map(x=><MemberBenefitCard key={x.key} p={p} day={today} program={x.program} item={x.item} saved={memberSaved.includes(x.key)} onSave={()=>{record();toggleMember(x.key)}} onInspect={record}/>)}
  {list.length>(limits[key]||6)&&<RButton p={p} title="Mostrar más" onPress={()=>more(key)}/>}
 </View>:null;
 return <>
  <Panel p={p} style={{gap:10}}>
   <View style={[ui.input,{borderColor:p.line,backgroundColor:p.input,flexDirection:'row',alignItems:'center',gap:8}]}>
    <RefIcon name="search" size={20} color={p.muted}/>
    <TextInput accessibilityLabel="Buscar en SaleGo" value={query} onChangeText={change} onSubmitEditing={record} returnKeyType="search" placeholder="Comercio, banco, comuna o compañía" placeholderTextColor={p.muted} maxLength={100} autoCorrect={false} style={{flex:1,minWidth:0,color:p.ink,fontSize:14,paddingVertical:3}}/>
    {!!query&&<Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={()=>change('')} style={{minWidth:32,minHeight:36,alignItems:'center',justifyContent:'center'}}><RText p={p} style={{fontSize:24,color:p.muted}}>×</RText></Pressable>}
   </View>
   <Segments p={p} value={scope} options={[{id:'all',label:'Todos'},{id:'bank',label:'Bancos'},{id:'municipal',label:'Vecinales'},{id:'telefonia',label:'Telefonía'}]} onChange={v=>{setScope(v as SearchScope);setLimits({})}}/>
   <Row style={{flexWrap:'wrap',justifyContent:'space-between'}}><RButton p={p} title="Solo mi billetera" active={mine} icon="card" onPress={()=>{setMine(!mine);setLimits({})}}/><RButton p={p} title={'Comparador ('+compareIds.length+'/3)'} icon="grid" onPress={onCompare}/></Row>
   {mine&&!banks.length&&!selected.length&&<RButton p={p} title="Configurar mi billetera" onPress={onWallet}/>}
  </Panel>
  {!query.trim()?<>
   <Panel p={p}><Head p={p}>Explora por rubro</Head><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{categorySuggestions.map(x=><RButton key={x} p={p} title={x} onPress={()=>change(x)}/>)}</View><Hint p={p}>También puedes buscar por banco, comercio, comuna o compañía.</Hint></Panel>
   <Panel p={p}><Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>Historial local</Head>{canStore&&<RButton p={p} active={history.enabled} title={history.enabled?'Desactivar y borrar':'Activar historial'} onPress={()=>history.enabled?Alert.alert('Desactivar historial','Se borrarán las búsquedas y fichas bancarias vistas en este dispositivo.',[{text:'Cancelar',style:'cancel'},{text:'Desactivar',style:'destructive',onPress:()=>onHistory(false)}]):onHistory(true)}/>}</Row>
    <Hint p={p}>Opcional. Solo guarda búsquedas seleccionadas o confirmadas y fichas bancarias vistas en este dispositivo; no se envía a SaleGo ni a terceros.</Hint>
    {!canStore&&<Hint p={p}>El almacenamiento local no está disponible.</Hint>}
    {history.enabled&&<>{history.queries.length?<>
     <Head p={p}>Búsquedas recientes</Head>
     {history.queries.map(q=><NavigationRow key={core.norm(q)} p={p} icon="search" title={q} onPress={()=>change(q)}/>)}
    </>:<Hint p={p}>Aún no hay búsquedas recientes.</Hint>}{(history.queries.length>0||history.views.length>0)&&<RButton p={p} title="Borrar historial" onPress={()=>Alert.alert('Borrar historial','No elimina favoritos, billetera ni compras.',[{text:'Cancelar',style:'cancel'},{text:'Borrar',style:'destructive',onPress:onClearHistory}])}/>}</>}
   </Panel>
   {history.enabled&&recent.length>0&&<View style={{gap:9}}><Head p={p}>Fichas bancarias vistas recientemente</Head><Hint p={p}>Solo se muestran fichas que aún cuentan con revisión reciente.</Hint>{recent.map(renderCoupon)}</View>}
  </>:<>
   <Row style={{justifyContent:'space-between',gap:8,flexWrap:'wrap'}}><Head p={p}>Resultados</Head><Hint p={p}>{shown} fichas y programas</Hint></Row>
   {programResults()}
   {bank.length>0&&<View style={{gap:8}}>
    <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>Descuentos bancarios ({bank.length})</Head><RButton p={p} title={compareMode?'Terminar selección':'Seleccionar para comparar'} active={compareMode} icon="grid" onPress={()=>setCompareMode(v=>!v)}/></Row>
    {bank.slice(0,limits.bank||6).map(o=><View key={o.id} style={{gap:5}}>{renderCoupon(o)}{compareMode&&<RButton p={p} title={compareIds.includes(o.id)?'Quitar de comparación':'Añadir a comparación'} active={compareIds.includes(o.id)} onPress={()=>{record();onToggleCompare(o.id)}}/>}</View>)}
    {bank.length>(limits.bank||6)&&<RButton p={p} title="Mostrar más descuentos" onPress={()=>more('bank')}/>}
   </View>}
   {memberSection('Tarjetas vecinales',municipal,'municipal')}
   {memberSection('Telecomunicaciones',telecom,'telefonia')}
   {conditional.length>0&&<View style={{gap:9}}><Head p={p}>Campañas con requisitos ({conditional.length})</Head><Hint p={p}>No forman parte del calendario bancario ni acreditan elegibilidad.</Hint>{conditional.slice(0,limits.conditional||6).map(x=><MemberBenefitCard key={x.id} p={p} day={today} item={x} onInspect={record}/>)}{conditional.length>(limits.conditional||6)&&<RButton p={p} title="Mostrar más" onPress={()=>more('conditional')}/>}</View>}
   {!shown&&<Panel p={p}><Head p={p}>No encontramos coincidencias</Head><Hint p={p}>Prueba otro comercio o rubro; los beneficios sin revisión reciente no aparecen.</Hint>{(mine||scope!=='all')&&<RButton p={p} title="Buscar en todos" onPress={()=>{setMine(false);setScope('all');setLimits({})}}/>}<RButton p={p} title="Cambiar búsqueda" onPress={()=>change('')}/></Panel>}
  </>}
  <Hint p={p}>SaleGo no confirma stock, cupos, planes, tarjeta ni elegibilidad personal. Consulta la fuente oficial antes de comprar.</Hint>
 </>;
}
