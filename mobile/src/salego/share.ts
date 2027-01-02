import {Platform,Share} from 'react-native';
import {Alert} from './alert';
// En computadores sin menú para compartir, copia el texto y lo avisa.
export async function shareText(message:string){
 try{await Share.share({message})}
 catch(e){
  if((e as Error)?.name==='AbortError')return;
  if(Platform.OS!=='web'){Alert.alert('No se pudo abrir Compartir');return}
  try{await navigator.clipboard.writeText(message);Alert.alert('Copiado','Pégalo en el chat o correo que quieras.')}
  catch{Alert.alert('No se pudo compartir',message)}
 }
}
