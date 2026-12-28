// En el teléfono usa el menú de compartir si acepta archivos; si no, lo descarga.
export async function saveFile(name:string,text:string):Promise<boolean>{
 const file=new File([text],name,{type:'application/json'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return true}
  catch(e){if((e as Error)?.name==='AbortError')return false}
 }
 const url=URL.createObjectURL(file),link=document.createElement('a');
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
 return true;
}
