import React from 'react';
import {Text as NativeText,TextInput as NativeInput} from 'react-native';

// La letra sigue el tamaño elegido en el teléfono. El límite evita que las fichas se rompan con los tamaños más grandes.
export const MAX_TEXT=1.5;
export function Text(props:React.ComponentProps<typeof NativeText>){return <NativeText maxFontSizeMultiplier={MAX_TEXT} {...props}/>;}
export function TextInput(props:React.ComponentProps<typeof NativeInput>){return <NativeInput maxFontSizeMultiplier={MAX_TEXT} {...props}/>;}
