'use strict';
// Anotar rápido: «2 kg de arroz» pasa a nombre, cantidad y rubro. El rubro es una sugerencia que se puede editar.
const core=require('./core');
const WORDS=[
 ['Farmacias',['remedio','remedios','paracetamol','ibuprofeno','aspirina','jarabe','vitamina','vitaminas','curita','curitas','alcohol gel','termometro','mascarilla','mascarillas','protector solar']],
 ['Combustible',['bencina','petroleo','diesel','parafina']],
 ['Hogar',['ampolleta','ampolletas','sabanas','toallas','sarten','olla','cortina','cortinas','silla','mesa','lampara','taladro','pintura']],
 ['Compras',['zapatillas','zapatos','polera','pantalon','chaqueta','regalo','regalos','cuaderno','cuadernos','juguete','juguetes','audifonos','cargador']],
];
const has=(text,word)=>(' '+text+' ').includes(' '+word+' ');
const guess=name=>{const t=core.norm(name).replace(/[^a-z0-9ñ ]/g,' ').replace(/\s+/g,' ').trim();return WORDS.find(([,list])=>list.some(w=>has(t,w)))?.[0]||'Súper'};
function parse(text){
 const value=String(text||'').replace(/\s+/g,' ').trim().slice(0,130);
 if(!value)return null;
 const m=value.match(/^(\d{1,4}(?:[.,]\d{1,2})?)\s*(kg|kilos?|gr?|gramos|lt|l|litros?|ml|cc|unidades|un|packs?|cajas?|bolsas?|botellas?|latas?|x)?\s+(?:de\s+)?(\D.*)$/i);
 const name=(m?m[3]:value).slice(0,100),unit=m&&m[2]&&m[2].toLowerCase()!=='x'?' '+m[2].toLowerCase():'';
 return {name:name[0].toUpperCase()+name.slice(1),quantity:m?m[1]+unit:'',category:guess(name)};
}
module.exports={parse,guess};
