// react-native-web no muestra Alert: aquí se usa el diálogo del navegador con los mismos botones.
type Button={text?:string;style?:'default'|'cancel'|'destructive';onPress?:()=>void};
type Colors={dark:boolean;ink:string;muted:string;line:string;surface:string;gold:string;primaryGradient:readonly string[];onPrimary:string};
// La apariencia activa. Mientras no llega se usan los colores claros de SaleGo.
let colors:Colors={dark:false,ink:'#171719',muted:'#5c564d',line:'#d3cabb',surface:'#ffffff',gold:'#8a621b',primaryGradient:['#FFE77F','#FFC247'],onPrimary:'#261B07'};
export function alertColors(p:Colors){colors=p}
export const Alert={
 alert(title:string,message?:string,buttons?:Button[]){
  const {ink,muted:soft,line,surface}=colors;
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
   const danger=item.style==='destructive',fill=quiet?'transparent':danger?(colors.dark?'#FFB4A6':'#A3271B'):'linear-gradient(120deg,'+colors.primaryGradient.join(',')+')';
   button.style.cssText='min-height:46px;border-radius:13px;font:700 15px system-ui,sans-serif;cursor:pointer;outline-color:'+colors.gold+';border:1px solid '+(quiet?line:'transparent')+';background:'+fill+';color:'+(quiet?ink:danger?(colors.dark?'#3a0d06':'#ffffff'):colors.onPrimary);
   button.onclick=()=>{chosen=item;box.close()};
   row.append(button);
  }
  box.append(head,...(message?[text]:[]),row);
  box.addEventListener('close',()=>{box.remove();previous?.focus?.();chosen?.onPress?.()},{once:true});
  document.body.append(box);box.showModal();
 }
};
