import React,{useState} from 'react';
import {Pressable,View} from './drawn';
import {useDialogName} from './a11y';
import {Modal,ScrollView} from 'react-native';

import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from './Glyph';
import {Head,Hint,Palette,Panel,RButton,RefIcon,Row,RText,Segments} from './ReferenceUI';
import {LegalDoc,legal} from './legal-types';
import {openAccounts,openBeta} from './build-mode';

const owner={nombre:process.env.EXPO_PUBLIC_SALEGO_OWNER_NAME||'',domicilio:process.env.EXPO_PUBLIC_SALEGO_OWNER_ADDRESS||''};
function LegalModal({p,doc,onChange,onClose}:{p:Palette;doc:LegalDoc;onChange:(v:LegalDoc)=>void;onClose:()=>void}){
 const insets=useSafeAreaInsets(),item=openAccounts?{title:'Privacidad y condiciones',sections:legal.openWith(owner)}:openBeta?{title:'Sobre esta beta',sections:legal.OPEN}:legal.DOCS[doc];
 useDialogName('Textos legales');
 return <Modal visible animationType="slide" onRequestClose={onClose}><View style={{flex:1,backgroundColor:p.bg,paddingTop:insets.top+8}}>
  <Row style={{justifyContent:'space-between',paddingHorizontal:16,paddingBottom:10}}><RText p={p} style={{flex:1,fontSize:21,fontWeight:'800'}}>{item.title}</RText><Pressable accessibilityRole="button" accessibilityLabel="Cerrar textos legales" onPress={onClose} style={{minWidth:44,minHeight:44,alignItems:'flex-end',justifyContent:'center'}}><Ionicons name="close-circle-outline" size={28} color={p.ink}/></Pressable></Row>
  {!openBeta&&<View style={{paddingHorizontal:16}}><Segments p={p} value={doc} options={(Object.keys(legal.DOCS) as LegalDoc[]).map(id=>({id,label:legal.DOCS[id].label}))} onChange={v=>onChange(v as LegalDoc)}/></View>}
  <ScrollView key={doc} contentContainerStyle={{padding:16,paddingBottom:insets.bottom+30,gap:16,maxWidth:700,width:'100%',alignSelf:'center'}}>
   {openBeta?null:legal.ready?<Hint p={p}>Versión {legal.VERSION} · Vigente desde el {legal.FECHA}</Hint>:<Panel p={p} style={{borderColor:p.gold,gap:4}}><RText p={p} style={{fontWeight:'800',color:p.gold}}>Versión preliminar</RText><Hint p={p}>Faltan los datos del responsable y la revisión legal. Usa la app solo con datos de prueba.</Hint></Panel>}
   {item.sections.map(([title,...lines],i)=><View key={i} style={{gap:7}}>{!!title&&<Head p={p}>{title}</Head>}{lines.map((line,n)=>line.startsWith('- ')?<View key={n} style={{flexDirection:'row',gap:8}}><RText p={p} style={{color:p.gold}}>•</RText><RText p={p} style={{flex:1,fontSize:14,lineHeight:21}}>{line.slice(2)}</RText></View>:<RText key={n} p={p} style={{fontSize:14,lineHeight:21}}>{line}</RText>)}</View>)}
   <RButton p={p} title="Cerrar" onPress={onClose}/>
  </ScrollView>
 </View></Modal>;
}
export function LegalRow({p}:{p:Palette}){
 const [doc,setDoc]=useState<LegalDoc|null>(null);
 return <><Pressable accessibilityRole="button" onPress={()=>setDoc('privacy')} style={{minHeight:44,flexDirection:'row',alignItems:'center'}}><RText p={p} style={{flex:1,fontSize:14,fontWeight:'700'}}>{openBeta&&!openAccounts?'Sobre esta beta':'Privacidad y términos'}</RText><RefIcon name="right" color={p.muted} size={18}/></Pressable>{doc&&<LegalModal p={p} doc={doc} onChange={setDoc} onClose={()=>setDoc(null)}/>}</>;
}
export function LegalLink({p,title,start}:{p:Palette;title:string;start:LegalDoc}){
 const [doc,setDoc]=useState<LegalDoc|null>(null);
 return <><Pressable accessibilityRole="link" onPress={()=>setDoc(start)} style={{minHeight:44,justifyContent:'center'}}><RText p={p} style={{fontSize:13,fontWeight:'700',color:p.gold}}>{title}</RText></Pressable>{doc&&<LegalModal p={p} doc={doc} onChange={setDoc} onClose={()=>setDoc(null)}/>}</>;
}
export function Check({p,checked,label,onPress,radio=false}:{p:Palette;checked:boolean;label:string;onPress:()=>void;radio?:boolean}){
 return <Pressable accessibilityRole={radio?'radio':'checkbox'} accessibilityState={{checked}} accessibilityLabel={label} onPress={onPress} style={{flexDirection:'row',alignItems:'center',gap:10,minHeight:44}}><Ionicons name={radio?(checked?'radio-button-on':'radio-button-off'):(checked?'checkbox-outline':'square-outline')} color={p.gold} size={22}/><RText p={p} style={{flex:1,fontSize:13,lineHeight:19}}>{label}</RText></Pressable>;
}
