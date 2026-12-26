'use strict';

// Appearance is a local preference, independent of identity, plans and catalog.
// Add future celebrations here with their own tokens; never date-switch a user's choice.
const palettes={
 dark:{dark:true,bg:'#181612',surface:'#26221F',stub:'#181612',ink:'#FAF6EE',muted:'#C4BEB4',line:'#4B473F',gold:'#E7BC6D',active:'#483927',input:'#26221F',green:'#208D4B',glow:'#503514',
  onAccent:'#241A0D',primaryGradient:['#FFE77F','#FFC247'],onPrimary:'#261B07',couponAccent:'#FFDF6D',headerGradient:['#181612','#181612','#503613','#4A3112','#2B2116','#181612']},
 light:{dark:false,bg:'#FAF6EE',surface:'#FFFFFF',stub:'#F7EEDC',ink:'#171719',muted:'#665F55',line:'#DDD5C7',gold:'#8A621B',active:'#F2E9D6',input:'#FFFFFF',green:'#277344',glow:'#F2DDA7',
  onAccent:'#FFFFFF',primaryGradient:['#FFE77F','#FFC247'],onPrimary:'#261B07',couponAccent:'#8A621B',headerGradient:['#FAF6EE','#FAF6EE','#F2DDA7','#F4E5BD','#FAF6EE','#FAF6EE']},
 christmas:{dark:false,bg:'#FAF5EC',surface:'#FFFDF7',stub:'#E9F0E6',ink:'#172C25',muted:'#525E52',line:'#D3DBCF',gold:'#235843',active:'#DFEADF',input:'#FFFDF7',green:'#277344',glow:'#DBE6CF',
  onAccent:'#FFFFFF',primaryGradient:['#8B263B','#672033'],onPrimary:'#FFF8EC',couponAccent:'#235843',headerGradient:['#FAF5EC','#FAF5EC','#DCE9D5','#EFDDC6','#FAF5EC','#FAF5EC'],
  season:{greeting:'¡Felices fiestas!',ornaments:['#A12F45','#2D674E','#AF812E']}}
};
const options=[
 {id:'system',label:'Sistema',description:'Sigue el tema de tu teléfono'},
 {id:'light',label:'Claro',description:'Ink & Butter · luminoso'},
 {id:'dark',label:'Oscuro',description:'Ink & Butter · nocturno'},
 {id:'christmas',label:'Navidad',description:'Verde pino, borgoña y dorado'}
];
const cleanTheme=value=>typeof value==='string'&&options.some(o=>o.id===value)?value:'dark';
const resolveTheme=(value,system)=>{const id=cleanTheme(value);return palettes[id==='system'?(system==='dark'?'dark':'light'):id]};
const themeLabel=value=>options.find(o=>o.id===cleanTheme(value)).label;
module.exports={options,cleanTheme,resolveTheme,themeLabel};
