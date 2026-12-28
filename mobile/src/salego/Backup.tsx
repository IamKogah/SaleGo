import React,{useState} from 'react';
import {Alert} from './alert';
import {backupCore,type BackupData} from './backup-types';
import {pickFile} from './pick-file';
import {Hint,ListRow,type Palette} from './ReferenceUI';
import {saveFile} from './save-file';
// Guardar y recuperar los datos en un archivo de la propia persona.
export function BackupRows({p,today,snapshot,restore}:{p:Palette;today:string;snapshot:()=>BackupData;restore:(data:BackupData)=>void}){
 const [busy,setBusy]=useState(false),[note,setNote]=useState('');
 const once=(job:()=>Promise<void>)=>async()=>{if(busy)return;setBusy(true);setNote('');try{await job()}catch{Alert.alert('No se pudo completar','No se cambió nada. Inténtalo de nuevo.')}finally{setBusy(false)}};
 const save=once(async()=>{
  const data=snapshot();
  if(!backupCore.summary(data).length){Alert.alert('Todavía no hay nada que guardar','Agrega tus bancos, favoritos o compras y vuelve aquí.');return}
  const name=backupCore.fileName(today);
  if(await saveFile(name,backupCore.make(data,today)))setNote('Copia lista: '+name+'. Guárdala donde solo tú la veas: incluye tus gastos.');
 });
 const recover=once(async()=>{
  const file=await pickFile('copy');if(!file)return;
  let text='';
  try{if(file.size<=backupCore.LIMIT)text=new TextDecoder().decode(await file.bytes())}finally{file.discard()}
  const copy=backupCore.read(text);
  if(!copy.ok){Alert.alert('No se pudo recuperar',copy.message);return}
  const day=copy.day.split('-').reverse().join('/'),has=backupCore.summary(copy.data);
  Alert.alert('¿Recuperar la copia del '+day+'?',(has.length?'Trae '+has.join(', ')+'.':'Es una copia sin datos anotados.')+'\n\nReemplaza lo que tienes ahora en este equipo.',[{text:'Cancelar',style:'cancel'},{text:'Recuperar',onPress:()=>{restore(copy.data);setNote('')}}]);
 });
 return <><ListRow p={p} first icon="share" title="Guardar copia" detail="Un archivo con todo lo tuyo" onPress={()=>void save()}/><ListRow p={p} icon="arrow" title="Recuperar copia" detail="Al cambiar de equipo" onPress={()=>void recover()}/>{!!note&&<Hint p={p}>{note}</Hint>}</>;
}
