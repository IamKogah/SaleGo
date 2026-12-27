import React,{useState} from 'react';
import {Pressable,View} from './drawn';
import {Linking,Share} from 'react-native';

import {Alert} from './alert';
import {core} from './types';
import type {Program,CampaignNotice,ProgramConvenio,ProgramOfferKind} from './wallet-types';
import {searchCore} from './search-types';
import {Palette,Panel,Head,Hint,RText,Row,RButton,RefIcon} from './ReferenceUI';
const dateLabel=(value:string)=>value.split('-').reverse().join('/');
const kindLabel=(kind?:ProgramOfferKind)=>kind==='included'?'Según plan contratado':kind==='paid-addon'?'Suscripción adicional de pago':kind==='referral'?'Programa de referidos':kind==='service'?'Ventaja de servicio':'Convenio comercial';
export default function MemberBenefitCard({p,day,program,item,saved,onSave,onInspect}:{onInspect?:()=>void;p:Palette;day:string;program?:Program;item:CampaignNotice|ProgramConvenio;saved?:boolean;onSave?:()=>void}){
 const [expanded,setExpanded]=useState(false);
 const dated='discount' in item;
 const shareText=searchCore.memberMessage(item,program,day);
 return <Panel p={p} style={{gap:9}}>
  <Row style={{alignItems:'flex-start'}}>
   <View style={{flex:1,gap:4}}>
    <Hint p={p}>{program?.name||(dated?item.provider:'Convenio')} · {item.category}</Hint>
    <Head p={p}>{item.name}</Head>
    <RText p={p} style={{fontWeight:'800',fontSize:20,color:p.gold}}>{dated?item.discount:item.offerLabel}</RText>
   </View>
   {onSave&&<Pressable accessibilityRole="button" accessibilityLabel={saved?'Quitar de favoritos':'Guardar beneficio'} hitSlop={6} onPress={onSave} style={{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'}}><RefIcon name="heart" color={saved?p.gold:p.ink} filled={saved} size={23}/></Pressable>}
  </Row>
  <Hint p={p}>{kindLabel(item.offerKind)} · {dated?(item.status==='announcement'?'Anuncio · confirma':item.start>day?'Próxima · confirma':'Con fecha publicada'):'Vigencia sin confirmar'}</Hint>
  <RText p={p} style={{lineHeight:19,fontSize:13}}>{item.requirement}</RText>
  {dated&&<Hint p={p}>{item.windowLabel}</Hint>}
  {expanded&&<View style={{gap:7,borderTopWidth:1,borderColor:p.line,paddingTop:9}}><Hint p={p}>Revisado {dateLabel(item.checked)}{program?.region?' · '+program.region:''}</Hint><RText p={p} style={{lineHeight:20,fontSize:13}}>{item.terms}</RText></View>}
  <Row style={{gap:8}}><RButton p={p} title={expanded?'Ocultar condiciones':'Ver condiciones'} icon={expanded?'down':'right'} onPress={()=>{if(!expanded)onInspect?.();setExpanded(x=>!x)}} style={{flex:1}}/><RButton p={p} title="Fuente oficial" icon="arrow" onPress={()=>{onInspect?.();if(core.safeURL(item.url))Linking.openURL(item.url).catch(()=>Alert.alert('No se pudo abrir el enlace'))}} style={{flex:1}}/></Row>
  {expanded&&!!shareText&&<RButton p={p} title="Compartir beneficio" icon="share" onPress={()=>{onInspect?.();Share.share({message:shareText}).catch(()=>Alert.alert('No se pudo abrir Compartir'))}}/>}
 </Panel>;
}
