'use strict';
// Una apariencia por festividad, siempre elegida a mano. «craft» indica el material con que
// drawn.tsx redibuja la app; «inks» son contornos decorativos y «letters» los colores de los títulos.
const flat=(a,b=a)=>[a,a,b,b,a,a];
const light=v=>({dark:false,...v}),dark=v=>({dark:true,...v});
const palettes={
 'san-valentin':light({bg:'#FFF1F2',surface:'#FFFFFF',stub:'#FFDFE5',ink:'#3A1523',muted:'#6E4354',line:'#D98FA3',gold:'#A81C43',active:'#FFD6DE',input:'#FFFFFF',green:'#1E7F3C',glow:'#FFD6DE',onAccent:'#FFFFFF',primaryGradient:['#C8274F','#C8274F'],onPrimary:'#FFFFFF',couponAccent:'#A81C43',headerGradient:flat('#FFF1F2','#FFDFE5'),logo:{foreground:'#8E1B3D',ribbon:'#E8587C'},
  craft:{look:'valentine',smile:'#FFB3C4',kind:'paper',inks:['#C8274F','#B5476A','#C9704A'],edge:'#B5476A',letters:['#A81C43'],fonts:'valentine',texture:'paper',page:'paper'},season:{greeting:'¡Feliz San Valentín!',motif:'crafts',colors:['#C8274F','#F58CA6','#C9704A']}}),
 'vuelta-a-clases':light({bg:'#FBFCF7',surface:'#FFFFFF',stub:'#FFF2A8',ink:'#24304F',muted:'#4F5A78',line:'#5A6786',gold:'#1C4FA8',active:'#D3E6FF',input:'#FFFFFF',green:'#1E7F3C',glow:'#D3E6FF',onAccent:'#FFFFFF',primaryGradient:['#FFDF3D','#FFDF3D'],onPrimary:'#24304F',couponAccent:'#B3202E',headerGradient:flat('#FBFCF7','#EDF4FC'),logo:{foreground:'#1C4FA8',ribbon:'#F2A900'},
  craft:{look:'school',kind:'notebook',inks:['#3B4A6B'],edges:['#F58CA6','#7CC6A2','#FFC933','#86B9F0'],edge:'#F2A900',letters:['#1C4FA8'],fonts:'school',page:'grid'},season:{greeting:'¡Buena vuelta a clases!',motif:'crafts',colors:['#FFC933','#E5484D','#4C8BD9']}}),
 pascua:light({bg:'#F6FBF2',surface:'#FFFFFF',stub:'#FBE3EF',ink:'#33364F',muted:'#555A78',line:'#8DB59C',gold:'#74389A',active:'#EADFF8',input:'#FFFFFF',green:'#1E7F3C',glow:'#DDF1E0',onAccent:'#FFFFFF',primaryGradient:['#A9DDB6','#A9DDB6'],onPrimary:'#1F3D2A',couponAccent:'#74389A',headerGradient:flat('#F6FBF2','#E3F3F9'),logo:{foreground:'#74389A',ribbon:'#7CC6A2'},
  craft:{look:'easter',kind:'watercolor',inks:['#5E9E78','#A768B8','#5C93C9','#D9903F'],edge:'#7E68A8',letters:['#74389A','#2F7A55','#2C6DA3','#A85A10'],fonts:'easter',texture:'paper',page:'paper'},season:{greeting:'¡Feliz Pascua!',motif:'crafts',colors:['#CBB4F0','#FFD9A0','#7CC6A2']}}),
 'dia-de-la-madre':light({bg:'#F8EFE4',surface:'#FFFBF4',stub:'#F5E0D6',ink:'#43262B',muted:'#6B4A51',line:'#C08A86',gold:'#932A48',active:'#F6DAD7',input:'#FFFBF4',green:'#1F7A3C',glow:'#F6DAD7',onAccent:'#FFFFFF',primaryGradient:['#A53C5C','#A53C5C'],onPrimary:'#FFFFFF',couponAccent:'#932A48',headerGradient:flat('#F8EFE4','#F5E0D6'),logo:{foreground:'#932A48',ribbon:'#D98C5F'},
  craft:{look:'mother',kind:'stitch',inks:['#B5475F','#5B8A5A','#C58A2B','#6C74B5'],edge:'#F7D9C9',letters:['#932A48'],fonts:'mother',texture:'linen',page:'linen'},season:{greeting:'¡Feliz Día, mamá!',motif:'crafts',colors:['#B5475F','#C58A2B','#6C74B5']}}),
 'dia-del-padre':dark({bg:'#10375C',surface:'#174873',stub:'#0F3152',ink:'#F4F9FF',muted:'#C6DAEC',line:'#8FB7DB',gold:'#FFD66B',active:'#1F5A87',input:'#174873',green:'#7FE0A8',glow:'#1F5A87',onAccent:'#10375C',primaryGradient:['#FFD66B','#FFD66B'],onPrimary:'#10375C',couponAccent:'#FFD66B',headerGradient:flat('#10375C','#174873'),logo:{foreground:'#F4F9FF',ribbon:'#FFD66B'},
  craft:{look:'father',smile:'#C98A00',kind:'blueprint',inks:['#CFE5FA'],edge:'#CFE5FA',letters:['#F4F9FF'],fonts:'father',page:'blue'},season:{greeting:'¡Feliz Día, papá!',motif:'crafts',colors:['#FFD66B','#CFE5FA','#7FB6E2']}}),
 invierno:light({bg:'#E9F2F9',surface:'#FFFFFF',stub:'#DCEAF5',ink:'#1D3349',muted:'#476077',line:'#7FA6C4',gold:'#9C2137',active:'#F9DCE0',input:'#FFFFFF',green:'#1E7F3C',glow:'#DCEAF5',onAccent:'#FFFFFF',primaryGradient:['#A3263B','#A3263B'],onPrimary:'#FFFFFF',couponAccent:'#1B557F',headerGradient:flat('#E9F2F9','#D5E6F3'),logo:{foreground:'#1B557F',ribbon:'#A3263B'},
  craft:{look:'winter',smile:'#FF9DAA',kind:'knit',inks:['#A3263B','#1F5C8C','#2F7A5B'],edge:'#FFFFFF',letters:['#1B557F'],fonts:'winter',texture:'knit',page:''},season:{greeting:'¡Llegó el invierno!',motif:'crafts',colors:['#A3263B','#1F5C8C','#2F7A5B']}}),
 'fiestas-patrias':light({bg:'#FFF8EA',surface:'#FFFFFF',stub:'#DFE9F9',ink:'#1E2A44',muted:'#4F5974',line:'#1D4E9E',gold:'#AD1C28',active:'#FFE1DE',input:'#FFFFFF',green:'#1E7F3C',glow:'#DFE9F9',onAccent:'#FFFFFF',primaryGradient:['#1D4E9E','#1D4E9E'],onPrimary:'#FFFFFF',couponAccent:'#1D4E9E',headerGradient:flat('#FFF8EA','#DFE9F9'),logo:{foreground:'#1D4E9E',ribbon:'#C62631'},
  craft:{look:'patrias',smile:'#FFFFFF',kind:'picado',inks:['#C62631','#1D4E9E','#1E7F4B','#D98A1F'],edge:'#1D4E9E',letters:['#AD1C28','#1D4E9E'],words:true,fonts:'patrias',texture:'paper',page:'paper'},season:{greeting:'¡Felices Fiestas Patrias!',motif:'crafts',colors:['#C62631','#FFFFFF','#1D4E9E']}}),
 halloween:dark({bg:'#1B1030',surface:'#2A1A45',stub:'#3A2359',ink:'#FBF4FF',muted:'#D3C3E8',line:'#8A5FC0',gold:'#FFA24D',active:'#44286B',input:'#2A1A45',green:'#8BE08B',glow:'#44286B',onAccent:'#241037',primaryGradient:['#FF9A3D','#FF9A3D'],onPrimary:'#241037',couponAccent:'#FFB25E',headerGradient:flat('#1B1030','#33204F'),logo:{foreground:'#FBF4FF',ribbon:'#FF9A3D'},
  craft:{look:'halloween',kind:'spooky',inks:['#FF9A3D','#A77BE0','#7BCF7B'],edge:'#A77BE0',letters:['#FFA24D'],fonts:'halloween',page:''},season:{greeting:'¡Feliz Halloween!',motif:'crafts',colors:['#FF9A3D','#A77BE0','#7BCF7B']}}),
 retro:dark({bg:'#12122B',surface:'#1E1E45',stub:'#2A2A5C',ink:'#F5F5FF',muted:'#C6C6E8',line:'#6C6CD0',gold:'#FFD83D',active:'#36367A',input:'#1E1E45',green:'#3DE08A',glow:'#2A2A5C',onAccent:'#12122B',primaryGradient:['#3DE08A','#3DE08A'],onPrimary:'#0B2A1B',couponAccent:'#4DE3FF',headerGradient:flat('#12122B','#1E1E45'),logo:{foreground:'#F5F5FF',ribbon:'#FFD83D'},
  craft:{look:'retro',smile:'#C98A00',kind:'pixel',inks:['#4DE3FF','#FF5FA2','#FFD83D','#3DE08A'],edge:'#F5F5FF',letters:['#4DE3FF','#FF7DB3','#FFD83D','#3DE08A'],words:true,fonts:'retro',page:'scan'},season:{greeting:'¡Modo retro activado!',motif:'crafts',colors:['#4DE3FF','#FF5FA2','#FFD83D']}}),
 'dia-del-nino':light({bg:'#FFF9EA',surface:'#FFFFFF',stub:'#FFEDB0',ink:'#2B2740',muted:'#575169',line:'#8A84A0',gold:'#B3202E',active:'#FFE27A',input:'#FFFFFF',green:'#1E7F3C',glow:'#CFE8FF',onAccent:'#FFFFFF',primaryGradient:['#FFC933','#FFC933'],onPrimary:'#2B2740',couponAccent:'#1B5FAE',headerGradient:flat('#FFF9EA','#E4F2FF'),logo:{foreground:'#1B5FAE',ribbon:'#F2A900'},
  craft:{look:'kids',kind:'crayon',inks:['#1B5FAE','#B3202E','#1E7F3C','#8A3FB0','#B4540A'],edge:'#B4540A',letters:['#1B5FAE','#B3202E','#1E7F3C','#8A3FB0','#B4540A'],fonts:'crayon',texture:'grain',page:'grain'},season:{greeting:'¡Feliz Día del Niño!',motif:'crafts',colors:['#E5383B','#2374C6','#F2A900']}}),
};
const options=[
 {id:'san-valentin',label:'San Valentín',month:'Febrero',description:'Cartitas de papel recortado'},
 {id:'vuelta-a-clases',label:'Vuelta a clases',month:'Marzo',description:'Cuaderno, lápiz y destacador'},
 {id:'pascua',label:'Pascua',month:'Abril',description:'Acuarelas, huevitos y conejos'},
 {id:'dia-de-la-madre',label:'Día de la Madre',month:'Mayo',description:'Flores bordadas sobre tela'},
 {id:'dia-del-padre',label:'Día del Padre',month:'Junio',description:'Plano de taller en papel azul'},
 {id:'invierno',label:'Invierno',month:'Julio',description:'Lana tejida, nieve y chocolate'},
 {id:'dia-del-nino',label:'Día del Niño',month:'Agosto',description:'Dibujada a mano con crayones'},
 {id:'fiestas-patrias',label:'Fiestas Patrias',month:'Septiembre',description:'Volantines y papel picado'},
 {id:'halloween',label:'Halloween',month:'Octubre',description:'Noche morada y calabazas'},
 {id:'retro',label:'Videojuego retro',month:'Noviembre',description:'Todo en píxeles'},
];
module.exports={palettes,options};
