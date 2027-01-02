import {useEffect,useRef} from 'react';
import type {PdfError,PdfJob,Word} from './statement-types';
type Props={job:PdfJob;onPages:(pages:Word[][])=>void;onError:(code:PdfError)=>void};
// En la web se usa el mismo PDF.js que ya sirve la beta.
const load=(src:string)=>new Promise<void>((resolve,reject)=>{const s=document.createElement('script');s.type='module';s.src=src;s.onload=()=>resolve();s.onerror=()=>{s.remove();reject(Error('READ'))};document.head.append(s)});
export default function PdfReader({job,onPages,onError}:Props){
 const calls=useRef({onPages,onError});
 useEffect(()=>{calls.current={onPages,onError}});
 useEffect(()=>{
  let active=true;
  (async()=>{
   let task:any;
   try{
    const g=globalThis as any;
    if(!g.pdfjsWorker)await load('/vendor/cartola/pdf.worker.min.mjs');
    if(!g.pdfjsLib)await load('/vendor/cartola/pdf.min.mjs');
    task=g.pdfjsLib.getDocument({data:Uint8Array.from(atob(job.data),c=>c.charCodeAt(0)),password:job.password,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWasm:false,enableXfa:false});
    const doc=await task.promise;
    if(doc.numPages>30){if(active)calls.current.onError('PAGES');return}
    const pages:Word[][]=[];
    for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i),text=await page.getTextContent();pages.push(text.items.filter((w:any)=>(w.str||'').trim()).map((w:any)=>({x:w.transform[4],y:w.transform[5],s:w.str.trim(),width:w.width})));page.cleanup()}
    if(active)calls.current.onPages(pages);
   }catch(e){if(active)calls.current.onError((e as Error)?.name==='PasswordException'?(job.password?'WRONG_PASSWORD':'PASSWORD'):'READ')}
   finally{try{await task?.destroy()}catch{}}
  })();
  return()=>{active=false};
 },[job]);
 return null;
}
