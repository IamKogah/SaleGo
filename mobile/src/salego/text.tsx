import React from 'react';
import {StyleSheet,Text as NativeText,TextInput as NativeInput} from 'react-native';
import {family,FONTSETS,useDrawn} from './drawn';

// La letra sigue el tamaño elegido en el teléfono. El límite evita que las fichas se rompan con los tamaños más grandes.
export const MAX_TEXT=1.5;
// Las apariencias hechas a mano usan su propia letra, con un tamaño que se lea igual de bien.
function handwriting(style:any,set:string){
 const s=StyleSheet.flatten(style)||{},size=typeof s.fontSize==='number'?s.fontSize:14,bold=Number(s.fontWeight)>=600||s.fontWeight==='bold',faces=FONTSETS[set];
 const title=bold&&size>=17,face=title?faces.title:bold?faces.bold:faces.body;
 if(!face)return null;
 const px=Math.round(size*face[1]*10)/10;
 return {fontFamily:family(face[0]),fontWeight:'normal' as const,letterSpacing:title?0:.1,fontSize:px,...(s.lineHeight?{lineHeight:Math.max(s.lineHeight,Math.round(px*1.3))}:{})};
}
// «plain» deja la letra normal: se usa en nombres de bancos.
export function Text({style,plain=false,...props}:React.ComponentProps<typeof NativeText>&{plain?:boolean}){
 const drawn=useDrawn();
 return <NativeText maxFontSizeMultiplier={MAX_TEXT} {...props} style={drawn?.fonts&&!plain?[style,handwriting(style,drawn.craft.fonts)]:style}/>;
}
export function TextInput({style,...props}:React.ComponentProps<typeof NativeInput>){
 const drawn=useDrawn(),s=drawn?StyleSheet.flatten(style)||{}:null;
 const kind=drawn?.craft.kind,square=kind==='pixel'||kind==='blueprint',hand=kind==='crayon'||kind==='spooky'||kind==='watercolor';
 const frame=s&&Number(s.borderWidth)>0?{borderWidth:kind==='crayon'?2.4:2,borderColor:drawn!.craft.inks[1%drawn!.craft.inks.length],...(square?{borderRadius:0}:hand?{borderTopLeftRadius:22,borderTopRightRadius:9,borderBottomRightRadius:24,borderBottomLeftRadius:11}:null),...(kind==='stitch'?{borderStyle:'dashed' as const}:null)}:null;
 return <NativeInput maxFontSizeMultiplier={MAX_TEXT} {...props} style={drawn?[style,frame,drawn.fonts&&handwriting(style,drawn.craft.fonts)]:style}/>;
}
// Títulos con los colores de la fiesta: por letra, por palabra o de uno solo. El lector de pantalla lee la frase completa.
export function CrayonLetters({children}:{children:React.ReactNode}){
 const drawn=useDrawn();
 if(!drawn||typeof children!=='string')return <>{children}</>;
 const {letters,words}=drawn.craft;let k=0;
 return <>{(letters.length<2?[children]:words?children.split(/(\s+)/):[...children]).map((c,i)=><NativeText key={i} style={/^\s*$/.test(c)?undefined:{color:letters[k++%letters.length]}}>{c}</NativeText>)}</>;
}
