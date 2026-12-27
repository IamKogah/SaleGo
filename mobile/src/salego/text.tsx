import React from 'react';
import {StyleSheet,Text as NativeText,TextInput as NativeInput} from 'react-native';
import {FONTS,useDrawn} from './drawn';

// La letra sigue el tamaño elegido en el teléfono. El límite evita que las fichas se rompan con los tamaños más grandes.
export const MAX_TEXT=1.5;
// En la apariencia de crayones, cada peso usa su propia letra manuscrita y un tamaño que se lea igual de bien.
function handwriting(style:any,inherit:boolean){
 const s=StyleSheet.flatten(style)||{},size=typeof s.fontSize==='number'?s.fontSize:inherit?0:14,bold=Number(s.fontWeight)>=600||s.fontWeight==='bold';
 const title=bold&&size>=17,scale=title?.94:bold?1.12:1.14,px=size?Math.round(size*scale*10)/10:undefined;
 return {fontFamily:title?FONTS.title:bold?FONTS.bold:FONTS.body,fontWeight:'normal' as const,letterSpacing:title?0:.1,...(px?{fontSize:px,...(s.lineHeight?{lineHeight:Math.max(s.lineHeight,Math.round(px*1.3))}:{})}:{})};
}
export function Text({style,...props}:React.ComponentProps<typeof NativeText>){
 const drawn=useDrawn();
 return <NativeText maxFontSizeMultiplier={MAX_TEXT} {...props} style={drawn?.fonts?[style,handwriting(style,false)]:style}/>;
}
export function TextInput({style,...props}:React.ComponentProps<typeof NativeInput>){
 const drawn=useDrawn(),s=drawn?StyleSheet.flatten(style)||{}:null;
 // Bordes disparejos, como un cuadrado hecho a pulso.
 const wobble=s&&Number(s.borderWidth)>0?{borderWidth:2.4,borderColor:drawn!.p.crayon![1],borderTopLeftRadius:22,borderTopRightRadius:9,borderBottomRightRadius:24,borderBottomLeftRadius:11}:null;
 return <NativeInput maxFontSizeMultiplier={MAX_TEXT} {...props} style={drawn?[style,wobble,drawn.fonts&&handwriting(style,false)]:style}/>;
}
// Título con cada letra de un crayón distinto. El lector de pantalla lee la frase completa.
export function CrayonLetters({children}:{children:React.ReactNode}){
 const drawn=useDrawn();
 if(!drawn||typeof children!=='string')return <>{children}</>;
 const colors=drawn.p.crayon!;let k=0;
 return <>{[...children].map((c,i)=><NativeText key={i} style={/\s/.test(c)?undefined:{color:colors[k++%colors.length]}}>{c}</NativeText>)}</>;
}
