'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const gogo=require('../src/salego/gogo-core');
const neutral={saved:[],schedule:[],goal:null};
test('Gogo defaults are local, classic and current appearance free',()=>{
 assert.deepEqual(gogo.clean(null),{outfit:'theme',unlocked:[],motion:true,floating:true,position:{x:1,y:1}});
 assert.equal(gogo.choose(null,'classic').outfit,'classic');
 assert.equal(gogo.choose(null,'explorer').outfit,'theme');
});
test('restoration rejects unknown outfits and rewards, and preserves motion preference',()=>{
 assert.deepEqual(gogo.clean({outfit:'bogus',unlocked:['unknown','star','star'],motion:false}),{outfit:'theme',unlocked:['star'],motion:false,floating:true,position:{x:1,y:1}});
 assert.equal(gogo.clean({outfit:'planner',unlocked:[]}).outfit,'theme');
 assert.equal(gogo.clean({outfit:'star',unlocked:['star']}).outfit,'star');
});
test('only distinct saved benefits contribute, not duplicates or invalid IDs',()=>{
 const a=gogo.achievements({...neutral,saved:['a','a','b','',null]});
 assert.equal(a[0].current,2);
 assert.equal(a[0].achieved,false);
 assert.equal(gogo.achievements({...neutral,saved:['a','b','c']})[0].achieved,true);
});
test('planning and setting a goal unlock without purchases, prices, or spending',()=>{
 const a=gogo.achievements({saved:[],schedule:[{itemId:'a'},{itemId:'a'}],goal:1000});
 assert.equal(a[1].achieved,true);
 assert.equal(a[2].achieved,true);
 assert.equal(gogo.achievements({...neutral,goal:-1})[2].achieved,false);
});
test('unlocked accessories survive changing preferences; locked ones cannot be equipped',()=>{
 const a=gogo.achievements({saved:['a','b','c'],schedule:[],goal:null});
 let s=gogo.reconcile(null,a);
 assert.deepEqual(s.unlocked,['explorer']);
 s=gogo.choose(s,'explorer');
 assert.equal(gogo.choose(s,'star').outfit,'explorer');
 assert.deepEqual(gogo.reconcile(s,gogo.achievements(neutral)),s);
});
test('Gogo celebrates only a real registered goal, not estimates',()=>{
 assert.equal(gogo.message({goal:10000,actual:9999}).mood,'wave');
 assert.equal(gogo.message({goal:10000,actual:10000}).mood,'celebrate');
 assert.equal(gogo.message({goal:10000,actual:0,opportunities:4}).mood,'discover');
});
test('an empty agenda never invents a discount; pending plans have priority',()=>{
 assert.equal(gogo.message().action,'list');
 assert.equal(gogo.message({pending:1,opportunities:5}).mood,'think');
 assert.equal(gogo.message({opportunities:5}).action,'benefits');
 assert.equal(gogo.message({opportunities:1}).message.includes('1 ficha'),true);
});
const art=require('../src/salego/gogo-art'),theme=require('../src/salego/theme-core');
test('Gogo palette uses the exact existing mascot/logo roles in all four themes and system mode',()=>{
 for(const id of ['light','dark','christmas','new-year']){
  const p=theme.resolveTheme(id),xml=art.svg(p,'theme','wave');
  assert.ok(xml.includes('fill="'+p.logo.foreground+'"'));
  assert.ok(xml.includes('fill="'+p.logo.ribbon+'"'));
  assert.ok(xml.startsWith('<svg ')&&xml.endsWith('</svg>'));
  assert.notEqual(xml,art.svg(p,'classic','wave'));
 }
 assert.equal(art.svg(theme.resolveTheme('system','light')),art.svg(theme.resolveTheme('light')));
 assert.equal(art.svg(theme.resolveTheme('system','dark')),art.svg(theme.resolveTheme('dark')));
});
test('Gogo mood and unlocked accessory are independent and printable SVG is self-contained',()=>{
 const p=theme.resolveTheme('light'),base=art.svg(p,'classic','wave');
 for(const outfit of ['explorer','planner','star'])assert.notEqual(base,art.svg(p,outfit,'wave'));
 for(const mood of ['celebrate','think','discover'])assert.notEqual(base,art.svg(p,'classic',mood));
 const svg=art.svg({...p,logo:{foreground:'" onload="evil',ribbon:'#E9BD70'}});
 assert.ok(!/onload|https?:\/\/[^"]+(?![^<])/.test(svg.replace('http://www.w3.org/2000/svg','')));
});

// MX-41: saved normalized positions, safe geometry and visibility policy.
test('floating preference migrates MX-40 without losing collection or outfit',()=>{
 const restored=gogo.clean({outfit:'star',unlocked:['star'],motion:false});
 assert.deepEqual(restored,{outfit:'star',unlocked:['star'],motion:false,floating:true,position:{x:1,y:1}});
});
test('floating choice and position survive unlock reconciliation and equipping',()=>{
 let s=gogo.clean({outfit:'classic',unlocked:[],motion:false,floating:false,position:{x:.2,y:.8}});
 s=gogo.reconcile(s,gogo.achievements({...neutral,saved:['a','b','c']}));
 s=gogo.choose(s,'explorer');
 assert.deepEqual(s,{outfit:'explorer',unlocked:['explorer'],motion:false,floating:false,position:{x:0,y:.8}});
 assert.deepEqual(gogo.clean(JSON.parse(JSON.stringify(s))),s);
});
test('invalid position values normalize safely, reset defaults to lower right',()=>{
 assert.deepEqual(gogo.clean({position:{x:-6,y:5}}).position,{x:0,y:1});
 assert.deepEqual(gogo.cleanPosition({x:Infinity,y:'0.4'}),{x:1,y:1});
 assert.deepEqual(gogo.cleanPosition(null),{x:1,y:1});
});
test('safe bounds keep the whole mascot below status bar and above navigation',()=>{
 const b=gogo.floatBounds({width:393,height:852,left:8,right:8,top:70,bottom:106,size:64});
 assert.deepEqual(b,{minX:8,maxX:321,minY:70,maxY:682});
 assert.deepEqual(gogo.floatPoint({x:1,y:1},b),{x:321,y:682});
 assert.deepEqual(gogo.clampPoint({x:-10,y:900},b),{x:8,y:682});
 assert.equal(gogo.floatBounds({width:60,height:80,size:64}),null);
 assert.equal(gogo.floatBounds({width:900,height:100,top:30,bottom:30,size:64}),null);
});
test('drag snaps to the nearest edge, retains height and recalculates after orientation changes',()=>{
 const b=gogo.floatBounds({width:400,height:800,top:50,bottom:100,left:10,right:10,size:60});
 const p=gogo.floatPosition({x:150,y:250},b);
 assert.equal(p.x,0);
 assert.deepEqual(gogo.floatPoint(p,b),{x:10,y:250});
 assert.equal(gogo.floatPosition({x:255,y:250},b).x,1);
 const landscape=gogo.floatBounds({width:800,height:400,top:20,bottom:70,left:30,right:30,size:60});
 const rotated=gogo.floatPoint(p,landscape);
 assert.deepEqual(gogo.clampPoint(rotated,landscape),rotated);
 assert.equal(rotated.x,landscape.minX);
 assert.deepEqual(gogo.floatPosition({x:10000,y:-100},b),{x:1,y:0});
});
test('degenerate bounds avoid division by zero and keep a valid persisted position',()=>{
 const b=gogo.floatBounds({width:84,height:84,left:10,right:10,top:10,bottom:10});
 assert.deepEqual(gogo.floatPoint({x:0,y:0},b),{x:10,y:10});
 assert.deepEqual(gogo.floatPosition({x:10,y:10},b),{x:1,y:1});
});
test('floating companion stays on browsing tabs but not forms, assistant or blocked UI',()=>{
 const input={enabled:true,ready:true,blocked:false};
 for(const screen of ['Inicio','Billetera','Favoritos','Mi ahorro','Agenda','Para ti']) assert.equal(gogo.showFloating({...input,screen}),true);
 for(const screen of ['Asistente de ahorro','Buscar','Subir cartola','Cerca de ti','Mi cuenta','Lista de compras','unknown']) assert.equal(gogo.showFloating({...input,screen}),false);
 for(const change of [{enabled:false},{ready:false},{blocked:true}])assert.equal(gogo.showFloating({...input,screen:'Inicio',...change}),false);
});

test('MX-41 free-floating positions migrate to the nearest edge without losing height or accessories',()=>{
 for(const [x,edge] of [[0,0],[.1,0],[.499,0],[.5,1],[.51,1],[.99,1],[1,1]]){
  const s=gogo.clean({outfit:'star',unlocked:['star'],floating:false,motion:false,position:{x,y:.37}});
  assert.deepEqual(s,{outfit:'star',unlocked:['star'],floating:false,motion:false,position:{x:edge,y:.37}});
  assert.deepEqual(gogo.clean(s),s);
 }
});
test('diagonal releases and center ties dock on the safe lateral boundary at the released height',()=>{
 const b={minX:10,maxX:310,minY:40,maxY:740};
 for(const [x,edge] of [[-900,0],[10,0],[100,0],[159,0],[160,1],[161,1],[310,1],[900,1]]){
  const p=gogo.floatPosition({x,y:215},b);
  assert.deepEqual(p,{x:edge,y:.25});
  assert.deepEqual(gogo.floatPoint(p,b),{x:edge?310:10,y:215});
 }
});
test('vertical drag can move up and down on either lateral edge without changing side',()=>{
 const b={minX:10,maxX:310,minY:60,maxY:760};
 for(const [x,side] of [[10,0],[310,1]]){
  assert.deepEqual(gogo.floatPosition({x,y:-100},b),{x:side,y:0});
  assert.deepEqual(gogo.floatPosition({x,y:1000},b),{x:side,y:1});
 }
});
