import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';
import {Image,LayoutChangeEvent,Pressable as NativePressable,StyleSheet,View as NativeView} from 'react-native';
import {LinearGradient as NativeGradient} from 'expo-linear-gradient';
import {loadAsync} from 'expo-font';
import Svg,{Path,SvgXml} from 'react-native-svg';
import {crayonCore} from './crayon-types';
import type {Palette} from './theme-types';

// Modo crayón. View, Pressable y LinearGradient de aquí son los normales, salvo en una apariencia
// con «crayon»: entonces cada tarjeta, botón y línea se redibuja a mano con sus mismos colores.
type Drawn={p:Palette;fonts:boolean};
const Context=createContext<Drawn|null>(null);
export const FONTS={title:'SaleGoCrayonTitle',bold:'SaleGoCrayonBold',body:'SaleGoCrayonBody'};
export const useDrawn=()=>useContext(Context);
let loading:Promise<void>|null=null,loaded=false;
export function DrawnProvider({p,letters=true,children}:{p:Palette;letters?:boolean;children:React.ReactNode}){
 const [fonts,setFonts]=useState(loaded),on=!!p.crayon;
 useEffect(()=>{
  if(!on||!letters||loaded)return;
  let live=true;
  // La letra se descarga solo al elegir esta apariencia. Si falla, queda la letra normal.
  (loading??=loadAsync({[FONTS.title]:require('../../assets/crayon/FingerPaint_400Regular.ttf'),[FONTS.bold]:require('../../assets/crayon/GochiHand_400Regular.ttf'),[FONTS.body]:require('../../assets/crayon/Schoolbell_400Regular.ttf')}).then(()=>{loaded=true}).catch(()=>{loading=null})).then(()=>{if(live&&loaded)setFonts(true)});
  return()=>{live=false};
 },[on,letters]);
 const ready=fonts||loaded,value=useMemo(()=>on?{p,fonts:ready}:null,[on,p,ready]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
// Con letra clara encima, el grano del crayón va más suave para que se lea bien.
const deep=(c:string)=>/^#[0-9a-f]{6}$/i.test(c)&&(parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11)<150;
const clear=(c:unknown)=>!c||c==='transparent'||(typeof c==='string'&&/^#(?:[0-9a-f]{6}00|[0-9a-f]{3}0)$/i.test(c));
const grain=require('../../assets/crayon/grain.png');
export function Grain({opacity=.62,radius=0}:{opacity?:number;radius?:number}){return <Image source={grain} resizeMode="repeat" accessible={false} style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',opacity,borderRadius:radius}}/>}
type Look={fill:string;stroke:string;radius:number;bw:number;top:string};
function read(style:any,p:Palette):Look|null{
 const s=StyleSheet.flatten(style)||{};
 const bw=typeof s.borderWidth==='number'?s.borderWidth:0,bg=s.backgroundColor as string;
 const top=!bw&&s.borderTopWidth>0?String(s.borderTopColor||s.borderColor||p.line):'';
 const stroke=bw>0&&!clear(s.borderColor)&&s.borderStyle!=='dashed'?String(s.borderColor||p.line):'';
 // El papel es uno solo: los fondos de pantalla completos no se rayan.
 const fill=clear(bg)||(bg===p.bg&&!stroke)||/^#(?:[0-9a-f]{8}|[0-9a-f]{4})$/i.test(bg)?'':String(bg);
 if(!stroke&&!fill&&!top)return null;
 const r=typeof s.borderRadius==='number'?s.borderRadius:Math.max(s.borderTopLeftRadius||0,0);
 // Una caja blanca sobre papel necesita contorno para verse dibujada.
 return {fill,stroke:stroke&&stroke!==fill?stroke:(r>=12&&(fill===p.surface||fill===p.input)?p.line:''),radius:r,bw,top};
}
// Cada tarjeta toma un crayón distinto, siempre el mismo para el mismo tamaño y lugar.
const crayon=(p:Palette,seed:number)=>p.crayon![seed%p.crayon!.length];
function Sketch({look,size,p,id}:{look:Look;size:{w:number;h:number};p:Palette;id:string}){
 const {w,h}=size,seed=crayonCore.hash(id+Math.round(w/4)+look.fill);
 if(look.top&&!look.fill&&!look.stroke)return <NativeView pointerEvents="none" style={{position:'absolute',left:0,top:-3.5,width:w,height:6}}><Svg width={w} height={6}><Path d={crayonCore.rule(w,seed)} fill="none" stroke={crayon(p,seed)} strokeOpacity={.55} strokeWidth={2.2} strokeLinecap="round"/></Svg></NativeView>;
 if(h<=3||w<=3){const long=Math.max(w,h),flat=w>=h;return <NativeView pointerEvents="none" style={{position:'absolute',left:flat?0:-2.5,top:flat?-2.5:0,width:flat?w:6,height:flat?6:h}}><Svg width={flat?w:6} height={flat?6:h}><Path d={crayonCore.rule(long,seed)} transform={flat?undefined:'matrix(0 1 1 0 0 0)'} fill="none" stroke={crayon(p,seed)} strokeOpacity={.55} strokeWidth={2.2} strokeLinecap="round"/></Svg></NativeView>}
 const f=crayonCore.frame(w,h,look.radius,seed),white=look.fill===p.surface||look.fill===p.input||look.fill===p.bg,thin=Math.min(w,h)<34;
 const ink=look.stroke===p.line?crayon(p,seed):look.stroke;
 return <NativeView pointerEvents="none" style={{position:'absolute',left:-look.bw,top:-look.bw,width:w,height:h,zIndex:-1}}>
  <Svg width={w} height={h} style={{position:'absolute'}}>
   {!!look.fill&&<Path d={f.fill} fill={look.fill} fillOpacity={white?1:deep(look.fill)?.92:.78}/>}
   {!!look.fill&&!white&&!!f.hatch&&<Path d={f.hatch} fill="none" stroke={look.fill} strokeOpacity={.75} strokeWidth={thin?3.4:6} strokeLinejoin="round" strokeLinecap="round"/>}
   {!!look.stroke&&<Path d={f.line} fill="none" stroke={ink} strokeWidth={thin?1.8:2.8} strokeLinecap="round" strokeLinejoin="round"/>}
   {!!look.stroke&&!thin&&<Path d={f.again} fill="none" stroke={ink} strokeOpacity={.5} strokeWidth={1.7} strokeLinecap="round"/>}
  </Svg>
  <Grain opacity={white?.75:deep(look.fill)?.2:.5} radius={look.radius}/>
 </NativeView>;
}
function useSketch(style:any,onLayout:((e:LayoutChangeEvent)=>void)|null|undefined){
 const drawn=useContext(Context),id=React.useId(),[size,setSize]=useState<{w:number;h:number}|null>(null);
 const look=drawn?read(style,drawn.p):null;
 if(!drawn)return null;
 const measure=(e:LayoutChangeEvent)=>{const {width:w,height:h}=e.nativeEvent.layout;setSize(v=>v&&Math.abs(v.w-w)<.6&&Math.abs(v.h-h)<.6?v:{w,h});onLayout?.(e)};
 const tiny=!!size&&Math.max(size.w,size.h)<13&&Math.min(size.w,size.h)>3;
 const hide=look&&size&&!tiny?{...(look.fill||!clear((StyleSheet.flatten(style)||{}).backgroundColor)?{backgroundColor:'transparent'}:null),borderColor:'transparent',borderTopColor:'transparent'}:null;
 return {measure,hide,art:look&&size&&!tiny?<Sketch look={look} size={size} p={drawn.p} id={id}/>:null};
}
export function View({style,onLayout,children,...rest}:React.ComponentProps<typeof NativeView>&{ref?:React.Ref<NativeView>}){
 const s=useSketch(style,onLayout);
 if(!s)return <NativeView style={style} onLayout={onLayout} {...rest}>{children}</NativeView>;
 return <NativeView {...rest} onLayout={s.measure} style={[style,s.hide]}>{s.art}{children}</NativeView>;
}
export function Pressable({style,onLayout,children,...rest}:React.ComponentProps<typeof NativePressable>&{children?:React.ReactNode}){
 const flat=typeof style==='function'?style({pressed:false} as never):style,s=useSketch(flat,onLayout);
 if(!s)return <NativePressable style={style} onLayout={onLayout} {...rest}>{children}</NativePressable>;
 return <NativePressable {...rest} onLayout={s.measure} style={typeof style==='function'?state=>[style(state),s.hide]:[style,s.hide]}>{s.art}{children}</NativePressable>;
}
// Un crayón no hace degradados: queda el color parejo del botón o tarjeta.
export function LinearGradient(props:React.ComponentProps<typeof NativeGradient>){return useContext(Context)?null:<NativeGradient {...props}/>}

// Cielo, sol y pasto detrás del contenido.
const cloud='M6 34Q-2 20 14 18Q18 2 36 8Q50 -4 62 10Q82 8 80 24Q92 34 76 38H14Q8 38 6 34Z';
export function CrayonScene({width}:{width:number}){
 const drawn=useContext(Context),w=Math.max(320,Math.round(width));
 const art=useMemo(()=>{
  const line=(d:string,color:string,sw=4,o=1)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shape=(d:string,fill:string,stroke:string,o=1)=>`<path d="${d}" fill="${fill}" fill-opacity="${o}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`;
  const sx=w<700?w*.565:w*.8,rays=Array.from({length:11},(_,i)=>{const a=i*Math.PI*2/11+.2;return `M${sx+27*Math.cos(a)} ${34+27*Math.sin(a)}L${sx+(i%2?37:43)*Math.cos(a)} ${34+(i%2?37:43)*Math.sin(a)}`}).join('');
  const bow=['#E5383B','#F48C06','#F2C200','#2B9348','#2374C6','#8E4EC6'].map((c,i)=>{const r=150-i*11;return line(`M${w-r} 262A${r} ${r} 0 0 1 ${w+30} ${262-Math.sqrt(Math.max(0,r*r-900))}`,c,9,.34)}).join('');
  const sky=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 300">${bow}<path d="M${sx-20} 34A20 20 0 1 1 ${sx+20} 34A20 20 0 1 1 ${sx-20} 34Z" fill="#FFD23F" stroke="#F48C06" stroke-width="3"/>${line(rays,'#F48C06',4)}${line(`M${sx-7} 29v3M${sx+7} 29v3M${sx-8} 39Q${sx} 47 ${sx+8} 39`,'#7A3E00',2.6)}<g transform="translate(${w*.76} 68) scale(.75)">${shape(cloud,'#CFE8FF','#5AA0DC',.8)}</g><g transform="translate(-26 150) scale(.7)">${shape(cloud,'#CFE8FF','#5AA0DC',.6)}</g></svg>`;
  let blades='';for(let x=2;x<w;x+=9)blades+=`M${x} 150L${x+(x*7%9)-4} ${118+(x*13%17)}`;
  const flower=(x:number,c:string)=>line(`M${x} 148V112`,'#2B9348',3)+[0,1,2,3,4].map(i=>{const a=i*Math.PI*2/5,cx=x+8*Math.cos(a),cy=106+8*Math.sin(a);return `<path d="M${cx-6} ${cy}A6 6 0 1 1 ${cx+6} ${cy}A6 6 0 1 1 ${cx-6} ${cy}Z" fill="${c}"/>`}).join('')+`<path d="M${x-5} 106A5 5 0 1 1 ${x+5} 106A5 5 0 1 1 ${x-5} 106Z" fill="#FFD23F"/>`;
  const hx=w*.12,house=shape(`M${hx} 148V100H${hx+56}V148Z`,'#FFE08A','#8A4B16',.9)+shape(`M${hx-8} 102L${hx+28} 66L${hx+64} 102Z`,'#F0606A','#A61E2B',.9)+shape(`M${hx+20} 148V122H${hx+36}V148Z`,'#A9713B','#6B3F16')+shape(`M${hx+40} 108H${hx+51}V119H${hx+40}Z`,'#CFE8FF','#2374C6');
  const ground=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 200"><path d="M-8 146H${w+8}V210H-8Z" fill="#8FD08F"/>${line(blades,'#3FA34D',5,.8)}<g opacity=".5">${house}${flower(w*.42,'#E573B5')}${flower(w*.62,'#8E4EC6')}${flower(w*.9,'#F48C06')}</g></svg>`;
  return {sky:crayonCore.redraw(sky,1.3),ground:crayonCore.redraw(ground,1.1)};
 },[w]);
 if(!drawn)return null;
 return <NativeView pointerEvents="none" accessible={false} style={{position:'absolute',top:0,left:0,right:0,bottom:0,overflow:'hidden'}}>
  <SvgXml xml={art.sky} width={w} height={300} style={{position:'absolute',top:0,left:0}}/>
  <SvgXml xml={art.ground} width={w} height={200} style={{position:'absolute',bottom:0,left:0}}/>
  <Grain opacity={.7}/>
 </NativeView>;
}
