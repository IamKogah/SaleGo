'use strict';
// Materiales de las apariencias de temporada. Cada función entrega capas listas para dibujar:
// {d,fill,stroke,w,o,dash,butt}. Solo cálculo; los colores vienen de la paleta.
const c=require('./crayon-core');
const n=v=>Math.round(v*100)/100;
const M=(...p)=>'M'+p.map(q=>n(q[0])+' '+n(q[1])).join('L');
const outline=(w,h,r,m)=>c.points(boxPath(m,m,w-2*m,h-2*m,Math.max(0,r-m)))[0].pts;
function boxPath(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));return r?`M${x+r} ${y}H${x+w-r}A${r} ${r} 0 0 1 ${x+w} ${y+r}V${y+h-r}A${r} ${r} 0 0 1 ${x+w-r} ${y+h}H${x+r}A${r} ${r} 0 0 1 ${x} ${y+h-r}V${y+r}A${r} ${r} 0 0 1 ${x+r} ${y}Z`:`M${x} ${y}H${x+w}V${y+h}H${x}Z`}
const smooth=(w,h,r,m)=>boxPath(m,m,Math.max(1,w-2*m),Math.max(1,h-2*m),Math.max(2,r-m));
const wobble=(w,h,r,m,amount,rnd,step=24)=>c.trace(c.shake(c.spread(outline(w,h,r,m),step).slice(0,-1),amount,rnd),true);
// Relleno rayado con trazos anchos: horizontal para destacador, inclinado para el plano.
function strokes(w,h,r,m,gap,slope,rnd,shake){
 const out=[];const R=Math.max(0,Math.min(r,w/2,h/2)-m);
 const inside=(x,y)=>{if(x<m||y<m||x>w-m||y>h-m)return false;const dx=Math.max(m+R-x,x-(w-m-R),0),dy=Math.max(m+R-y,y-(h-m-R),0);return !dx||!dy||dx*dx+dy*dy<=R*R+.01};
 if(!slope){for(let y=m+gap/2;y<h-m+gap*.3;y+=gap){const q=Math.min(y,h-m-1);let a=m,b=w-m;while(a<w/2&&!inside(a,q))a+=1.5;while(b>w/2&&!inside(b,q))b-=1.5;out.push(M([a+rnd()*shake,q],[b-rnd()*shake,q+(rnd()-.5)*1.4]))}return out.join('')}
 for(let t=-h*slope+gap;t<w+gap;t+=gap){let a=null,b=null;for(let y=0;y<=h;y+=Math.max(1.2,h/80)){const x=t+(h-y)*slope;if(inside(x,y)){a??=[x,y];b=[x,y]}}if(a&&b[1]-a[1]>1)out.push(M(a,b))}
 return out.join('');
}
// Esquinas escalonadas en cuadritos de u.
function steps(w,h,r,m,u){
 const x0=m,y0=m,x1=w-m,y1=h-m,R=Math.min(Math.max(u,r-m),(x1-x0)/2,(y1-y0)/2),k=Math.max(1,Math.round(R/u)),ins=[];
 for(let i=0;i<k;i++){const y=(i+.5)*u;ins.push(Math.min((x1-x0)/2,Math.round((R-Math.sqrt(Math.max(0,R*R-(R-y)*(R-y))))/u)*u))}
 const left=[],right=[];ins.forEach((v,i)=>{left.push([x0+v,y0+i*u],[x0+v,y0+(i+1)*u]);right.push([x1-v,y0+i*u],[x1-v,y0+(i+1)*u])});
 const low=(pts)=>pts.map(([x,y])=>[x,y1-(y-y0)]).reverse();
 return M(...left.slice().reverse(),...right,...low(right),...low(left).reverse())+'Z';
}
function web(x,y,size,fx,fy){
 const rays=[0,.27,.55,.8,1].map(t=>[Math.cos(t*Math.PI/2),Math.sin(t*Math.PI/2)]),at=(q,s)=>[x+fx*q[0]*s,y+fy*q[1]*s];
 let d=rays.map(q=>M([x,y],at(q,size))).join('');
 for(const s of [.32,.58,.84])for(let i=1;i<rays.length;i++){const a=at(rays[i-1],size*s),b=at(rays[i],size*s),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];d+=`M${n(a[0])} ${n(a[1])}Q${n(m[0]+(x-m[0])*.16)} ${n(m[1]+(y-m[1])*.16)} ${n(b[0])} ${n(b[1])}`}
 return d;
}
const store=new Map();
const once=(key,make)=>{let v=store.get(key);if(!v){if(store.size>500)store.delete(store.keys().next().value);v=make();store.set(key,v)}return v};
// look: fill y stroke (o ''), base=true si es una superficie clara de lectura.
function layers(kind,w,h,r,seed,look){
 w=Math.round(w);h=Math.round(h);
 return once([kind,w,h,r,seed,look.fill,look.stroke,look.base,look.edge].join('|'),()=>{
  const rnd=c.random(seed),thin=Math.min(w,h)<34,big=w>200&&h>84,{fill,stroke,base}=look,out=[],add=(d,o)=>{if(d)out.push({d,o:1,...o})};
  if(kind==='crayon'){
   const f=c.frame(w,h,r,seed);
   if(fill)add(f.fill,{fill,o:base?1:look.deep?.92:.78});if(fill&&!base)add(f.hatch,{stroke:fill,w:thin?3.4:6,o:.75});
   if(stroke)add(f.line,{stroke,w:thin?1.8:2.8});if(stroke&&!thin)add(f.again,{stroke,w:1.7,o:.5});
  }else if(kind==='paper'||kind==='picado'){
   const m=thin?1.5:3,pts=c.shake(c.spread(outline(w,h,kind==='picado'&&2*r<Math.min(w,h)-3?Math.min(r,8):r,m),thin?9:22).slice(0,-1),thin?.4:.8,rnd);let body=M(...pts)+'Z';
   if(kind==='picado'&&big){const k=Math.max(6,Math.round((w-2*m)/16)),s=(w-2*m)/k;body=`M${m} ${m}H${w-m}V${h-m-6}`+Array.from({length:k},(_,i)=>`A${n(s/2)} 6 0 0 1 ${n(w-m-s*(i+1))} ${h-m-6}`).join('')+'Z'}
   if(fill)add(body,{fill:'#2A1420',o:.17,dy:thin?1:2.2});if(fill)add(body,{fill});
   if(stroke&&kind==='picado'&&big){add(`M${m} ${m}H${w-m}V${m+4}H${m}Z`,{fill:stroke});add(body,{stroke,w:1.5});const k=Math.max(6,Math.round((w-2*m)/16)),s=(w-2*m)/k;add(Array.from({length:k},(_,i)=>{const x=m+s*(i+.5),y=h-m-5;return `M${n(x-1.8)} ${y}A1.8 1.8 0 1 1 ${n(x+1.8)} ${y}A1.8 1.8 0 1 1 ${n(x-1.8)} ${y}Z`}).join(''),{fill:stroke,o:.7})}
   else if(stroke)add(smooth(w,h,r,thin?3:6),{stroke,w:thin?1.2:1.6,o:.75,dash:kind==='picado'?undefined:[5,4]});
   if(stroke&&(thin||h<60))add(body,{stroke,w:1.4,o:.9});
  }else if(kind==='notebook'){
   const m=thin?1.6:3;
   if(fill)add(wobble(w,h,Math.min(r,12),m,.5,rnd),{fill,o:base?1:look.deep?.92:.42});if(fill&&!base)add(strokes(w,h,Math.min(r,thin?r:12),m+4,thin?7:9.5,0,rnd,5),{stroke:fill,w:thin?7:10,o:.72,butt:true});
   if(stroke){const q=(k)=>{const j=()=>(rnd()-.5)*1.6,e=thin?1:3;return Math.min(r,h/2,w/2)>=Math.min(w,h)/2-2?wobble(w,h,r,m+k,.7,rnd,14):M([m-e+3,m+j()],[w-m+e-1,m+j()])+M([w-m+j(),m-e+1],[w-m+j(),h-m+e-1])+M([w-m+e-1,h-m+j()],[m-e+1,h-m+j()])+M([m+j(),h-m+e-1],[m+j(),m-e+1])};add(q(0),{stroke,w:1.6,o:.95});add(q(.8),{stroke,w:1,o:.5})}
   if(big&&stroke){const x=w*(.42+rnd()*.16),t=look.edge;add(M([x-24,1],[x+22,0],[x+24,11],[x-22,12])+'Z',{fill:t,o:.55});add(M([x-24,1],[x-22,12])+M([x+22,0],[x+24,11]),{stroke:t,w:1,o:.6})}
  }else if(kind==='watercolor'){
   const m=thin?2:4;
   if(fill&&base)add(wobble(w,h,r,m,1,rnd),{fill});
   else if(fill){for(const o of [.5,.45,.4])add(wobble(w,h,r,m-1+rnd()*2,thin?1:2.6,rnd,34),{fill,o});add(wobble(w,h,r,m,1.4,rnd,34),{stroke:look.edge||fill,w:1.6,o:.4})}
   if(stroke){add(wobble(w,h,r,m+.5,1.4,rnd,34),{stroke,w:thin?3:6,o:.2});add(wobble(w,h,r,m+1.5,1.2,rnd,34),{stroke,w:thin?1.3:1.8,o:.75});add(wobble(w,h,r,m+3,2,rnd,40),{stroke,w:3,o:.13})}
  }else if(kind==='stitch'){
   const m=1.5;if(fill){add(smooth(w,h,r,m),{fill:'#5A3420',o:.13,dy:1.5});add(smooth(w,h,r,m),{fill})}
   const thread=stroke||(fill&&!base?look.edge:'');if(thread)add(smooth(w,h,r,thin?3.6:5.5),{stroke:thread,w:thin?1.5:2.3,dash:thin?[3.4,3]:[7,5]});
  }else if(kind==='blueprint'){
   const m=thin?2:6,round=Math.min(r,h/2,w/2)>=Math.min(w,h)/2-2;
   if(fill)add(round?smooth(w,h,r,m):boxPath(m,m,w-2*m,h-2*m,0),{fill,o:1});
   if(stroke){
    if(round)add(smooth(w,h,r,m),{stroke,w:1.4});
    else{add(M([0,m],[w,m])+M([w-m,0],[w-m,h])+M([w,h-m],[0,h-m])+M([m,h],[m,0]),{stroke,w:1.3,o:.95});if(!thin)add(boxPath(m+3,m+3,w-2*m-6,h-2*m-6,0),{stroke,w:.8,o:.4})}
    if(big){add([.25,.5,.75].map(t=>M([w*t,m-4],[w*t,m+1])).join('')+[.5].map(t=>M([m-4,h*t],[m+1,h*t])).join(''),{stroke,w:1,o:.8})}
   }else if(fill&&!thin&&round)add(M([w/2,0],[w/2,5])+M([w/2,h-5],[w/2,h])+M([0,h/2],[5,h/2])+M([w-5,h/2],[w,h/2]),{stroke:look.edge,w:1.2,o:.8});
  }else if(kind==='knit'){
   const m=thin?2.2:3.6;if(fill)add(smooth(w,h,r,m),{fill});
   const yarn=stroke||'';if(yarn){const q=smooth(w,h,r,m);add(q,{stroke:yarn,w:thin?3:5.4});add(q,{stroke:'#FFFFFF',w:thin?3:5.4,o:.34,dash:thin?[1.6,3]:[2.4,4.6],butt:true})}
  }else if(kind==='spooky'){
   const m=thin?1.8:3.5;
   if(fill){if(!base&&!thin&&h>=40&&w>90){// el borde de abajo gotea
     const k=Math.max(3,Math.round(w/34)),s=(w-2*m-24)/k;let d=`M${m+12} ${m}H${w-m-12}Q${w-m} ${m} ${w-m} ${m+12}V${h-16}Q${w-m} ${h-8} ${w-m-12} ${h-8}`;for(let i=0;i<k;i++){const x=w-m-12-s*i,dp=i%2?6+rnd()*2:2;d+=`C${n(x-s*.3)} ${h-8} ${n(x-s*.25)} ${n(h-8+dp)} ${n(x-s*.5)} ${n(h-8+dp)}S${n(x-s*.7)} ${h-8} ${n(x-s)} ${h-8}`}d+=`Q${m} ${h-8} ${m} ${h-20}V${m+12}Q${m} ${m} ${m+12} ${m}Z`;add(d,{fill})}
    else add(wobble(w,h,r,m,thin?.6:1.4,rnd,28),{fill})}
   if(stroke){add(wobble(w,h,r,m,thin?.7:1.9,rnd,30),{stroke,w:thin?1.6:2.3});if(!thin)add(wobble(w,h,r,m+1,2.4,rnd,30),{stroke,w:1,o:.45});if(big)add(web(w-m-1,h-m-1,38,-1,-1),{stroke,w:1,o:.5})}
  }else if(kind==='pixel'){
   const u=thin?2:3,edge=stroke||look.edge;
   if(edge&&(stroke||fill)){add(steps(w,h,r,0,u),{fill:edge});if(fill||stroke)add(steps(w,h,r,u,u),{fill:fill||look.paper});if(!thin&&(fill||stroke)){add(`M${u*3} ${h-2*u}H${w-u*3}V${h-u}H${u*3}Z`,{fill:'#000000',o:.28});add(`M${u*3} ${u}H${w-u*3}V${u*2}H${u*3}Z`,{fill:'#FFFFFF',o:base?.12:.4})}}
  }
  return out;
 });
}
function rule(kind,length,seed,color){
 length=Math.max(2,Math.round(length));const rnd=c.random(seed),line=M([1,3],[length-1,3]);
 if(kind==='pixel')return [{d:line,stroke:color,w:2,dash:[6,4],o:.9,butt:true}];
 if(kind==='stitch')return [{d:line,stroke:color,w:2,dash:[7,5],o:.85}];
 if(kind==='knit')return [{d:line,stroke:color,w:3.4,o:.7},{d:line,stroke:'#FFFFFF',w:3.4,o:.4,dash:[2,4],butt:true}];
 if(kind==='blueprint')return [{d:line+M([1,0],[1,6])+M([length-1,0],[length-1,6]),stroke:color,w:1,o:.75}];
 if(kind==='paper'||kind==='picado')return [{d:line,stroke:color,w:1.6,dash:[4,4],o:.6}];
 const d=c.trace(c.shake(c.spread([[1,3],[length-1,3]],24),1.1,rnd),false);
 return kind==='notebook'?[{d,stroke:color,w:1.3,o:.7}]:[{d,stroke:color,w:kind==='spooky'?1.8:2.2,o:.55}];
}
// --- Dibujos propios: ícono, logo, Gogo y paisaje según el material ---
const matrix=(t)=>{let m=[1,0,0,1,0,0];const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
 for(const [,k,v] of String(t||'').matchAll(/(\w+)\(([^)]*)\)/g)){const q=v.trim().split(/[\s,]+/).map(Number);
  if(k==='translate')m=mul(m,[1,0,0,1,q[0],q[1]||0]);else if(k==='scale')m=mul(m,[q[0],0,0,q[1]??q[0],0,0]);else if(k==='matrix')m=mul(m,q);
  else if(k==='rotate'){const a=q[0]*Math.PI/180,s=Math.sin(a),o=Math.cos(a);if(q.length>1)m=mul(m,[1,0,0,1,q[1],q[2]]);m=mul(m,[o,s,-s,o,0,0]);if(q.length>1)m=mul(m,[1,0,0,1,-q[1],-q[2]])}}
 return {m,mul}};
