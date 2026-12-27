import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';
import {Image,LayoutChangeEvent,Platform,Pressable as NativePressable,StyleSheet,View as NativeView} from 'react-native';
import {LinearGradient as NativeGradient} from 'expo-linear-gradient';
import {loadAsync} from 'expo-font';
import Svg,{G,Path,SvgXml} from 'react-native-svg';
import {crayonCore} from './crayon-types';
import {craftCore,Layer,seasonalArt} from './craft-types';
import type {Craft,Palette} from './theme-types';

// Apariencias hechas a mano. View, Pressable y LinearGradient de aquí son los normales, salvo en una
// apariencia con «craft»: entonces cada tarjeta, botón y línea se rehace con su material y sus mismos colores.
type Drawn={p:Palette;craft:Craft;fonts:boolean};
const Context=createContext<Drawn|null>(null);
export const useDrawn=()=>useContext(Context);
// Los números deben leerse sin dudas: por eso Retro usa letras con un 5 y un 0 bien claros.
// Letra de cada apariencia: [archivo, escala]. Lo que no aparece usa la letra normal del teléfono.
type Face=readonly [string,number];
export const FONTSETS:Record<string,{title:Face;bold?:Face;body?:Face}>={
 crayon:{title:['FingerPaint',.94],bold:['GochiHand',1.12],body:['Schoolbell',1.14]},
 school:{title:['PermanentMarker',.88],bold:['GochiHand',1.12],body:['Schoolbell',1.14]},
 valentine:{title:['Satisfy',1.16]},mother:{title:['Courgette',.98]},
 easter:{title:['BubblegumSans',1.1],bold:['BubblegumSans',1.14]},
 father:{title:['ArchitectsDaughter',.98]},
 winter:{title:['SnigletBold',.94]},
 patrias:{title:['LondrinaSolid',1.14],bold:['LondrinaSolid',1.17]},
 halloween:{title:['Creepster',1.14]},
 retro:{title:['PressStart2P',.66],bold:['VT323',1.36],body:['VT323',1.3]},
};
export const family=(name:string)=>'SaleGo'+name;
const FILES:Record<string,()=>number>={
 FingerPaint:()=>require('../../assets/craft/FingerPaint_400Regular.ttf'),GochiHand:()=>require('../../assets/craft/GochiHand_400Regular.ttf'),Schoolbell:()=>require('../../assets/craft/Schoolbell_400Regular.ttf'),
 PermanentMarker:()=>require('../../assets/craft/PermanentMarker_400Regular.ttf'),Satisfy:()=>require('../../assets/craft/Satisfy_400Regular.ttf'),Courgette:()=>require('../../assets/craft/Courgette_400Regular.ttf'),
 BubblegumSans:()=>require('../../assets/craft/BubblegumSans_400Regular.ttf'),ArchitectsDaughter:()=>require('../../assets/craft/ArchitectsDaughter_400Regular.ttf'),SnigletBold:()=>require('../../assets/craft/Sniglet_800ExtraBold.ttf'),
 LondrinaSolid:()=>require('../../assets/craft/LondrinaSolid_400Regular.ttf'),Creepster:()=>require('../../assets/craft/Creepster_400Regular.ttf'),PressStart2P:()=>require('../../assets/craft/PressStart2P_400Regular.ttf'),VT323:()=>require('../../assets/craft/VT323_400Regular.ttf'),
};
const TILES:Record<string,number>={grain:require('../../assets/craft/grain.png'),paper:require('../../assets/craft/paper.png'),linen:require('../../assets/craft/linen.png'),knit:require('../../assets/craft/knit.png'),grid:require('../../assets/craft/grid.png'),blue:require('../../assets/craft/blue.png'),scan:require('../../assets/craft/scan.png')};
const loaded=new Set<string>(),loading=new Map<string,Promise<void>>();
function loadSet(id:string){
 if(!loading.has(id)){
  const names=[...new Set(Object.values(FONTSETS[id]||{}).map(f=>f[0]))];
  loading.set(id,loadAsync(Object.fromEntries(names.map(n=>[family(n),FILES[n]()]))).then(()=>{loaded.add(id)}).catch(()=>{loading.delete(id)}));
 }
 return loading.get(id)!;
}
export function DrawnProvider({p,letters=true,children}:{p:Palette;letters?:boolean;children:React.ReactNode}){
 const craft=p.craft,id=craft?.fonts||'',[,refresh]=useState(0);
 useEffect(()=>{
  if(!id||!letters||loaded.has(id))return;
  let live=true;
  // La letra se descarga solo al elegir esa apariencia. Si falla, queda la letra normal.
  void loadSet(id).then(()=>{if(live)refresh(v=>v+1)});
  return()=>{live=false};
 },[id,letters]);
 const fonts=loaded.has(id),value=useMemo(()=>craft?{p,craft,fonts}:null,[p,craft,fonts]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
// Con letra clara encima, el grano del crayón va más suave para que se lea bien.
const deep=(c:string)=>/^#[0-9a-f]{6}$/i.test(c)&&(parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11)<150;
const clear=(c:unknown)=>!c||c==='transparent'||(typeof c==='string'&&/^#(?:[0-9a-f]{6}00|[0-9a-f]{3}0)$/i.test(c));
export function Tile({name,opacity=1,radius=0}:{name:string;opacity?:number;radius?:number}){return TILES[name]?<Image source={TILES[name]} resizeMode="repeat" accessible={false} style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',opacity,borderRadius:radius}}/>:null}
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
// Cada tarjeta toma una tinta distinta, siempre la misma para el mismo tamaño y lugar.
const pick=(list:readonly string[],seed:number)=>list[seed%list.length];
const Layers=({list}:{list:Layer[]})=><>{list.map((l,i)=><Path key={i} d={l.d} transform={l.dy?`translate(0 ${l.dy})`:undefined} fill={l.fill||'none'} fillOpacity={l.o} stroke={l.stroke||'none'} strokeOpacity={l.o} strokeWidth={l.w||0} strokeDasharray={l.dash} strokeLinecap={l.butt?'butt':'round'} strokeLinejoin={l.butt?'miter':'round'}/>)}</>;
const VEIL:Record<string,[number,number,number]>={grain:[.75,.2,.5],paper:[.7,.6,1],linen:[.8,.5,.8],knit:[0,.8,.4]};
function Sketch({look,size,d,id}:{look:Look;size:{w:number;h:number};d:Drawn;id:string}){
 const {w,h}=size,{p,craft}=d,seed=crayonCore.hash(id+Math.round(w/4)+look.fill),tint=pick(craft.inks,seed);
 const flat=w>=h,line=(length:number,style:object,turn=false)=><NativeView pointerEvents="none" style={[{position:'absolute'},style]}><Svg width={turn?6:length} height={turn?length:6}><G transform={turn?'matrix(0 1 1 0 0 0)':undefined}><Layers list={craftCore.rule(craft.kind,length,seed,tint)}/></G></Svg></NativeView>;
 if(look.top&&!look.fill&&!look.stroke)return line(w,{left:0,top:-3.5,width:w,height:6});
 if(h<=3||w<=3)return line(Math.max(w,h),{left:flat?0:-2.5,top:flat?-2.5:0,width:flat?w:6,height:flat?6:h},!flat);
 const base=look.fill===p.surface||look.fill===p.input||look.fill===p.bg,dim=deep(look.fill);
 const list=craftCore.layers(craft.kind,w,h,look.radius,seed,{fill:look.fill,stroke:look.stroke===p.line?tint:look.stroke,base,deep:dim,edge:craft.edges?pick(craft.edges,seed):craft.edge,paper:p.surface});
 const veil=craft.texture&&look.fill?VEIL[craft.texture]?.[base?0:dim?1:2]:0;
 return <NativeView pointerEvents="none" style={{position:'absolute',left:-look.bw,top:-look.bw,width:w,height:h,zIndex:-1}}>
  <Svg width={w} height={h} style={{position:'absolute'}}><Layers list={list}/></Svg>
  {!!veil&&<Tile name={craft.texture!} opacity={veil} radius={look.radius}/>}
 </NativeView>;
}
function useSketch(style:any,onLayout:((e:LayoutChangeEvent)=>void)|null|undefined){
 const drawn=useContext(Context),id=React.useId(),[size,setSize]=useState<{w:number;h:number}|null>(null);
 const look=drawn?read(style,drawn.p):null;
 if(!drawn)return null;
 const measure=(e:LayoutChangeEvent)=>{const {width:w,height:h}=e.nativeEvent.layout;setSize(v=>v&&Math.abs(v.w-w)<.6&&Math.abs(v.h-h)<.6?v:{w,h});onLayout?.(e)};
 const tiny=!!size&&Math.max(size.w,size.h)<13&&Math.min(size.w,size.h)>3;
 const hide=look&&size&&!tiny?{...(look.fill||!clear((StyleSheet.flatten(style)||{}).backgroundColor)?{backgroundColor:'transparent'}:null),borderColor:'transparent',borderTopColor:'transparent'}:null;
 return {measure,hide,art:look&&size&&!tiny?<Sketch look={look} size={size} d={drawn} id={id}/>:null};
}
export function View({style,onLayout,children,...rest}:React.ComponentProps<typeof NativeView>&{ref?:React.Ref<NativeView>}){
 const s=useSketch(style,onLayout);
 if(!s)return <NativeView style={style} onLayout={onLayout} {...rest}>{children}</NativeView>;
 return <NativeView {...rest} onLayout={s.measure} style={[style,s.hide]}>{s.art}{children}</NativeView>;
}
// La web no traduce accessibilityState en casillas, opciones ni interruptores: se declara también como aria-*.
export function ariaState(role?:string,state?:{checked?:boolean|'mixed';selected?:boolean;expanded?:boolean;disabled?:boolean}){
 if(Platform.OS!=='web'||!state)return null;
 const choice=role==='checkbox'||role==='radio'||role==='switch',on=state.checked??(choice?state.selected??false:undefined);
 return {...(choice?{'aria-checked':on}:{}),...(role==='tab'?{'aria-selected':!!state.selected}:{}),...(role==='button'&&state.selected!==undefined?{'aria-pressed':state.selected}:{}),...(state.expanded!==undefined?{'aria-expanded':state.expanded}:{})} as object;
}
export function Pressable({style,onLayout,children,...given}:React.ComponentProps<typeof NativePressable>&{children?:React.ReactNode}){
 const rest={...given,...ariaState(given.accessibilityRole,given.accessibilityState)};
 const flat=typeof style==='function'?style({pressed:false} as never):style,s=useSketch(flat,onLayout);
 if(!s)return <NativePressable style={style} onLayout={onLayout} {...rest}>{children}</NativePressable>;
 return <NativePressable {...rest} onLayout={s.measure} style={typeof style==='function'?state=>[style(state),s.hide]:[style,s.hide]}>{s.art}{children}</NativePressable>;
}
// Estos materiales no hacen degradados: queda el color parejo del botón o tarjeta.
export function LinearGradient(props:React.ComponentProps<typeof NativeGradient>){return useContext(Context)?null:<NativeGradient {...props}/>}

// Cielo, sol y pasto detrás del contenido.
const cloud='M6 34Q-2 20 14 18Q18 2 36 8Q50 -4 62 10Q82 8 80 24Q92 34 76 38H14Q8 38 6 34Z';
function CrayonScene({width}:{width:number}){
 const w=Math.max(320,Math.round(width));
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
 return <NativeView pointerEvents="none" accessible={false} style={{position:'absolute',top:0,left:0,right:0,bottom:0,overflow:'hidden'}}>
  <SvgXml xml={art.sky} width={w} height={300} style={{position:'absolute',top:0,left:0}}/>
  <SvgXml xml={art.ground} width={w} height={200} style={{position:'absolute',bottom:0,left:0}}/>
  <Tile name="grain" opacity={.7}/>
 </NativeView>;
}
// Paisaje de la fiesta detrás del contenido: figuras arriba, suelo y figuras abajo.
export function FestiveScene({p,width}:{p:Palette;width:number}){
 const w=Math.max(320,Math.round(width)),id=p.scene||'',kind=p.craft?.kind;
 const art=useMemo(()=>{
  const s=id&&id!=='dia-del-nino'?seasonalArt.scene(id,w):null;if(!s)return null;
  const make=(svg:string)=>kind?craftCore.art(kind,svg,1.7,Math.round(w/3),.2):svg;
  return {sky:make(s.sky),ground:make(s.ground),figures:make(s.figures)};
 },[id,w,kind]);
 if(id==='dia-del-nino')return <CrayonScene width={width}/>;
 if(!art)return null;
 return <NativeView pointerEvents="none" accessible={false} style={{position:'absolute',top:0,left:0,right:0,bottom:0,overflow:'hidden'}}>
  {!!p.craft?.page&&<Tile name={p.craft.page} opacity={p.craft.page==='paper'?.6:1}/>}
  <SvgXml xml={art.sky} width={w} height={300} style={{position:'absolute',top:0,left:0}}/>
  <SvgXml xml={art.ground} width={w} height={200} style={{position:'absolute',bottom:0,left:0}}/>
  <SvgXml xml={art.figures} width={w} height={200} opacity={.6} style={{position:'absolute',bottom:0,left:0}}/>
 </NativeView>;
}
