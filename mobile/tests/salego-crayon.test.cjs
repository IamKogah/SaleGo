const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const c=require('../src/salego/crayon-core');
const theme=require('../src/salego/theme-core');
const gogo=require('../src/salego/gogo-art');
const dir=path.join(__dirname,'../src/salego');
const near=(a,b,d)=>assert.ok(Math.abs(a-b)<=d,a+' ~ '+b);
const numbers=s=>s.match(/-?\d+(?:\.\d+)?/g).map(Number);
test('MX-56 lee los trazos SVG, incluidos arcos, curvas y coordenadas relativas',()=>{
 const line=c.points('m3 10 9-7 9 7v10h-6v-7H9v7H3z')[0];assert.ok(line.closed);assert.deepEqual(line.pts[0],[3,10]);assert.deepEqual(line.pts.at(-1),[3,20]);
 const arc=c.points('M4.5 21v-2a7.5 7.5 0 0 1 15 0v2')[0].pts;near(Math.min(...arc.map(p=>p[1])),11.5,.4);assert.deepEqual(arc.at(-1),[19.5,21]);
 assert.equal(c.points('M0 0L1 1M5 5h2').length,2);assert.equal(c.points('M0 0 X9'),null);assert.equal(c.points('M0 0L1'),null);
 assert.equal(c.rough('algo raro',1,1),'algo raro');
});
test('MX-56 cada dibujo es estable, no se sale y no genera valores inválidos',()=>{
 for(const [w,h,r] of [[360,300,20],[50,50,25],[90,30,15],[22,22,11],[340,44,13],[14,5,3],[1200,60,26]]){
  const f=c.frame(w,h,r,7);assert.deepEqual(c.frame(w,h,r,7),f);
  for(const d of [f.fill,f.line,f.again,f.hatch])if(d){assert.ok(!/NaN|Infinity/.test(d));for(const v of numbers(d.replace(/[a-zA-Z]/g,' ')))assert.ok(v>=-3&&v<=Math.max(w,h)+3)}
 }
 const round=c.frame(60,60,30,3).hatch;for(const [x,y] of round.slice(1).split('L').map(p=>p.split(' ').map(Number)))assert.ok(Math.hypot(x-30,y-30)<=31);
});
test('MX-56 redibuja íconos y a Gogo sin perder figuras ni colores',()=>{
 for(const outfit of ['theme','classic','summer','champion'])for(const mood of ['wave','celebrate']){
  const svg=gogo.svg(theme.resolveTheme('dark'),outfit,mood),out=c.redraw(svg,.9,.4),count=(s,t)=>(s.match(t)||[]).length;
  assert.equal(count(out,/<(path|rect|circle|ellipse)\b/g),count(svg,/<(path|rect|circle|ellipse)\b/g));assert.ok(!/NaN/.test(out));
  assert.deepEqual([...new Set(out.match(/fill="#[^"]+"/g))].sort(),[...new Set(svg.match(/fill="#[^"]+"/g))].sort());
 }
});
const craft=require('../src/salego/craft-core');
const seasonal=require('../src/salego/theme-season');
const art=require('../src/salego/seasonal-art');
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)};
test('MX-57 hay una apariencia para cada mes, siempre elegida a mano',()=>{
 const {base,year}=theme.groups();assert.deepEqual(base.map(o=>o.id),['system','light','dark']);assert.equal(year.length,12);assert.equal(new Set(year.map(o=>o.month)).size,12);assert.equal(year[0].month,'Enero');assert.equal(year[11].month,'Diciembre');
 for(const o of theme.options){assert.equal(theme.cleanTheme(o.id),o.id);assert.equal(!!theme.resolveTheme(o.id).craft,!!seasonal.palettes[o.id])}
});
test('MX-57 los textos de las doce apariencias tienen buen contraste',()=>{
 for(const [id,p] of Object.entries(seasonal.palettes)){
  for(const bg of [p.bg,p.surface,p.active,p.stub])for(const ink of [p.ink,p.muted,p.gold])assert.ok(ratio(ink,bg)>=4.5,id+' '+ink+' en '+bg+' '+ratio(ink,bg));
  for(const ink of p.craft.letters)for(const bg of [p.bg,p.surface])assert.ok(ratio(ink,bg)>=4.5,id+' título '+ink+' '+ratio(ink,bg));
  assert.ok(ratio(p.onAccent,p.gold)>=4.5&&ratio(p.onPrimary,p.primaryGradient[0])>=4.5&&ratio(p.couponAccent,p.stub)>=4.5,id);
 }
});
test('MX-57 cada material dibuja cajas, líneas y figuras válidas y estables',()=>{
 const kinds=new Set(Object.values(seasonal.palettes).map(p=>p.craft.kind));assert.equal(kinds.size,10);
 for(const kind of kinds)for(const [w,h,r] of [[360,300,20],[50,50,25],[90,30,15],[340,44,13],[16,16,8],[1200,60,26]])for(const base of [true,false]){
  const look={fill:'#FFFFFF',stroke:'#B3202E',base,deep:false,edge:'#1B5FAE',paper:'#FFFFFF'},list=craft.layers(kind,w,h,r,5,look);
  assert.ok(list.length);assert.ok(!/NaN|Infinity|undefined/.test(JSON.stringify(list)),kind);assert.deepEqual(craft.layers(kind,w,h,r,5,look),list);
  if(base)assert.ok(list.some(l=>l.fill==='#FFFFFF'&&l.o===1),kind+' deja ver lo de atrás');
  assert.ok(craft.rule(kind,w,2,'#B3202E').length);
 }
});
test('MX-57 cada fiesta tiene paisaje y saludo, y los íconos en píxeles no quedan vacíos',()=>{
 for(const [id,p] of Object.entries(seasonal.palettes)){assert.equal(art.greeting(id).length,3);if(id==='dia-del-nino')continue;
  for(const w of [320,393,1204]){const s=art.scene(id,w);for(const k of ['sky','ground','figures']){const out=craft.art(p.craft.kind,s[k],1.7,Math.round(w/3),.2);assert.ok(out.startsWith('<svg')&&!/NaN|undefined/.test(out),id)}}}
 const ui=fs.readFileSync(path.join(dir,'ReferenceUI.tsx'),'utf8');for(const [,name,shape] of ui.matchAll(/(\w+):'(<(?:path|rect|circle)[^']*)'/g)){const out=craft.pixelate('<svg viewBox="0 0 24 24" fill="none" stroke="#111111" stroke-width="1.75">'+shape.replace(/currentColor/g,'#111111')+'</svg>',16);assert.ok(/<path/.test(out),name)}
 const mascot=craft.pixelate(gogo.svg(theme.resolveTheme('dark'),'halloween','wave'),60);assert.ok((mascot.match(/<path/g)||[]).length>=5);
});
test('MX-56 las pantallas usan las cajas dibujables y los logos de bancos quedan intactos',()=>{
 const skip=new Set(['NearbyMap.tsx','NearbyMap.web.tsx','PdfReader.tsx','PdfReader.web.tsx','CatalogBoot.tsx','drawn.tsx','text.tsx']);
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.tsx')&&!skip.has(f))){
  const s=fs.readFileSync(path.join(dir,f),'utf8'),names=(/import \{([^}]*)\} from 'react-native';/.exec(s)?.[1]||'').split(',').map(v=>v.trim());
  assert.ok(!names.includes('View')&&!names.includes('Pressable')&&!s.includes("from 'expo-linear-gradient'"),f);
 }
 assert.match(fs.readFileSync(path.join(dir,'BankLogo.tsx'),'utf8'),/return <PlainView style=\{\{width:size,height:size/);
 const code=fs.readFileSync(path.join(dir,'drawn.tsx'),'utf8'),folder=path.join(__dirname,'../assets/craft'),used=[...code.matchAll(/assets\/craft\/([\w.]+)/g)].map(m=>m[1]);
 for(const f of used)assert.ok(fs.statSync(path.join(folder,f)).size<150000,f);
 for(const f of fs.readdirSync(folder).filter(f=>f!=='LICENCIAS.txt'))assert.ok(used.includes(f),'sobra '+f);
 const notes=fs.readFileSync(path.join(folder,'LICENCIAS.txt'),'utf8');for(const n of ['finger-paint','gochi-hand','schoolbell','courgette','satisfy','permanent-marker','bubblegum-sans','architects-daughter','sniglet','londrina-solid','creepster','press-start-2p','vt323'])assert.ok(notes.includes('===== '+n),n);
});
test('MX-59 la barra con Liquid Glass de Apple se usa en todas las apariencias',()=>{
 const app=fs.readFileSync(path.join(dir,'SaleGo.tsx'),'utf8'),bar=fs.readFileSync(path.join(dir,'TabBarSurface.tsx'),'utf8');
 assert.match(app,/\{nativeTabBar\?<NativeTabBar p=\{p\}/);assert.match(bar,/tabBarTintColor:p\.gold/);assert.ok(!/standardAppearance|scrollEdgeAppearance|tabBarBackgroundColor/.test(bar));
});
