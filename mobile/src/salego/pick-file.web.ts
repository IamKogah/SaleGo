import * as DocumentPicker from 'expo-document-picker';
import type {PickedFile} from './statement-types';
export async function pickFile(kind:'statement'|'copy'='statement'):Promise<PickedFile|null>{
 const result=await DocumentPicker.getDocumentAsync({type:kind==='copy'?['.json','application/json']:['.csv','.txt','.tsv','.xlsx','.pdf'],multiple:false,base64:false});
 const file=result.canceled?null:result.assets[0]?.file;
 if(!file)return null;
 const bytes=async()=>new Uint8Array(await file.arrayBuffer());
 return {name:file.name,size:file.size,bytes,base64:async()=>{const data=await bytes();let s='';for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(s)},discard:()=>{}};
}
