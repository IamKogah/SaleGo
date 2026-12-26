import React,{useMemo,useState} from 'react';
import {Alert,Linking,View} from 'react-native';
import {core,Benefit} from './types';
import {programs,programCampaigns,publishedConvenios,ProgramOfferKind,WalletCard,CampaignNotice,ProgramConvenio} from './wallet-types';
import {myBenefits,MyKind,MemberItem} from './my-benefits-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,Input,Choice} from './ReferenceUI';

type Props={p:Palette;day:string;rows:Benefit[];banks:string[];cards:WalletCard[];selectedPrograms:string[];renderCoupon:(o:Benefit)=>React.ReactNode;goWallet:()=>void};
const dateLabel=(value:string)=>value.split('-').reverse().join('/');
const kindLabel=(kind?:ProgramOfferKind)=>kind==='included'?'Según plan contratado':kind==='paid-addon'?'Suscripción adicional de pago':kind==='referral'?'Programa de referidos':kind==='service'?'Ventaja de servicio':'Convenio comercial';
const openOfficial=(url:string)=>{if(core.safeURL(url))Linking.openURL(url).catch(()=>Alert.alert('No se pudo abrir el enlace'));};

function MemberCard({p,day,row}:{p:Palette;day:string;row:MemberItem<CampaignNotice|ProgramConvenio>}){
 const {item,program}=row;
 return <Panel p={p} style={{gap:8}}>
  <View style={{gap:4}}>
   <Hint p={p}>{program.name}{program.region?' · '+program.region:''} · {item.category}</Hint>
   <Head p={p}>{item.name}</Head>
   <RText p={p} style={{fontWeight:'800',fontSize:19,color:p.gold}}>{'discount' in item?item.discount:item.offerLabel}</RText>
   <Hint p={p}>{kindLabel(item.offerKind)}</Hint>
  </View>
  <RText p={p} style={{lineHeight:19,fontSize:13}}>{item.requirement}</RText>
  <Hint p={p}>{'windowLabel' in item?(item.start>day?'Próxima · ':'')+item.windowLabel:'Vigencia sin confirmar'} · Revisado {dateLabel(item.checked)}</Hint>
  <RText p={p} style={{lineHeight:19,fontSize:13}}>{item.terms}</RText>
  <RButton p={p} title="Ver fuente oficial" icon="arrow" onPress={()=>openOfficial(item.url)}/>
 </Panel>;
}

export default function MyBenefits({p,day,rows,banks,cards,selectedPrograms,renderCoupon,goWallet}:Props){
 const [kind,setKind]=useState<MyKind>('all'),[category,setCategory]=useState(''),[query,setQuery]=useState(''),[limit,setLimit]=useState(15);
 const view=useMemo(()=>myBenefits(rows,programs,programCampaigns,publishedConvenios,banks,cards,selectedPrograms,day,{kind,category,query}),[rows,banks,cards,selectedPrograms,day,kind,category,query]);
 const changeKind=(next:MyKind)=>{setKind(next);setCategory('');setLimit(15)};
 const reset=()=>{setKind('all');setCategory('');setQuery('');setLimit(15)};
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
  </Panel>
  {!view.bankCount&&!view.programCount?<Panel p={p}><Head p={p}>Arma tu billetera</Head><Hint p={p}>Guarda tus bancos, tarjetas vecinales o compañías para encontrar sus beneficios en un solo lugar.</Hint><RButton p={p} title="Agregar tarjetas y membresías" primary onPress={goWallet}/></Panel>:<>
   <Panel p={p}>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>
     {([['all','Todos'],['bank','Bancos ('+view.counts.bank+')'],['municipal','Vecinales ('+view.counts.municipal+')'],['telefonia','Telecom ('+view.counts.telefonia+')']] as [MyKind,string][]).map(([id,label])=><RButton p={p} key={id} title={label} active={kind===id} onPress={()=>changeKind(id)}/>)}
    </View>
    <Input p={p} value={query} placeholder="Buscar en mis beneficios" onChange={value=>{setQuery(value);setLimit(15)}}/>
    {view.categories.length>0&&<Choice p={p} label="Categoría" options={[{id:'',label:'Todas'},...view.categories.map(c=>({id:c,label:c}))]} value={category} onChange={value=>{setCategory(value);setLimit(15)}}/>}
    <Hint p={p}>{view.count} fichas encontradas</Hint>
    {(!!query||!!category||kind!=='all')&&<RButton p={p} title="Limpiar filtros" onPress={reset}/>}
   </Panel>
   {view.bankRows.length>0&&<><Head p={p}>Descuentos bancarios</Head>{view.bankRows.slice(0,limit).map(renderCoupon)}{view.bankRows.length>limit&&<RButton p={p} title="Mostrar más descuentos" onPress={()=>setLimit(v=>v+15)}/>}</>}
   {sections.map(({label,items})=>items.length>0?<View key={label} style={{gap:10}}><Head p={p}>{label}</Head>{items.map(row=><MemberCard key={row.program.id+':'+row.item.id} p={p} day={day} row={row}/>)}</View>:null)}
   {!view.count&&<Panel p={p}><Head p={p}>Sin fichas para mostrar</Head><Hint p={p}>{query||category?'Prueba otros filtros.':'No hay fichas recientes para esta selección. Consulta el portal del proveedor.'}</Hint>{(!!query||!!category)&&<RButton p={p} title="Limpiar filtros" onPress={reset}/>}</Panel>}
   {!query&&!category&&view.emptyPrograms.length>0&&<Panel p={p}><Head p={p}>Otros programas guardados</Head><Hint p={p}>Sin fichas recientes en este momento. Puedes consultar sus portales.</Hint>{view.emptyPrograms.map(program=><RButton p={p} key={program.id} title={program.name+' · fuente oficial'} onPress={()=>openOfficial(program.url)}/>)}</Panel>}
  </>}
 </>;
}
