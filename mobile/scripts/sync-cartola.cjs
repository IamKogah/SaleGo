'use strict';
// Copia el lector de cartolas de la web a la app. Una sola fuente: site/cartola.js y site/vendor/cartola.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..'),site=path.join(root,'site'),target=path.join(root,'mobile/src/salego/generated');
const read=f=>fs.readFileSync(path.join(site,f),'utf8').replace(/\r\n/g,'\n');
const once=(text,from,to)=>{if(text.split(from).length!==2)throw Error('El lector de la web cambió: revisa «'+String(from).slice(0,60)+'»');return text.replace(from,()=>to)};
function parser(){
 let text=read('cartola.js');
 const start=text.indexOf('async function pdf('),end=text.indexOf('function append(');
 if(start<0||end<start)throw Error('El lector de la web cambió: faltan las funciones de lectura.');
 // Metro no puede cargar los módulos de la web. La app entrega el texto ya extraído.
 text=text.slice(0,start)+`function pages(list,now){
 if(!Array.isArray(list)||!list.length||list.length>30)throw Error('Máximo 30 páginas por PDF.');
 const rows=[],statement=[];
 for(const raw of list){
  const words=raw.map(w=>({x:Number(w.x),y:Number(w.y),width:Number(w.width),s:clean(w.s)})).filter(w=>w.s).sort((a,b)=>b.y-a.y);
  const mp=mercadoPagoPage(words);
  statement.push(mp);
  if(!mp)rows.push(...pdfRows(words));
 }
 if(statement.some(Boolean))return mercadoPagoStatement(statement,now);
 if(!rows.length)throw Error('PDF sin tabla de texto reconocible. Si es una imagen o usa otro diseño, exporta CSV o XLSX.');
 return parse(rows,now);
}
`+text.slice(end);
 return '// Generado por scripts/sync-cartola.cjs. No editar.\n'+once(text,'mercadoPagoStatement,extract,parse,','mercadoPagoStatement,pages,validateExcel,parse,');
}
const excel=()=>'// Generado por scripts/sync-cartola.cjs. No editar. Licencias: site/vendor/cartola/LICENSE.txt\n'+once(read('vendor/cartola/excel.mjs'),'export{_t as readSheet};','module.exports={readSheet:_t};');
const RUNNER=`const say=v=>window.ReactNativeWebView.postMessage(JSON.stringify(v));
window.salegoRead=async(data,password)=>{
 let task;
 try{
  const raw=atob(data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  task=pdfjsLib.getDocument({data:bytes,password,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,useWasm:false,enableXfa:false});
  const doc=await task.promise;
  if(doc.numPages>30)throw Error('PAGES');
  const pages=[];
  for(let i=1;i<=doc.numPages;i++){
   const page=await doc.getPage(i),text=await page.getTextContent();
   pages.push(text.items.filter(w=>(w.str||'').trim()).map(w=>({x:w.transform[4],y:w.transform[5],s:w.str.trim(),width:w.width})));
   page.cleanup();
  }
  say({pages});
 }catch(e){say({error:e&&e.name==='PasswordException'?(password?'WRONG_PASSWORD':'PASSWORD'):e&&e.message==='PAGES'?'PAGES':'READ'})}
 finally{if(task)try{await task.destroy()}catch{}}
};
say({ready:true});`;
function page(){
 const worker=read('vendor/cartola/pdf.worker.min.mjs'),lib=read('vendor/cartola/pdf.min.mjs');
 if(/<\/script|<!--/i.test(worker+lib))throw Error('PDF.js no se puede incluir en la página.');
 const tag=code=>'<script type="module">'+code+'</script>';
 // Sin red: la página no puede cargar ni enviar nada.
 return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'"></head><body>'+tag(worker)+tag(lib)+tag(RUNNER)+'</body></html>';
}
const outputs=()=>({'cartola.js':parser(),'cartola-excel.js':excel(),'cartola-pdf.json':JSON.stringify({html:page()})});
module.exports={outputs,target};
if(require.main===module){for(const [name,text] of Object.entries(outputs()))fs.writeFileSync(path.join(target,name),text);console.log('Lector de cartolas copiado a la app.')}
