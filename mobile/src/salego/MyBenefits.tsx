import React,{useMemo,useState} from 'react';
import {View} from './drawn';
import {Linking} from 'react-native';

import {Alert} from './alert';
import {Grid,useCols,useWide,Strip} from './layout';
import {core,Benefit} from './types';
import {programs,programCampaigns,publishedConvenios,WalletCard,CampaignNotice,ProgramConvenio} from './wallet-types';
import {myBenefits,MyKind,MemberItem} from './my-benefits-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,Segments,Empty,SearchField,ListRow} from './ReferenceUI';
import MemberBenefitCard from './MemberBenefitCard';
import {discovery} from './discovery-types';
import {experience} from './experience-types';
import {copy} from './copy-types';

type Props={onJump:()=>void;initialQuery?:string;goAgenda:()=>void;p:Palette;day:string;rows:Benefit[];banks:string[];cards:WalletCard[];selectedPrograms:string[];renderCoupon:(o:Benefit)=>React.ReactNode;goWallet:()=>void;memberSaved:string[];toggleMember:(id:string)=>void};
const openOfficial=(url:string)=>{if(core.safeURL(url))Linking.openURL(url).catch(()=>Alert.alert('No se pudo abrir el enlace'));};

export default function MyBenefits({onJump,initialQuery,goAgenda,p,day,rows,banks,cards,selectedPrograms,renderCoupon,goWallet,memberSaved,toggleMember}:Props){
 const [kind,setKind]=useState<MyKind>('all'),[category,setCategory]=useState(''),[query,setQuery]=useState(initialQuery||''),[limit,setLimit]=useState(12);
 const [sectionLimits,setSectionLimits]=useState<Record<string,number>>({});
 const view=useMemo(()=>myBenefits(rows,programs,programCampaigns,publishedConvenios,banks,cards,selectedPrograms,day,{kind,category,query}),[rows,banks,cards,selectedPrograms,day,kind,category,query]);
 // Primero lo que se puede usar hoy, variando rubros. Al buscar se conserva el orden original.
 const bankRows=useMemo(()=>{const now=(o:Benefit)=>core.availability(o,day).today;return query.trim()?[...view.bankRows.filter(now),...view.bankRows.filter(o=>!now(o))]:discovery.showcase(view.bankRows,day)},[view,day,query]);
 const changeKind=(next:MyKind)=>{setKind(next);setCategory('');setLimit(12);setSectionLimits({})};
 const reset=()=>{setKind('all');setCategory('');setQuery('');setLimit(12);setSectionLimits({})};
 // Sin filtros ni búsqueda, «Todos» es un resumen: pocos de cada grupo y una puerta al resto.
 const kinds=(['bank','municipal','telefonia'] as const).filter(k=>view.counts[k]>0);
 const overview=kind==='all'&&!category&&!query.trim()&&kinds.length>1;
 const members=[...view.dated,...view.undated,...view.datedServices,...view.services];
 const groups=(['municipal','telefonia'] as const).map(k=>{const items=members.filter(x=>x.program.kind===k),names=[...new Set(items.map(x=>x.program.name))];return {kind:k,items,label:names.length===1?names[0]:k==='municipal'?'De tus comunas':'De tus compañías'}}).filter(g=>g.items.length>0);
 const wide=useWide(),cols=useCols(),few=wide?cols*2:4,fewMembers=wide?cols*2:3;
 const memberCard=(row:MemberItem<CampaignNotice|ProgramConvenio>)=>{const key=experience.memberKey(row.program.id,row.item.id);return <MemberBenefitCard key={key} p={p} day={day} program={row.program} item={row.item} saved={memberSaved.includes(key)} onSave={()=>toggleMember(key)}/>};
 const sections:{label:string;items:MemberItem<CampaignNotice|ProgramConvenio>[]}[]=[
  {label:'Con fecha de término',items:view.dated},
  {label:'Sin fecha publicada',items:view.undated},
  {label:'Ventajas del servicio con fecha',items:view.datedServices},
  {label:'Ventajas del servicio · vigencia sin confirmar',items:view.services},
 ];
 return <>
  {!view.bankCount&&!view.programCount?<Empty p={p} icon="benefits" title="Arma tu billetera" text="Guarda tus bancos, tu tarjeta vecinal o tu compañía y verás aquí todo lo que te corresponde." action="Ir a mi billetera" onPress={goWallet}/>:<>
   <SearchField p={p} label="Buscar en mis beneficios" placeholder="Buscar en mis beneficios" value={query} onChange={value=>{setQuery(value);setLimit(12);setSectionLimits({})}}/>
   {[view.counts.bank,view.counts.municipal,view.counts.telefonia].filter(Boolean).length>1&&<Segments p={p} value={kind} options={[{id:'all',label:'Todos'},{id:'bank',label:'Bancos'},{id:'municipal',label:'Vecinales'},{id:'telefonia',label:'Telefonía'}].filter(x=>x.id==='all'||view.counts[x.id as 'bank'|'municipal'|'telefonia']>0)} onChange={v=>changeKind(v as MyKind)}/>}
   {view.categories.length>1&&<Strip>{['',...view.categories].map(c=><RButton key={c} p={p} title={c||'Todos los rubros'} active={category===c} onPress={()=>{setCategory(c);setLimit(12);setSectionLimits({})}}/>)}</Strip>}
   {overview?<>
    {view.bankRows.length>0&&<View style={{gap:10}}><Head p={p}>De tus bancos</Head><Grid>{bankRows.slice(0,few).map(renderCoupon)}</Grid>{bankRows.length>few&&<RButton p={p} title={'Ver los '+bankRows.length} onPress={()=>{changeKind('bank');onJump()}}/>}</View>}
    {groups.map(g=><View key={g.kind} style={{gap:10}}><Head p={p}>{g.label}</Head><Grid>{g.items.slice(0,fewMembers).map(memberCard)}</Grid>{g.items.length>fewMembers&&<RButton p={p} title={'Ver los '+g.items.length} onPress={()=>{changeKind(g.kind);onJump()}}/>}</View>)}
   </>:<>
   <Row style={{justifyContent:'space-between',minHeight:34}}><Head p={p}>{copy.plural(view.count,'beneficio','beneficios')}</Head>{(!!query||!!category||kind!=='all')&&<RButton p={p} title="Limpiar" onPress={reset}/>}</Row>
   {view.bankRows.length>0&&<>{sections.some(s=>s.items.length>0)&&<Head p={p}>De tus bancos</Head>}<Grid>{bankRows.slice(0,limit).map(renderCoupon)}</Grid>{view.bankRows.length>limit&&<RButton p={p} title="Mostrar más descuentos" onPress={()=>setLimit(v=>v+15)}/>}</>}
   {sections.map(({label,items})=>items.length>0?<View key={label} style={{gap:10}}><Head p={p}>{label}</Head><Grid>{items.slice(0,sectionLimits[label]||6).map(memberCard)}</Grid>{items.length>(sectionLimits[label]||6)&&<RButton p={p} title={'Mostrar más ('+items.length+')'} onPress={()=>setSectionLimits(v=>({...v,[label]:(v[label]||6)+6}))}/>}</View>:null)}
   </>}
   {!view.count&&<Empty p={p} icon="search" title="No encontramos beneficios" text={query||category?'Prueba con otra palabra o quita los filtros.':'No hay beneficios revisados esta semana para lo que guardaste.'} action={query||category?'Quitar filtros':undefined} onPress={reset}/>}
   {!query&&!category&&view.emptyPrograms.length>0&&<Panel p={p}><Head p={p}>Otros programas guardados</Head><Hint p={p}>No tienen beneficios revisados esta semana. Puedes verlos en su sitio oficial.</Hint>{view.emptyPrograms.map(program=><RButton p={p} key={program.id} title={program.name+' · sitio oficial'} onPress={()=>openOfficial(program.url)}/>)}</Panel>}
   <Panel p={p} style={{gap:0,paddingVertical:3}}>{view.bankCount>0&&<ListRow p={p} first icon="calendar" title="Agenda de mis bancos" onPress={goAgenda}/>}<ListRow p={p} first={!view.bankCount} icon="card" title="Editar mi billetera" detail={copy.plural(view.bankCount+view.programCount,'guardado','guardados')} onPress={goWallet}/></Panel>
  </>}
 </>;
}
