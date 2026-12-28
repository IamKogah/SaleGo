import React,{useCallback,useEffect,useState} from 'react';
import {View} from './drawn';
import {copy} from './copy-types';
import {Head,Hint,type Palette,Panel,RButton,Row,RText} from './ReferenceUI';
import {remote} from './auth-runtime';
import {remoteCore,type CompanyStats} from './remote-types';
const num=(n:number)=>n.toLocaleString('es-CL');
function Tile({p,label,value,note}:{p:Palette;label:string;value:string;note?:string}){
 return <View style={{flex:1,minWidth:128,borderRadius:16,borderWidth:1,borderColor:p.line,backgroundColor:p.bg,padding:14,gap:3}}><Hint p={p}>{label}</Hint><RText p={p} style={{fontSize:27,fontWeight:'800',color:p.gold}}>{value}</RText>{!!note&&<Hint p={p}>{note}</Hint>}</View>;
}
// Números de los últimos 30 días. El servidor entrega solo los de la empresa que inició sesión.
export function BusinessStats({p}:{p:Palette}){
 const [stats,setStats]=useState<CompanyStats|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(true);
 const load=useCallback(()=>{let live=true;setBusy(true);setError('');remote.stats().then(v=>{if(live)setStats(v)}).catch(e=>{if(live)setError(e instanceof Error&&e.message?e.message:'No se pudo consultar.')}).finally(()=>{if(live)setBusy(false)});return()=>{live=false}},[]);
 useEffect(()=>load(),[load]);
 if(error)return <Panel p={p}><Head p={p}>No pudimos cargar tus estadísticas</Head><Hint p={p}>{error}</Hint><RButton p={p} title="Reintentar" onPress={()=>{load()}}/></Panel>;
 if(!stats)return <Panel p={p}><Hint p={p}>{busy?'Cargando tus estadísticas…':'Sin datos.'}</Hint></Panel>;
 if(!stats.company)return <Panel p={p}><Head p={p}>Esta cuenta no tiene una empresa</Head><Hint p={p}>Entra con la misma cuenta con la que registraste tu empresa. Si aún no la registras, escribe a SaleGo.</Hint></Panel>;
 const {totals,days,promotions}=stats,max=Math.max(1,...days.map(d=>d.views)),best=Math.max(0,...days.map(d=>d.views));
 const rate=totals.views?Math.round(100*totals.redeemed/totals.views):0;
 return <>
  <Panel p={p} style={{gap:14}}>
   <Row style={{justifyContent:'space-between',gap:10}}><View style={{flex:1}}><Head p={p}>{stats.company}</Head><Hint p={p}>Últimos 30 días</Hint></View><RButton p={p} title={busy?'Actualizando…':'Actualizar'} onPress={()=>{if(!busy)load()}}/></Row>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
    <Tile p={p} label="Vistas" value={num(totals.views)} note="Abrieron tu promoción"/><Tile p={p} label="Códigos" value={num(totals.codes)} note="Pidieron el descuento"/><Tile p={p} label="Canjes" value={num(totals.redeemed)} note={totals.views&&rate<=100?rate+'% de las vistas':'Usados en tu local'}/>
   </View>
  </Panel>
  <Panel p={p} style={{gap:10}}>
   <Head p={p}>Vistas por día</Head>
   {best?<><View accessible accessibilityRole="image" accessibilityLabel={num(totals.views)+' vistas en 30 días. El mejor día tuvo '+num(best)} style={{height:120,flexDirection:'row',alignItems:'flex-end',gap:3,borderBottomWidth:1,borderColor:p.line}}>{days.map(d=><View key={d.day} style={{flex:1,height:d.views?Math.max(3,118*d.views/max):0,backgroundColor:p.gold,borderTopLeftRadius:3,borderTopRightRadius:3}}/>)}</View>
   <Row style={{justifyContent:'space-between'}}><Hint p={p}>{copy.date(stats.since)}</Hint><Hint p={p}>Mejor día: {num(best)}</Hint><Hint p={p}>{copy.date(stats.until)}</Hint></Row></>:<Hint p={p}>Todavía no hay vistas. Aparecerán cuando las personas abran tus promociones publicadas.</Hint>}
  </Panel>
  <Panel p={p} style={{gap:4}}>
   <Head p={p}>Tus promociones</Head>
   {!promotions.length&&<Hint p={p}>Aún no envías promociones.</Hint>}
   {promotions.map((x,i)=><View key={x.id} style={{borderTopWidth:i?1:0,borderColor:p.line,paddingVertical:12,gap:4}}>
    <Row style={{justifyContent:'space-between',gap:10}}><RText p={p} style={{flex:1,fontWeight:'700'}}>{remoteCore.offerLabel(x)} · {x.title||x.place}</RText><Hint p={p}>{remoteCore.stateLabel(x,stats.until)}</Hint></Row>
    <Hint p={p}>{copy.plural(x.views,'vista','vistas')} · {copy.plural(x.codes,'código','códigos')} · {copy.plural(x.redeemed,'canje','canjes')}</Hint>
   </View>)}
  </Panel>
  <Hint p={p}>Las vistas son aproximadas y anónimas: no sabemos ni mostramos quién miró tu promoción.</Hint>
 </>;
}
