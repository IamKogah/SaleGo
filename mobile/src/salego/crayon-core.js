'use strict';
// Dibujo a mano: convierte figuras limpias en trazos de crayón. Solo cálculo, sin dependencias.
// La misma figura siempre sale igual: el «pulso» depende de su tamaño y contenido, no del momento.
function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function random(seed){let a=typeof seed==='number'?seed:hash(String(seed));return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const n=v=>Math.round(v*100)/100;
const COUNTS={m:2,l:2,h:1,v:1,c:6,s:4,q:4,t:2,a:7,z:0};
function arc(x1,y1,rx,ry,angle,large,sweep,x2,y2){
 rx=Math.abs(rx);ry=Math.abs(ry);if(!rx||!ry)return [[x2,y2]];
 const f=angle*Math.PI/180,c=Math.cos(f),s=Math.sin(f),dx=(x1-x2)/2,dy=(y1-y2)/2,px=c*dx+s*dy,py=c*dy-s*dx;
 const k=px*px/(rx*rx)+py*py/(ry*ry);if(k>1){rx*=Math.sqrt(k);ry*=Math.sqrt(k)}
 const d=rx*rx*py*py+ry*ry*px*px,q=(large===sweep?-1:1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-d)/(d||1)));
 const u=q*rx*py/ry,v=-q*ry*px/rx,cx=c*u-s*v+(x1+x2)/2,cy=s*u+c*v+(y1+y2)/2;
 const a=Math.atan2((py-v)/ry,(px-u)/rx);let t=Math.atan2((-py-v)/ry,(-px-u)/rx)-a;
 if(sweep&&t<0)t+=2*Math.PI;if(!sweep&&t>0)t-=2*Math.PI;
 const steps=Math.max(3,Math.ceil(Math.abs(t)/.45)),out=[];
 for(let i=1;i<=steps;i++){const w=a+t*i/steps;out.push([c*rx*Math.cos(w)-s*ry*Math.sin(w)+cx,s*rx*Math.cos(w)+c*ry*Math.sin(w)+cy])}
 return out;
}
// Lee un trazo SVG y entrega sus puntos. Devuelve null si trae algo que no conoce.
function points(d){
 const out=[];let i=0,cur=null,x=0,y=0,sx=0,sy=0,cx=0,cy=0,prev='',cmd='';
 const skip=()=>{while(i<d.length&&/[\s,]/.test(d[i]))i++};
 const number=()=>{skip();const m=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(d.slice(i,i+32));if(!m)return NaN;i+=m[0].length;return Number(m[0])};
 const flag=()=>{skip();const c=d[i];if(c!=='0'&&c!=='1')return NaN;i++;return Number(c)};
 const curve=(x1,y1,x2,y2,x3,y3)=>{const k=Math.max(3,Math.min(14,Math.ceil((Math.hypot(x1-x,y1-y)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2))/6)));const a=x,b=y;for(let j=1;j<=k;j++){const t=j/k,u=1-t;cur.pts.push([u*u*u*a+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,u*u*u*b+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3])}x=x3;y=y3};
 for(;;){
  skip();if(i>=d.length)break;
  if(/[a-z]/i.test(d[i])){cmd=d[i++];if(!(cmd.toLowerCase() in COUNTS))return null}else if(!cmd||cmd.toLowerCase()==='z')return null;
  const low=cmd.toLowerCase(),rel=cmd===low,v=[];
  for(let j=0;j<COUNTS[low];j++){const w=low==='a'&&(j===3||j===4)?flag():number();if(Number.isNaN(w))return null;v.push(w)}
  if(low==='z'){if(cur)cur.closed=true;x=sx;y=sy;prev=low;continue}
  if(low!=='m'&&(!cur||cur.closed)){if(!cur)return null;cur={pts:[[x,y]],closed:false};out.push(cur)}
  const X=w=>rel?x+w:w,Y=w=>rel?y+w:w;
  if(low==='m'){x=X(v[0]);y=Y(v[1]);sx=x;sy=y;cur={pts:[[x,y]],closed:false};out.push(cur);cmd=rel?'l':'L'}
  else if(low==='l'){const a=X(v[0]),b=Y(v[1]);x=a;y=b;cur.pts.push([x,y])}
  else if(low==='h'){x=X(v[0]);cur.pts.push([x,y])}
  else if(low==='v'){y=Y(v[0]);cur.pts.push([x,y])}
  else if(low==='c'){const q=[X(v[0]),Y(v[1]),X(v[2]),Y(v[3]),X(v[4]),Y(v[5])];curve(...q);cx=q[2];cy=q[3]}
  else if(low==='s'){const a='cs'.includes(prev)&&prev?2*x-cx:x,b='cs'.includes(prev)&&prev?2*y-cy:y,q=[X(v[0]),Y(v[1]),X(v[2]),Y(v[3])];curve(a,b,...q);cx=q[0];cy=q[1]}
  else if(low==='q'||low==='t'){
   const a=low==='q'?X(v[0]):'qt'.includes(prev)&&prev?2*x-cx:x,b=low==='q'?Y(v[1]):'qt'.includes(prev)&&prev?2*y-cy:y,k=low==='q'?2:0,ex=X(v[k]),ey=Y(v[k+1]);
   curve(x+2/3*(a-x),y+2/3*(b-y),ex+2/3*(a-ex),ey+2/3*(b-ey),ex,ey);cx=a;cy=b}
  else if(low==='a'){const ex=X(v[5]),ey=Y(v[6]);cur.pts.push(...arc(x,y,v[0],v[1],v[2],v[3],v[4],ex,ey));x=ex;y=ey}
  prev=low;
 }
 return out;
}
// Reparte puntos parejos para que las líneas rectas también tiemblen.
function spread(pts,step){
 const out=[pts[0]];
 for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],k=Math.max(1,Math.min(40,Math.round(Math.hypot(c-a,d-b)/step)));for(let j=1;j<=k;j++)out.push([a+(c-a)*j/k,b+(d-b)*j/k])}
 return out;
}
// Curva suave que pasa cerca de los puntos ya movidos.
function trace(pts,closed){
 if(pts.length<2)return pts.length?'M'+n(pts[0][0])+' '+n(pts[0][1])+'h.01':'';
 const mid=(a,b)=>n((a[0]+b[0])/2)+' '+n((a[1]+b[1])/2);
 if(closed&&pts.length>2){let s='M'+mid(pts[pts.length-1],pts[0]);pts.forEach((q,i)=>{s+='Q'+n(q[0])+' '+n(q[1])+' '+mid(q,pts[(i+1)%pts.length])});return s+'Z'}
 let s='M'+n(pts[0][0])+' '+n(pts[0][1]);
 for(let i=1;i<pts.length-1;i++)s+='Q'+n(pts[i][0])+' '+n(pts[i][1])+' '+mid(pts[i],pts[i+1]);
 const e=pts[pts.length-1];return s+'L'+n(e[0])+' '+n(e[1]);
}
const shake=(pts,amount,rnd)=>pts.map(([x,y])=>[x+(rnd()-.5)*2*amount,y+(rnd()-.5)*2*amount]);
function rough(d,amount,seed){
 const parts=points(d);if(!parts)return d;
 const rnd=random(seed);
 return parts.map(q=>{
  let pts=q.pts;const last=pts[pts.length-1];
  if(q.closed&&pts.length>2&&Math.hypot(last[0]-pts[0][0],last[1]-pts[0][1])<.05)pts=pts.slice(0,-1);
  if(pts.length===1)return trace(pts,false);
  if(q.closed)pts=spread([...pts,pts[0]],amount*7).slice(0,-1);else pts=spread(pts,amount*7);
  return trace(shake(pts,amount,rnd),q.closed);
 }).join('');
}
const box=(x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));return r?`M${x+r} ${y}H${x+w-r}A${r} ${r} 0 0 1 ${x+w} ${y+r}V${y+h-r}A${r} ${r} 0 0 1 ${x+w-r} ${y+h}H${x+r}A${r} ${r} 0 0 1 ${x} ${y+h-r}V${y+r}A${r} ${r} 0 0 1 ${x+r} ${y}Z`:`M${x} ${y}H${x+w}V${y+h}H${x}Z`};
const cache=new Map();
function remember(key,make){let v=cache.get(key);if(v===undefined){if(cache.size>400)cache.delete(cache.keys().next().value);v=make();cache.set(key,v)}return v}
// Vuelve a dibujar un SVG propio con trazo de crayón. No se usa en logos de bancos ni comercios.
function redraw(svg,amount,extra=0){
 return remember(amount+'|'+extra+'|'+svg,()=>{
  let k=0;const num=(t,name,f=0)=>{const m=new RegExp('\\s'+name+'="([^"]*)"').exec(t);return m?Number(m[1]):f};
  const strip=(t,names)=>names.reduce((s,a)=>s.replace(new RegExp('\\s'+a+'="[^"]*"'),''),t);
  let out=svg.replace(/<(path|rect|circle|ellipse)\b([^>]*?)(\/?)>/g,(whole,tag,attrs,end)=>{
   let d,rest;
   if(tag==='path'){const m=/\sd="([^"]*)"/.exec(attrs);if(!m)return whole;d=m[1];rest=strip(attrs,['d'])}
   else if(tag==='rect'){d=box(num(attrs,'x'),num(attrs,'y'),num(attrs,'width'),num(attrs,'height'),num(attrs,'rx'));rest=strip(attrs,['x','y','width','height','rx','ry'])}
   else{const cx=num(attrs,'cx'),cy=num(attrs,'cy'),rx=num(attrs,tag==='circle'?'r':'rx'),ry=num(attrs,tag==='circle'?'r':'ry');if(rx<amount*2.2)return whole;d=`M${cx-rx} ${cy}A${rx} ${ry} 0 1 1 ${cx+rx} ${cy}A${rx} ${ry} 0 1 1 ${cx-rx} ${cy}Z`;rest=strip(attrs,['cx','cy','r','rx','ry'])}
   return '<path d="'+rough(d,amount,hash(d)+k++)+'"'+rest+end+'>';
  });
  if(extra)out=out.replace(/stroke-width="([\d.]+)"/g,(_,w)=>'stroke-width="'+n(Number(w)+extra)+'"');
  return out;
 });
}
// Marco de una tarjeta o botón: relleno, rayado del crayón y dos pasadas de contorno.
function frame(w,h,radius,seed){
 w=Math.round(w);h=Math.round(h);
 return remember(['f',w,h,radius,seed].join('|'),()=>{
  const rnd=random(seed),small=Math.min(w,h)<34,m=small?1.6:3,wob=small?.7:1.5;
  const pass=(inset,k)=>{const parts=points(box(inset,inset,w-2*inset,h-2*inset,Math.max(3,radius-inset)))[0].pts;return trace(shake(spread(parts,small?7:26).slice(0,-1),wob*k,rnd),true)};
  const fill=pass(m,1);
  // Rayas inclinadas de lado a lado, como pintando rápido, sin salirse de las esquinas redondas.
  const gap=small?4.6:7.5,slope=.55,e=m+1.5,r=Math.max(0,Math.min(radius,w/2,h/2)-e),pts=[];let flip=false;
  const inside=(x,y)=>{if(x<e||y<e||x>w-e||y>h-e)return false;const dx=Math.max(e+r-x,x-(w-e-r),0),dy=Math.max(e+r-y,y-(h-e-r),0);return dx*dx+dy*dy<=r*r+.01||!dx||!dy};
  const step=Math.max(1.2,h/90);
  for(let t=-h*slope+gap;t<w+gap;t+=gap){
   let a=null,b=null;
   for(let y=0;y<=h;y+=step){const x=t+(h-y)*slope;if(inside(x,y)){a??=[x,y];b=[x,y]}}
   if(a&&(b[1]-a[1]>1||small)){pts.push(...(flip?[b,a]:[a,b]));flip=!flip}
  }
  const hatch=pts.length>1?'M'+shake(pts,1.1,rnd).map(q=>n(q[0])+' '+n(q[1])).join('L'):'';
  return {w,h,fill,hatch,line:pass(m,1),again:pass(m+.5,1.5)};
 });
}
function rule(length,seed){length=Math.round(length);return remember(['r',length,seed].join('|'),()=>trace(shake(spread([[1,3],[length-1,3]],24),1.1,random(seed)),false))}
module.exports={hash,random,points,rough,redraw,frame,rule,trace,shake,spread};
