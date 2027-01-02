import {useEffect} from 'react';
import {Platform} from 'react-native';

// En la web, da nombre a la ventana abierta y nivel a los títulos para los lectores de pantalla. En el teléfono no hace nada.
export const headingLevel=(level:number)=>Platform.OS==='web'?{'aria-level':level} as object:null;
export const mainArea=Platform.OS==='web'?{role:'main'} as object:null;
export function useDialogName(name:string,visible=true){
 useEffect(()=>{
  if(Platform.OS!=='web'||!visible)return;
  // El rol de ventana aparece al terminar la animación; aria-modal está desde el inicio.
  const timer=setTimeout(()=>{const all=document.querySelectorAll('[aria-modal="true"]');all[all.length-1]?.setAttribute('aria-label',name)},120);
  return ()=>clearTimeout(timer);
 },[name,visible]);
}
