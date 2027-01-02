import * as DocumentPicker from 'expo-document-picker';
import {File} from 'expo-file-system';
import type {PickedFile} from './statement-types';
// iPhone y Android entregan una copia temporal: se lee y se borra.
export async function pickFile(_kind:'statement'|'copy'='statement'):Promise<PickedFile|null>{
 const result=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true,multiple:false});
 if(result.canceled||!result.assets[0])return null;
 const asset=result.assets[0],file=new File(asset.uri);
 return {name:asset.name,size:asset.size??file.size??0,bytes:async()=>new Uint8Array(await file.bytes()),base64:async()=>file.base64(),discard:()=>{try{file.delete()}catch{}}};
}
