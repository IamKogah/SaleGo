import React from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {useDrawn} from './drawn';
import {RefIcon,RefIconName} from './ReferenceUI';
// Íconos de Ionicons; en la apariencia de crayones se cambian por su versión dibujada, si existe.
const drawn:Record<string,RefIconName>={'close-circle-outline':'close','close-circle':'close','checkbox-outline':'boxOn','square-outline':'box','checkmark-circle':'done','radio-button-on':'radioOn','radio-button-off':'radio','chevron-forward':'right','card-outline':'card','star':'star','star-outline':'star','location-outline':'pin','phone-portrait-outline':'phone'};
export default function Glyph(props:React.ComponentProps<typeof Ionicons>){
 const on=useDrawn(),name=drawn[String(props.name)];
 return on&&name?<RefIcon name={name} color={String(props.color||on.p.ink)} size={props.size||22} filled={props.name==='star'}/>:<Ionicons {...props}/>;
}
Glyph.glyphMap=Ionicons.glyphMap;
