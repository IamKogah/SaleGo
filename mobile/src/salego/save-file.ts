import {Platform,Share} from 'react-native';
import {Directory,File,Paths} from 'expo-file-system';
// iPhone abre el menú para guardar en Archivos o enviarlo. Android pide en qué carpeta dejarlo.
export async function saveFile(name:string,text:string):Promise<boolean>{
 if(Platform.OS==='ios'){
  const file=new File(Paths.cache,name);
  if(file.exists)file.delete();
  file.create();file.write(text);
  try{return (await Share.share({url:file.uri})).action!==Share.dismissedAction}
  finally{try{file.delete()}catch{}}
 }
 let folder:Directory;
 try{folder=await Directory.pickDirectoryAsync()}catch{return false}
 folder.createFile(name,'application/json').write(text);
 return true;
}
