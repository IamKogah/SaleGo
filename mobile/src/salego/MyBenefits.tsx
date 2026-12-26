import React,{useMemo,useState} from 'react';
import {Linking,View} from 'react-native';
import {Alert} from './alert';
import {Grid} from './layout';
import {core,Benefit} from './types';
import {programs,programCampaigns,publishedConvenios,WalletCard,CampaignNotice,ProgramConvenio} from './wallet-types';
import {myBenefits,MyKind,MemberItem} from './my-benefits-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,Input,Choice,Segments} from './ReferenceUI';
import MemberBenefitCard from './MemberBenefitCard';
import {experience} from './experience-types';

type Props={initialQuery?:string;goAgenda:()=>void;p:Palette;day:string;rows:Benefit[];banks:string[];cards:WalletCard[];selectedPrograms:string[];renderCoupon:(o:Benefit)=>React.ReactNode;goWallet:()=>void;memberSaved:string[];toggleMember:(id:string)=>void};
const openOfficial=(url:string)=>{if(core.safeURL(url))Linking.openURL(url).catch(()=>Alert.alert('No se pudo abrir el enlace'));};

export default function MyBenefits({initialQuery,goAgenda,p,day,rows,banks,cards,selectedPrograms,renderCoupon,goWallet,memberSaved,toggleMember}:Props){
 const [kind,setKind]=useState<MyKind>('all'),[category,setCategory]=useState(''),[query,setQuery]=useState(initialQuery||''),[limit,setLimit]=useState(12);
 const [sectionLimits,setSectionLimits]=useState<Record<string,number>>({});
 const view=useMemo(()=>myBenefits(rows,programs,programCampaigns,publishedConvenios,banks,cards,selectedPrograms,day,{kind,category,query}),[rows,banks,cards,selectedPrograms,day,kind,category,query]);
 const changeKind=(next:MyKind)=>{setKind(next);setCategory('');setLimit(12);setSectionLimits({})};
 const reset=()=>{setKind('all');setCategory('');setQuery('');setLimit(12);setSectionLimits({})};
 const sections:{label:string;items:MemberItem<CampaignNotice|ProgramConvenio>[]}[]=[
  {label:'Campañas con fecha',items:view.dated},
  {label:'Convenios publicados · vigencia sin confirmar',items:view.undated},
  {label:'Ventajas de servicio con fecha',items:view.datedServices},
  {label:'Ventajas de servicio · vigencia sin confirmar',items:view.services},
 ];
 return <>
  <Panel p={p}>
   <Row style={{justifyContent:'space-between',alignItems:'flex-start'}}>
    <View style={{flex:1,gap:4}}><RText p={p} style={{fontSize:28,fontWeight:'800',color:p.gold}}>{view.total}</RText><Hint p={p}>Fichas de tus bancos y membresías</Hint></View>
    <RButton p={p} title="Editar billetera" icon="card" onPress={goWallet}/>
   </Row>
   <Hint p={p}>{view.bankCount} {view.bankCount===1?'banco':'bancos'} · {view.programCount} {view.programCount===1?'membresía':'membresías'} guardadas</Hint>
   <Hint p={p}>Basadas en lo que declaraste en tu billetera. No confirman elegibilidad, vigencia de convenios sin fecha, ni disponibilidad de cupos.</Hint>
   {view.bankCount>0&&<RButton p={p} title="Agenda de mis bancos" icon="calendar" onPress={goAgenda}/>}
  </Panel>
  {!view.bankCount&&!view.programCount?<Panel p={p}><Head p={p}>Arma tu billetera</Head><Hint p={p}>Guarda tus bancos, tarjetas vecinales o compañías para encontrar sus beneficios en un solo lugar.</Hint><RButton p={p} title="Agregar tarjetas y membresías" primary onPress={goWallet}/></Panel>:<>
   <Panel p={p}>
    <Segments p={p} value={kind} options={[{id:'all',label:'Todos'},{id:'bank',label:'Bancos '+view.counts.bank},{id:'municipal',label:'Vecinales '+view.counts.municipal},{id:'telefonia',label:'Telecom '+view.counts.telefonia}]} onChange={v=>changeKind(v as MyKind)}/>
    <Input p={p} value={query} placeholder="Buscar en mis beneficios" onChange={value=>{setQuery(value);setLimit(12);setSectionLimits({})}}/>
    {view.categories.length>0&&<Choice p={p} label="Categoría" options={[{id:'',label:'Todas'},...view.categories.map(c=>({id:c,label:c}))]} value={category} onChange={value=>{setCategory(value);setLimit(12);setSectionLimits({})}}/>}
    <Hint p={p}>{view.count} fichas encontradas</Hint>
    {(!!query||!!category||kind!=='all')&&<RButton p={p} title="Limpiar filtros" onPress={reset}/>}
   </Panel>
   {view.bankRows.length>0&&<><Head p={p}>Descuentos bancarios</Head><Grid>{view.bankRows.slice(0,limit).map(renderCoupon)}</Grid>{view.bankRows.length>limit&&<RButton p={p} title="Mostrar más descuentos" onPress={()=>setLimit(v=>v+15)}/>}</>}
   {sections.map(({label,items})=>items.length>0?<View key={label} style={{gap:10}}><Head p={p}>{label}</Head>{items.slice(0,sectionLimits[label]||6).map(row=>{const key=experience.memberKey(row.program.id,row.item.id);return <MemberBenefitCard key={key} p={p} day={day} program={row.program} item={row.item} saved={memberSaved.includes(key)} onSave={()=>toggleMember(key)}/>})}{items.length>(sectionLimits[label]||6)&&<RButton p={p} title={'Mostrar más ('+items.length+')'} onPress={()=>setSectionLimits(v=>({...v,[label]:(v[label]||6)+6}))}/>}</View>:null)}
   {!view.count&&<Panel p={p}><Head p={p}>Sin fichas para mostrar</Head><Hint p={p}>{query||category?'Prueba otros filtros.':'No hay fichas recientes para esta selección. Consulta el portal del proveedor.'}</Hint>{(!!query||!!category)&&<RButton p={p} title="Limpiar filtros" onPress={reset}/>}</Panel>}
   {!query&&!category&&view.emptyPrograms.length>0&&<Panel p={p}><Head p={p}>Otros programas guardados</Head><Hint p={p}>Sin fichas recientes en este momento. Puedes consultar sus portales.</Hint>{view.emptyPrograms.map(program=><RButton p={p} key={program.id} title={program.name+' · fuente oficial'} onPress={()=>openOfficial(program.url)}/>)}</Panel>}
  </>}
 </>;
}
