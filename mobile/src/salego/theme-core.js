'use strict';

// Appearance is a local preference, independent of identity, plans and catalog.
// Add future celebrations here with their own tokens; never date-switch a user's choice.
const palettes={
 dark:{dark:true,bg:'#181612',surface:'#26221F',stub:'#181612',ink:'#FAF6EE',muted:'#C4BEB4',line:'#4B473F',gold:'#E7BC6D',active:'#483927',input:'#26221F',green:'#208D4B',glow:'#503514',
  onAccent:'#241A0D',primaryGradient:['#FFE77F','#FFC247'],onPrimary:'#261B07',couponAccent:'#FFDF6D',headerGradient:['#181612','#181612','#503613','#4A3112','#2B2116','#181612'],
  logo:{foreground:'#FAF6EE',ribbon:'#E9BD70'}},
 light:{dark:false,bg:'#FAF6EE',surface:'#FFFFFF',stub:'#F7EEDC',ink:'#171719',muted:'#665F55',line:'#DDD5C7',gold:'#8A621B',active:'#F2E9D6',input:'#FFFFFF',green:'#277344',glow:'#F2DDA7',
  onAccent:'#FFFFFF',primaryGradient:['#FFE77F','#FFC247'],onPrimary:'#261B07',couponAccent:'#8A621B',headerGradient:['#FAF6EE','#FAF6EE','#F2DDA7','#F4E5BD','#FAF6EE','#FAF6EE'],
  logo:{foreground:'#171719',ribbon:'#E9BD70'}},
 christmas:{dark:false,bg:'#FAF5EC',surface:'#FFFDF7',stub:'#E9F0E6',ink:'#172C25',muted:'#525E52',line:'#D3DBCF',gold:'#235843',active:'#DFEADF',input:'#FFFDF7',green:'#277344',glow:'#DBE6CF',
  onAccent:'#FFFFFF',primaryGradient:['#8B263B','#672033'],onPrimary:'#FFF8EC',couponAccent:'#235843',headerGradient:['#FAF5EC','#FAF5EC','#DCE9D5','#EFDDC6','#FAF5EC','#FAF5EC'],
  logo:{foreground:'#174B38',ribbon:'#952D43'},
  season:{greeting:'¡Felices fiestas!',motif:'ornaments',colors:['#A12F45','#2D674E','#AF812E']}},
 'dia-del-nino':{dark:false,bg:'#FFF9EA',surface:'#FFFFFF',stub:'#FFEDB0',ink:'#2B2740',muted:'#575169',line:'#8A84A0',gold:'#B3202E',active:'#FFE27A',input:'#FFFFFF',green:'#1E7F3C',glow:'#CFE8FF',
  onAccent:'#FFFFFF',primaryGradient:['#FFC933','#FFC933'],onPrimary:'#2B2740',couponAccent:'#1B5FAE',headerGradient:['#FFF9EA','#FFF9EA','#E4F2FF','#E4F2FF','#FFF9EA','#FFF9EA'],
  logo:{foreground:'#1B5FAE',ribbon:'#F2A900'},
  // Con «crayon», drawn.tsx redibuja toda la app a mano usando estos colores.
  crayon:['#1B5FAE','#B3202E','#1E7F3C','#8A3FB0','#B4540A'],
  season:{greeting:'¡Feliz Día del Niño!',motif:'crayons',colors:['#E5383B','#2374C6','#F2A900']}},
 'new-year':{dark:true,bg:'#101827',surface:'#1B2638',stub:'#131F30',ink:'#F6F2EA',muted:'#C0CAD9',line:'#41516A',gold:'#F3D69B',active:'#2B3B55',input:'#1B2638',green:'#71D6A6',glow:'#263752',
  onAccent:'#182237',primaryGradient:['#F4DDA9','#DDB774'],onPrimary:'#182237',couponAccent:'#F8DEA5',headerGradient:['#101827','#101827','#263752','#283047','#192336','#101827'],
  logo:{foreground:'#F5DA9E',ribbon:'#C3D4EF'},
  season:{greeting:'¡Feliz Año Nuevo!',motif:'sparkles',colors:['#F5DA9E','#C3D4EF','#F6F2EA']}}
};
const options=[
 {id:'system',label:'Sistema',description:'Sigue el tema de tu teléfono'},
 {id:'light',label:'Claro',description:'Ink & Butter · luminoso'},
 {id:'dark',label:'Oscuro',description:'Ink & Butter · nocturno'},
 {id:'christmas',label:'Navidad',description:'Verde pino, borgoña y dorado'},
 {id:'new-year',label:'Año Nuevo',description:'Azul medianoche, champaña y plata'},
 {id:'dia-del-nino',label:'Día del Niño',description:'Dibujada a mano con crayones'}
];
const cleanTheme=value=>typeof value==='string'&&options.some(o=>o.id===value)?value:'dark';
const resolveTheme=(value,system)=>{const id=cleanTheme(value);return palettes[id==='system'?(system==='dark'?'dark':'light'):id]};
const themeLabel=value=>options.find(o=>o.id===cleanTheme(value)).label;
// Use only the two known fill roles in our own original SVG. No edits to path data,
// third-party marks, or the generated shared assets. If the asset format changes,
// return the official base variant instead of guessing how to recolor it.
function logoSvg(brand,p){
 const source=p.dark?brand.dark:brand.light;
 const foreground=p.dark?'#FAF6EE':'#171719',ribbon='#E9BD70';
 if(!source.includes('fill="'+foreground+'"')||!source.includes('fill="'+ribbon+'"'))return source;
 if(p.logo.foreground===foreground&&p.logo.ribbon===ribbon)return source;
 return source.replace(/fill="(#[0-9A-Fa-f]{6})"/g,(attribute,color)=>
  color===foreground?'fill="'+p.logo.foreground+'"':color===ribbon?'fill="'+p.logo.ribbon+'"':attribute);
}
module.exports={options,cleanTheme,resolveTheme,themeLabel,logoSvg};
