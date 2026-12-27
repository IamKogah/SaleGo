import React,{useMemo,useState} from 'react';
import {View} from './drawn';

import {Alert} from './alert';
import {core,Benefit} from './types';
import {Program,WalletCard,programs,programCampaigns,publishedConvenios} from './wallet-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,Segments,NavigationRow,SearchField,Empty,ListRow} from './ReferenceUI';
import {Columns,Grid} from './layout';
import {searchCore,SearchHistory,SearchScope,SearchMember} from './search-types';
import {copy} from './copy-types';
import MemberBenefitCard from './MemberBenefitCard';

type Props={onFollow?:()=>void;p:Palette;today:string;rows:Benefit[];banks:string[];cards:WalletCard[];selected:string[];memberSaved:string[];toggleMember:(key:string)=>void;query:string;setQuery:(v:string)=>void;scope:SearchScope;setScope:(v:SearchScope)=>void;mine:boolean;setMine:(v:boolean)=>void;history:SearchHistory;canStore:boolean;onHistory:(enabled:boolean)=>void;onClearHistory:()=>void;onRecordQuery:(q:string)=>void;onProgram:(p:Program)=>void;renderCoupon:(o:Benefit)=>React.ReactNode;compareIds:string[];onCompare:()=>void;onToggleCompare:(id:string)=>void;onWallet:()=>void};
const categorySuggestions=['Súper','Farmacias','Combustible','Gastronomía'];
export default function SearchScreen({onFollow,p,today,rows,banks,cards,selected,memberSaved,toggleMember,query,setQuery,scope,setScope,mine,setMine,history,canStore,onHistory,onClearHistory,onRecordQuery,onProgram,renderCoupon,compareIds,onCompare,onToggleCompare,onWallet}:Props){
 const [compareMode,setCompareMode]=useState(false),[limits,setLimits]=useState<Record<string,number>>({});
 const results=useMemo(()=>searchCore.searchCatalog({rows,programs,campaigns:programCampaigns,convenios:publishedConvenios,banks,cards,selected,today,query,mine}),[rows,banks,cards,selected,today,query,mine]);
 const recent=useMemo(()=>searchCore.recentViews(history,rows,today),[history,rows,today]);
 const change=(v:string)=>{setQuery(v);setLimits({});setOthers(false)};
 const displayPrograms=results.programs.filter(x=>scope==='all'||scope===x.program.kind);
 const bank=scope==='all'||scope==='bank'?results.bank:[];
 const municipal=scope==='all'||scope==='municipal'?results.municipal:[];
 const telecom=scope==='all'||scope==='telefonia'?results.telefonia:[];
 // Con tarjetas guardadas se muestra primero lo propio; lo de otras comunas queda a un toque.
 const [others,setOthers]=useState(false);
 const own=(list:SearchMember[])=>list.filter(x=>x.saved),rest=(list:SearchMember[])=>list.filter(x=>!x.saved);
 const step=scope==='all'?3:6;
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
  <Grid>{list.slice(0,limits[key]||step).map(x=><MemberBenefitCard key={x.key} p={p} day={today} program={x.program} item={x.item} saved={memberSaved.includes(x.key)} onSave={()=>{record();toggleMember(x.key)}} onInspect={record}/>)}</Grid>
  {list.length>(limits[key]||step)&&<RButton p={p} title="Mostrar más" onPress={()=>more(key)}/>}
 </View>:null;
 return <>
  <SearchField p={p} label="Buscar en SaleGo" placeholder="Comercio, banco, comuna o compañía" value={query} onChange={change} onSubmit={record}/>
  {!!query.trim()&&<>
   <Segments p={p} value={scope} options={[{id:'all',label:'Todos'},{id:'bank',label:'Bancos'},{id:'municipal',label:'Vecinales'},{id:'telefonia',label:'Telefonía'}]} onChange={v=>{setScope(v as SearchScope);setLimits({})}}/>
   <Row style={{flexWrap:'wrap'}}><RButton p={p} title="Solo mi billetera" active={mine} icon="card" onPress={()=>{setMine(!mine);setLimits({})}}/>{compareIds.length>0&&<RButton p={p} title={'Comparador ('+compareIds.length+'/3)'} icon="grid" onPress={onCompare}/>}</Row>
   {mine&&!banks.length&&!selected.length&&<RButton p={p} title="Configurar mi billetera" onPress={onWallet}/>}
  </>}
  {!query.trim()?<Columns left={<>
   {history.enabled&&history.queries.length>0&&<Panel p={p} style={{gap:0,paddingVertical:3}}>{history.queries.map((q,n)=><ListRow key={core.norm(q)} p={p} first={!n} icon="search" title={q} onPress={()=>change(q)}/>)}</Panel>}
   <View style={{gap:9}}><Head p={p}>Ideas para buscar</Head><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{[...categorySuggestions,...banks.slice(0,3)].map(x=><RButton key={x} p={p} title={x} onPress={()=>change(x)}/>)}</View></View>
   {history.enabled&&recent.length>0&&<View style={{gap:9}}><Head p={p}>Vistos hace poco</Head><Grid cols={1}>{recent.map(renderCoupon)}</Grid></View>}
   </>} right={<>
   <Panel p={p} style={{gap:0,paddingVertical:3}}>
    {!!onFollow&&<ListRow p={p} first icon="store" title="Comercios seguidos" onPress={onFollow}/>}
    <ListRow p={p} first={!onFollow} icon="grid" title="Comparador" detail={compareIds.length?compareIds.length+' de 3':''} onPress={onCompare}/>
    {canStore&&<ListRow p={p} icon="settings" title="Guardar mis búsquedas" detail={history.enabled?'Activado':'Desactivado'} onPress={()=>history.enabled?Alert.alert('Dejar de guardar búsquedas','Se borran las búsquedas y los descuentos vistos en este dispositivo.',[{text:'Cancelar',style:'cancel'},{text:'Desactivar',style:'destructive',onPress:()=>onHistory(false)}]):onHistory(true)}/>}
    {history.enabled&&(history.queries.length>0||history.views.length>0)&&<ListRow p={p} icon="trash" title="Borrar historial" onPress={()=>Alert.alert('Borrar historial','No elimina favoritos, billetera ni compras.',[{text:'Cancelar',style:'cancel'},{text:'Borrar',style:'destructive',onPress:onClearHistory}])}/>}
   </Panel>
   {canStore&&<Hint p={p}>Tus búsquedas se guardan solo si lo activas y quedan en este dispositivo.</Hint>}
  </>}/>:<>
   {shown>0&&<Hint p={p}>{copy.plural(shown,'resultado','resultados')}</Hint>}
   {programResults()}
   {bank.length>0&&<View style={{gap:8}}>
    <Row style={{justifyContent:'space-between',flexWrap:'wrap'}}><Head p={p}>De bancos ({bank.length})</Head><RButton p={p} title={compareMode?'Listo':'Comparar'} active={compareMode} icon="grid" onPress={()=>setCompareMode(v=>!v)}/></Row>
    <Grid>{bank.slice(0,limits.bank||6).map(o=><View key={o.id} style={{gap:5}}>{renderCoupon(o)}{compareMode&&<RButton p={p} title={compareIds.includes(o.id)?'Quitar de comparación':'Añadir a comparación'} active={compareIds.includes(o.id)} onPress={()=>{record();onToggleCompare(o.id)}}/>}</View>)}</Grid>
    {bank.length>(limits.bank||6)&&<RButton p={p} title="Mostrar más descuentos" onPress={()=>more('bank')}/>}
   </View>}
   {memberSection('De tu comuna',own(municipal),'municipal')}
   {memberSection('De tu compañía',own(telecom),'telefonia')}
   {rest(municipal).length+rest(telecom).length>0&&(others||!selected.length&&!bank.length||scope==='municipal'||scope==='telefonia'?<>
    {memberSection(selected.length?'En otras comunas':'En comunas',rest(municipal),'otherMunicipal')}
    {memberSection(selected.length?'En otras compañías':'En compañías',rest(telecom),'otherTelecom')}
   </>:<Panel p={p} style={{gap:0,paddingVertical:3}}><ListRow p={p} first icon="pin" title={selected.length?'En otras comunas y compañías':'En comunas y compañías'} detail={String(rest(municipal).length+rest(telecom).length)} onPress={()=>setOthers(true)}/></Panel>)}
   {conditional.length>0&&<View style={{gap:9}}><Head p={p}>Campañas con requisitos ({conditional.length})</Head><Hint p={p}>Revisa si cumples los requisitos de cada una.</Hint><Grid>{conditional.slice(0,limits.conditional||6).map(x=><MemberBenefitCard key={x.id} p={p} day={today} item={x} onInspect={record}/>)}</Grid>{conditional.length>(limits.conditional||6)&&<RButton p={p} title="Mostrar más" onPress={()=>more('conditional')}/>}</View>}
   {!shown&&<Empty p={p} icon="search" title="No encontramos resultados" text="Prueba con otro comercio o rubro. Solo mostramos beneficios revisados esta semana." action={mine||scope!=='all'?'Buscar en todos':'Borrar búsqueda'} onPress={()=>{if(mine||scope!=='all'){setMine(false);setScope('all');setLimits({})}else change('')}}/>}
  </>}
 </>;
}
