// react-native-web no muestra Alert: aquí se usa el diálogo del navegador con los mismos botones.
type Button={text?:string;style?:'default'|'cancel'|'destructive';onPress?:()=>void};
export const Alert={
 alert(title:string,message?:string,buttons?:Button[]){
  const rgb=(getComputedStyle(document.body).backgroundColor.match(/\d+/g)||['24','22','18']).map(Number),light=rgb[0]*.3+rgb[1]*.59+rgb[2]*.11>140;
  const ink=light?'#171719':'#faf6ee',soft=light?'#5c564d':'#d8d1c5',line=light?'#d3cabb':'#4a4336',surface=light?'#ffffff':'#23201c';
  const previous=document.activeElement as HTMLElement|null,box=document.createElement('dialog');
  box.setAttribute('aria-label',title);
  box.style.cssText='border:1px solid '+line+';border-radius:20px;padding:20px;width:min(88vw,360px);box-sizing:border-box;background:'+surface+';color:'+ink+';font:15px/1.5 system-ui,sans-serif';
  const head=document.createElement('strong');head.textContent=title;head.style.cssText='display:block;font-size:18px;margin-bottom:6px';
  const text=document.createElement('p');text.textContent=message||'';text.style.cssText='margin:0 0 16px;white-space:pre-line;color:'+soft;
  const row=document.createElement('div');row.style.cssText='display:flex;flex-direction:column;gap:8px';
  const list=buttons?.length?buttons:[{text:'Aceptar'}];
  let chosen=list.find(b=>b.style==='cancel');
  for(const item of [...list].sort((a,b)=>Number(a.style==='cancel')-Number(b.style==='cancel'))){
   const button=document.createElement('button'),quiet=item.style==='cancel';
   button.type='button';button.textContent=item.text||'Aceptar';
   button.style.cssText='min-height:46px;border-radius:13px;font:700 15px system-ui,sans-serif;cursor:pointer;border:1px solid '+(quiet?line:'transparent')+';background:'+(quiet?'transparent':item.style==='destructive'?'#b3402f':'#e9bd70')+';color:'+(quiet||item.style==='destructive'?'#faf6ee':'#171719');
   button.onclick=()=>{chosen=item;box.close()};
   row.append(button);
  }
  box.append(head,...(message?[text]:[]),row);
  box.addEventListener('close',()=>{box.remove();previous?.focus?.();chosen?.onPress?.()},{once:true});
  document.body.append(box);box.showModal();
 }
};
