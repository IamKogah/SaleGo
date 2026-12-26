import React,{useState} from 'react';
import {Pressable,View} from 'react-native';
import {Palette,RText,Row,RefIcon,ui,pressed} from './ReferenceUI';
import {copy} from './copy-types';
// Calendario propio: evita escribir fechas a mano y no suma dependencias.
export function DateField({p,label,value,today,min,max,onChange}:{p:Palette;label:string;value:string;today:string;min?:string;max?:string;onChange:(v:string)=>void}){
 const valid=/^\d{4}-\d\d-\d\d$/.test(value);
 const [open,setOpen]=useState(false),[month,setMonth]=useState((valid?value:today).slice(0,7));
 const shift=(n:number)=>setMonth(v=>{const d=new Date(v+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)});
 const back=!min||month>min.slice(0,7),next=!max||month<max.slice(0,7);
 const arrow=(on:boolean,name:'left'|'right',text:string,n:number)=><Pressable accessibilityRole="button" accessibilityLabel={text} accessibilityState={{disabled:!on}} disabled={!on} onPress={()=>shift(n)} style={pressed({width:44,height:44,alignItems:'center',justifyContent:'center',opacity:on?1:.25})}><RefIcon name={name} color={p.ink} size={20}/></Pressable>;
 return <View style={{gap:7}}>
  <RText p={p} style={{fontWeight:'600'}}>{label}</RText>
  <Pressable accessibilityRole="button" accessibilityLabel={label+': '+(valid?copy.longDate(value,today):'elegir')} accessibilityState={{expanded:open}} onPress={()=>{setMonth((valid?value:today).slice(0,7));setOpen(v=>!v)}} style={pressed([ui.input,ui.row,{borderColor:open?p.gold:p.line,backgroundColor:p.bg}])}><RText p={p} style={{flex:1,fontSize:15,color:valid?p.ink:p.muted}}>{valid?copy.longDate(value,today):'Elegir fecha'}</RText><RefIcon name="calendar" color={p.gold} size={19}/></Pressable>
  {open&&<View style={{borderWidth:1,borderColor:p.line,borderRadius:16,padding:8,backgroundColor:p.bg}}>
   <Row style={{justifyContent:'space-between'}}>{arrow(back,'left','Mes anterior',-1)}<RText p={p} style={{fontWeight:'800'}}>{copy.monthName(month)}</RText>{arrow(next,'right','Mes siguiente',1)}</Row>
   <View style={{flexDirection:'row'}}>{['L','M','M','J','V','S','D'].map((d,i)=><RText key={i} p={p} style={{flex:1,textAlign:'center',fontSize:12,fontWeight:'700',color:p.muted,paddingVertical:4}}>{d}</RText>)}</View>
   {copy.monthGrid(month).map((week,i)=><View key={i} style={{flexDirection:'row'}}>{week.map((d,j)=>{const off=!d||(!!min&&d<min)||(!!max&&d>max),on=d===value;return <Pressable key={j} accessibilityRole="button" accessibilityLabel={d?copy.longDate(d,today):undefined} accessibilityElementsHidden={!d} accessibilityState={{selected:on,disabled:off}} disabled={off} onPress={()=>{onChange(d);setOpen(false)}} style={pressed({flex:1,height:44,alignItems:'center',justifyContent:'center'})}><View style={{width:36,height:36,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:on?p.gold:'transparent',borderWidth:d===today&&!on?1:0,borderColor:p.gold}}><RText p={p} style={{fontSize:14.5,fontWeight:on||d===today?'800':'500',color:on?p.onAccent:p.ink,opacity:off?.28:1}}>{d?Number(d.slice(8)):''}</RText></View></Pressable>})}</View>)}
  </View>}
 </View>;
}
