import React from 'react';
import Svg,{Path} from 'react-native-svg';
import {View as PlainView} from 'react-native';
import {Text} from './text';
import type {Palette} from './theme-types';

// Logos en vector, recortados a su contorno real. `icon` va sobre 100×100 con el fondo a sangre;
// `word` es el nombre original en blanco para la tarjeta. Las marcas son de cada banco.
type Shape=[string,string][];
type Logo={tone:string;icon:{bg:string;p:Shape};word:{box:string;ratio:number;p:Shape}};
export const bankLogos:Record<string,Logo>=require('./bank-logos.json');
// `name`: el logo es solo un símbolo, así que en la tarjeta va acompañado del nombre.
export const telecomLogos:Record<string,Logo&{name?:boolean}>=require('./telecom-logos.json');
const shapes=(p:Shape)=>p.map(([fill,d],i)=><Path key={i} d={d} fill={fill} fillRule="evenodd"/>);

export const BankMark=React.memo(function BankMark({bank,size=36,p}:{bank:string;size?:number;p:Palette}){
 const logo=bankLogos[bank];
 // Igual en las apariencias hechas a mano: el logo no se redibuja.
 return <PlainView style={{width:size,height:size,borderRadius:size*.24,backgroundColor:logo?logo.icon.bg:p.active,overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
  {logo?<Svg width={size} height={size} viewBox="0 0 100 100">{shapes(logo.icon.p)}</Svg>:<Text style={{fontWeight:'800',fontSize:size*.32,color:p.gold}}>{bank.split(' ').slice(0,2).map(s=>s[0]).join('')}</Text>}
 </PlainView>;
});
// Mismo peso visual para todos: los nombres largos van más bajos y los cortos más altos.
export function BankWord({bank}:{bank:string}){return <Word logo={bankLogos[bank]}/>}
export function TelecomWord({id}:{id:string}){return <Word logo={telecomLogos[id]}/>}
export const TelecomMark=React.memo(function TelecomMark({id,size=36}:{id:string;size?:number}){
 const logo=telecomLogos[id];if(!logo)return null;
 return <PlainView style={{width:size,height:size,borderRadius:size*.24,backgroundColor:logo.icon.bg,overflow:'hidden'}}><Svg width={size} height={size} viewBox="0 0 100 100">{shapes(logo.icon.p)}</Svg></PlainView>;
});
function Word({logo}:{logo?:Logo}){
 if(!logo)return null;
 const {ratio,box,p}=logo.word,height=Math.min(32,152/ratio,Math.sqrt(3200/ratio));
 return <Svg width={height*ratio} height={height} viewBox={box}>{shapes(p)}</Svg>;
}