// Convierte un SVG propio en cuadritos, como una consola antigua.
function pixelate(svg,cols){
 return once('px|'+cols+'|'+svg,()=>{
  const vb=/viewBox="([^"]*)"/.exec(svg);if(!vb)return svg;const [vx,vy,vw,vh]=vb[1].split(/[\s,]+/).map(Number),u=vw/cols,rows=Math.max(1,Math.round(vh/u)),grid=new Array(cols*rows).fill('');
  const attr=(t,k)=>{const m=new RegExp('\\s'+k+'="([^"]*)"').exec(t);return m?m[1]:undefined},stack=[{m:[1,0,0,1,0,0],fill:attr(/<svg[^>]*>/.exec(svg)[0],'fill')||'#000000',stroke:attr(/<svg[^>]*>/.exec(svg)[0],'stroke')||'none',w:Number(attr(/<svg[^>]*>/.exec(svg)[0],'stroke-width')||1)}];
  for(const [,close,tag,attrs,self] of svg.matchAll(/<(\/?)(g|path|rect|circle|ellipse)\b([^>]*?)(\/?)>/g)){
   if(tag==='g'){if(close){stack.pop();continue}const top=stack.at(-1),t=matrix(attr(attrs,'transform'));stack.push({m:t.mul(top.m,t.m),fill:attr(attrs,'fill')||top.fill,stroke:attr(attrs,'stroke')||top.stroke,w:Number(attr(attrs,'stroke-width')||top.w)});if(self)stack.pop();continue}
   if(close)continue;const top=stack.at(-1),num=k=>Number(attr(attrs,k)||0);let d=attr(attrs,'d');
   if(tag==='rect')d=boxPath(num('x'),num('y'),num('width'),num('height'),num('rx'));
   if(tag==='circle'||tag==='ellipse'){const x=num('cx'),y=num('cy'),a=tag==='circle'?num('r'):num('rx'),b=tag==='circle'?num('r'):num('ry');d=`M${x-a} ${y}A${a} ${b} 0 1 1 ${x+a} ${y}A${a} ${b} 0 1 1 ${x-a} ${y}Z`}
   const parts=d&&c.points(d);if(!parts)continue;const own=matrix(attr(attrs,'transform')),m=own.mul(top.m,own.m),k=Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));
   const poly=parts.map(q=>({closed:q.closed,pts:q.pts.map(([x,y])=>[(m[0]*x+m[2]*y+m[4]-vx)/u,(m[1]*x+m[3]*y+m[5]-vy)/u])}));
   const fill=attr(attrs,'fill')||top.fill,line=attr(attrs,'stroke')||top.stroke,sw=Number(attr(attrs,'stroke-width')||top.w)*k/u;
   if(fill!=='none')for(let y=0;y<rows;y++){const cy=y+.5,hit=[];for(const {pts} of poly)for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=cy)!==(b[1]<=cy))hit.push([a[0]+(cy-a[1])/(b[1]-a[1])*(b[0]-a[0]),b[1]>a[1]?1:-1])}hit.sort((a,b)=>a[0]-b[0]);let wind=0;for(let i=0;i<hit.length-1;i++){wind+=hit[i][1];if(wind)for(let x=Math.max(0,Math.ceil(hit[i][0]-.5));x<=Math.min(cols-1,Math.floor(hit[i+1][0]-.5));x++)grid[y*cols+x]=fill}}
   if(line!=='none'){const rad=Math.max(0,sw/2-.35),mark=(x,y)=>{if(rad<.5){const a=Math.floor(x),b=Math.floor(y);if(a>=0&&b>=0&&a<cols&&b<rows)grid[b*cols+a]=line;return}for(let b=Math.floor(y-rad);b<=y+rad;b++)for(let a=Math.floor(x-rad);a<=x+rad;a++)if(a>=0&&b>=0&&a<cols&&b<rows&&Math.hypot(a+.5-x,b+.5-y)<=rad+.3)grid[b*cols+a]=line};
    for(const {pts,closed} of poly){const q=closed?[...pts,pts[0]]:pts;if(q.length===1)mark(...q[0]);for(let i=1;i<q.length;i++){const l=Math.max(1,Math.ceil(Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])*2));for(let j=0;j<=l;j++)mark(q[i-1][0]+(q[i][0]-q[i-1][0])*j/l,q[i-1][1]+(q[i][1]-q[i-1][1])*j/l)}}}
  }
  const runs={};for(let y=0;y<rows;y++)for(let x=0;x<cols;){const v=grid[y*cols+x];let e=x+1;while(e<cols&&grid[y*cols+e]===v)e++;if(v)(runs[v]??=[]).push(`M${x} ${y}h${e-x}v1h${x-e}z`);x=e}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" shape-rendering="crispEdges">`+Object.entries(runs).map(([v,d])=>`<path d="${d.join('')}" fill="${v}"/>`).join('')+'</svg>';
 });
}
const HAND={crayon:[.6,.8],notebook:[.3,.1],watercolor:[.4,.5],spooky:[.5,.5],stitch:[0,.5],knit:[0,.9],paper:[0,.6],picado:[0,.6],blueprint:[0,-.35]};
// unit: tamaño del dibujo respecto a un ícono de 24.
function art(kind,svg,unit=1,cols=16,weight=1){
 if(kind==='pixel')return pixelate(svg,cols);
 const [amount,plus]=HAND[kind]||[0,0],extra=plus*weight;let out=amount?c.redraw(svg,amount*unit,extra*unit):once('w|'+extra*unit+'|'+svg,()=>svg.replace(/stroke-width="([\d.]+)"/g,(_,w)=>'stroke-width="'+n(Math.max(.4,Number(w)+extra*unit))+'"'));
 if(kind==='stitch'&&unit===1)out=out.replace('stroke-linecap="round"','stroke-linecap="round" stroke-dasharray="3.6 2.3"');
 return out;
}
module.exports={layers,rule,art,pixelate,steps};
