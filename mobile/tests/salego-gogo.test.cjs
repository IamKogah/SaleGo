'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const gogo=require('../src/salego/gogo-core');
const neutral={saved:[],schedule:[],goal:null};
const tipDefaults={smartTips:true,discreet:true,tipDay:'',tipKeys:[],missions:{week:'',done:[],weeks:[]}};
test('Gogo defaults are local, classic and current appearance free',()=>{
 assert.deepEqual(gogo.clean(null),{outfit:'theme',unlocked:[],motion:true,floating:true,position:{x:1,y:1},...tipDefaults});
 assert.equal(gogo.choose(null,'classic').outfit,'classic');
 assert.equal(gogo.choose(null,'explorer').outfit,'theme');
});
test('restoration rejects unknown outfits and rewards, and preserves motion preference',()=>{
 assert.deepEqual(gogo.clean({outfit:'bogus',unlocked:['unknown','star','star'],motion:false}),{outfit:'theme',unlocked:['star'],motion:false,floating:true,position:{x:1,y:1},...tipDefaults});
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
 assert.equal(gogo.message({opportunities:1}).message.includes('1 descuento'),true);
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
 assert.deepEqual(restored,{outfit:'star',unlocked:['star'],motion:false,floating:true,position:{x:1,y:1},...tipDefaults});
});
test('floating choice and position survive unlock reconciliation and equipping',()=>{
 let s=gogo.clean({outfit:'classic',unlocked:[],motion:false,floating:false,position:{x:.2,y:.8}});
 s=gogo.reconcile(s,gogo.achievements({...neutral,saved:['a','b','c']}));
 s=gogo.choose(s,'explorer');
 assert.deepEqual(s,{outfit:'explorer',unlocked:['explorer'],motion:false,floating:false,position:{x:0,y:.8},...tipDefaults});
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
  assert.deepEqual(s,{outfit:'star',unlocked:['star'],floating:false,motion:false,position:{x:edge,y:.37},...tipDefaults});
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


// MX-42: factual tips, daily frequency, migration and accessible dock geometry.
const date42='2026-12-26';
const offer42={id:'mx42-1',name:'Comercio de prueba',bank:'Bci',category:'Supermercados',discount:'20%',card:'Crédito',terms:'Confirma condiciones oficiales',url:'https://example.com/mx42',checked:date42,start:date42,end:'2026-12-28',days:[0,1,2,3,4,5,6]};
const item42={id:'list-a',name:'Arroz',category:'Súper',quantity:'1',done:false};
const rec42={offer:offer42,date:date42,reasons:['wallet','list'],score:7};
const input42={today:date42,offers:[offer42],saved:[],items:[],schedule:[],recommendations:[],goal:null,actual:0};
test('MX-42 tips and discretion migrate independently without losing position or accessories',()=>{
 const s=gogo.clean({outfit:'star',unlocked:['star'],motion:false,floating:false,position:{x:0,y:.73},smartTips:false,discreet:false,tipDay:date42,tipKeys:['abc','abc',null,'']});
 assert.deepEqual(s,{outfit:'star',unlocked:['star'],motion:false,floating:false,position:{x:0,y:.73},smartTips:false,discreet:false,tipDay:date42,tipKeys:['abc'],missions:tipDefaults.missions});
 assert.deepEqual(gogo.clean(JSON.parse(JSON.stringify(s))),s);
 assert.equal(gogo.clean({tipDay:'2026-02-31',tipKeys:Array(30).fill(1)}).tipDay,'');
});
test('MX-42 no tips without relevant data; no fake discount or unachieved goal',()=>{
 assert.deepEqual(gogo.smartTips(input42),[]);
 assert.deepEqual(gogo.smartTips({...input42,today:'bad',goal:1,actual:4}),[]);
 assert.deepEqual(gogo.smartTips({...input42,goal:100,actual:99}),[]);
 assert.deepEqual(gogo.smartTips({...input42,goal:100,actual:'100'}),[]);
});
test('MX-42 due plans use real pending items, unique IDs and valid dates only',()=>{
 const t=gogo.smartTips({...input42,items:[item42,{...item42,id:'done',done:true},{...item42,id:'future'}],schedule:[{itemId:item42.id,date:date42},{itemId:item42.id,date:date42},{itemId:'done',date:date42},{itemId:'future',date:'2026-12-27'},{itemId:'unknown',date:date42}]});
 assert.equal(t.length,1);assert.equal(t[0].action,'list');assert.match(t[0].message,/una compra/);
 assert.deepEqual(gogo.smartTips({...input42,items:[item42],schedule:[{itemId:item42.id,date:'bad'}]}),[]);
});
test('MX-42 goal celebration only at registered goal; key is monthly',()=>{
 const t=gogo.smartTips({...input42,goal:100,actual:100});
 assert.equal(t[0].key,'goal:2026-12');assert.equal(t[0].action,'savings');assert.equal(t[0].mood,'celebrate');
});
test('MX-42 saved and available today expiry reminder validates official record and date',()=>{
 const t=gogo.smartTips({...input42,saved:[offer42.id]});
 assert.equal(t.length,1);assert.equal(t[0].offerId,offer42.id);assert.match(t[0].message,/28\/12/);
 for(const change of [{checked:'2026-12-01'},{checked:'2026-12-27'},{end:'2026-12-25'},{end:'2026-12-31'},{start:'2026-12-27'},{days:[]},{days:[0]},{paid_only:true},{private:true},{required_plan:'premium'},{hours:[{start:'10:00',end:'11:00'}]},{excluded_dates:[date42]},{url:'javascript:alert(1)'}]){
  assert.deepEqual(gogo.smartTips({...input42,offers:[{...offer42,...change}],saved:[offer42.id]}),[],JSON.stringify(change));
 }
});
test('MX-42 list opportunity must match wallet, pending category, current date and same authoritative row',()=>{
 const args={...input42,items:[item42],recommendations:[rec42]};
 assert.equal(gogo.smartTips(args)[0].offerId,offer42.id);
 assert.deepEqual(gogo.smartTips({...args,items:[{...item42,done:true}]}),[]);
 assert.deepEqual(gogo.smartTips({...args,items:[{...item42,category:'Viajes'}]}),[]);
 for(const change of [{date:'2026-12-27'},{reasons:['interest','list']},{reasons:['wallet']},{offer:{...offer42,id:'fake'}}])assert.deepEqual(gogo.smartTips({...args,recommendations:[{...rec42,...change}]}),[]);
 assert.deepEqual(gogo.smartTips({...args,offers:[{...offer42,checked:'2026-12-01'}]}),[]);
 assert.equal(gogo.smartTips({...args,saved:[offer42.id]}).length,1,'do not duplicate the same offer');
});
test('MX-42 daily limit persists, same offer and goal do not repeat next day, opt-outs respected',()=>{
 const tips=gogo.smartTips({...input42,saved:[offer42.id],goal:100,actual:100});
 let s=gogo.clean(null);
 assert.equal(gogo.nextTip(s,tips,date42).action,'savings');
 s=gogo.markTip(s,tips[0],date42);
 assert.equal(gogo.nextTip(s,tips,date42),null);
 assert.deepEqual(gogo.markTip(s,tips[1],date42),s);
 s=gogo.clean(JSON.parse(JSON.stringify(s)));
 assert.equal(gogo.nextTip(s,tips,'2026-12-27').action,'offer');
 s=gogo.markTip(s,tips[1],'2026-12-27');
 assert.equal(gogo.nextTip(s,tips,'2026-12-28'),null);
 assert.equal(gogo.nextTip({...s,smartTips:false},[{...tips[1],key:'new'}],'2026-12-28'),null);
 assert.equal(gogo.nextTip({...s,floating:false},[{...tips[1],key:'new'}],'2026-12-28'),null);
 assert.deepEqual(gogo.clean({tipKeys:Array.from({length:35},(_,i)=>'k'+i)}).tipKeys,Array.from({length:24},(_,i)=>'k'+(i+11)));
});
test('MX-42 bubble fits safe-area interior on either side or stays hidden when space is insufficient',()=>{
 const b=gogo.floatBounds({width:393,height:852,top:70,bottom:106,left:8,right:8,size:gogo.FLOAT_SIZE});
 for(const side of [0,1])for(const y of [0,.5,1]){
  const a=gogo.tipPlacement(b,{x:side,y});
  assert.ok(a.x>=8&&a.x+a.width<=385&&a.y>=70&&a.y+148<=746);
  const g=gogo.floatPoint({x:side,y},b);
  assert.ok(side?a.x+a.width<=g.x-8:a.x>=g.x+gogo.FLOAT_SIZE+8);
 }
 assert.equal(gogo.tipPlacement({minX:10,maxX:150,minY:10,maxY:250},{x:1,y:1}),null);
 assert.equal(gogo.tipPlacement(b,{x:1,y:1},900),null);
 assert.ok(gogo.VISUAL_SIZE<=55&&gogo.FLOAT_SIZE>=44);
});
test('MX-42 blinking leaves original accessories and palette intact',()=>{
 const p=theme.resolveTheme('light');
 const normal=art.svg(p,'theme','wave'),blink=art.svg(p,'theme','wave',true);
 assert.notEqual(blink,normal);assert.ok(blink.includes('M109 65Q117 70 125 65'));
 assert.ok(blink.includes('M58 50C57 24')&&blink.includes(p.logo.foreground)&&blink.includes(p.logo.ribbon));
});


// MX-42.1: integrated accessory art preserves the approved mascot while
// clothing follows the face/body and props move with the raised hand.
test('MX-42.1 carried objects follow the wrist in every mood, not fixed floating coordinates',()=>{
 const cases=[['light','theme'],['christmas','theme'],['new-year','theme'],['light','explorer'],['light','planner'],['light','star']];
 for(const [id,outfit] of cases){
  const p=theme.resolveTheme(id);
  for(const mood of ['wave','think','discover','celebrate']){
   const svg=art.svg(p,outfit,mood),anchor=mood==='celebrate'?'translate(209 49)':'translate(214 76)';
   assert.ok(svg.includes('<g transform="'+anchor+'">'),id+' '+outfit+' '+mood);
   assert.ok(svg.includes('M-15 4C-13 -1 -9 -5 -4 -4'),id+' has front mitten over prop');
  }
 }
});
test('MX-42.1 lenses frame the existing eyes without hiding blinks; no detached decorative star',()=>{
 const p=theme.resolveTheme('dark'),open=art.svg(p,'theme','wave'),blink=art.svg(p,'theme','wave',true);
 const lenses=['M101 49Q114 43','M140 42Q152 36'];
 for(const lens of lenses){
  for(const svg of [open,blink]){
   const shape=svg.match(new RegExp('<path d="'+lens+'[^"]*"[^>]*>'))[0];
   assert.ok(shape.includes('fill="none"'), 'transparent lens');
  }
 }
 assert.ok(open.includes('M48 87C38 59 56 31 92 20'));
 assert.ok(blink.includes('M109 65Q117 70 125 65'));
 assert.ok(!open.includes('translate(214 76)'));
});
test('MX-42.1 accessories do not alter the approved ribbon geometry or classic outfit',()=>{
 const body=['M45 123C28 105 40 67 66 48','M51 155C71 174 100 178 119 170','M45 154C66 177 99 179 119 170'];
 for(const id of ['light','dark','christmas','new-year']){
  const p=theme.resolveTheme(id),classic=art.svg(p,'classic');
  assert.ok(!classic.includes('<g transform="translate('));
  for(const look of ['theme','classic','explorer','planner','star']){
   const svg=art.svg(p,look,'celebrate');
   for(const d of body)assert.ok(svg.includes(d),id+' '+look+' unchanged body geometry');
   assert.ok(svg.includes('fill="'+p.logo.foreground+'"')&&svg.includes('fill="'+p.logo.ribbon+'"'));
   assert.equal((svg.match(/<g /g)||[]).length,(svg.match(/<\/g>/g)||[]).length);
  }
 }
});

// MX-43: calendar weeks, permanent unlocks, local closet, no purchase actions.
const missionActions=['list','conditions','weekly'];
const finishWeek=(s,date)=>missionActions.reduce((v,id)=>gogo.recordMission(v,id,date),s);
test('MX-43 starts with three missions in the Chile-calendar Monday to Sunday week',()=>{
 const w=gogo.missionsFor(null,'2026-12-26');
 assert.equal(w.start,'2026-12-21');assert.equal(w.end,'2026-12-27');
 assert.equal(w.total,3);assert.equal(w.complete,0);
 assert.deepEqual(w.items.map(m=>m.id),missionActions);
});
test('MX-43 duplicate events, spending and invalid dates do not advance progress',()=>{
 const a=gogo.recordMission(null,'list','2026-12-26');
 assert.deepEqual(gogo.recordMission(a,'list','2026-12-27'),a);
 assert.deepEqual(gogo.recordMission(a,'purchase','2026-12-26'),a);
 assert.deepEqual(gogo.recordMission(a,'weekly','2026-02-31'),a);
 assert.equal(gogo.missionsFor(a,'2026-12-26').complete,1);
 assert.deepEqual(a.unlocked,[]);
});
test('MX-43 first completed week awards once and resets next Monday',()=>{
 const s=finishWeek(null,'2026-12-27');
 assert.deepEqual(s.unlocked,['constant']);
 assert.deepEqual(s.missions.weeks,['2026-12-21']);
 assert.deepEqual(finishWeek(s,'2026-12-27'),s);
 const next=gogo.missionsFor(s,'2026-12-28');
 assert.equal(next.complete,0);assert.equal(next.completedWeeks,1);assert.equal(next.rewards[0].achieved,true);
});
test('MX-43 skipped weeks never remove rewards, second and third weeks unlock permanently',()=>{
 let s=finishWeek({unlocked:['star'],outfit:'star',motion:false},'2026-12-27');
 s=gogo.choose(s,'constant');
 s=finishWeek(s,'2027-01-10');
 assert.ok(s.unlocked.includes('traveler'));
 s=finishWeek(s,'2027-02-01');
 assert.ok(s.unlocked.includes('champion'));
 assert.equal(s.outfit,'constant');assert.equal(s.motion,false);
 assert.equal(gogo.missionsFor(s,'2027-02-08').completedWeeks,3);
 assert.deepEqual(gogo.clean(JSON.parse(JSON.stringify(s))),s);
 assert.deepEqual(finishWeek(s,'2027-01-18'),s);
});
test('MX-43 all free looks equip independently of theme, locked rewards cannot',()=>{
 for(const look of [...gogo.basicLooks,...gogo.seasonalLooks])assert.equal(gogo.choose(null,look.id).outfit,look.id);
 for(const id of ['constant','traveler','champion'])assert.equal(gogo.choose(null,id).outfit,'theme');
 assert.equal(gogo.choose(finishWeek(null,'2026-12-26'),'constant').outfit,'constant');
 assert.deepEqual(gogo.reconcile(null,[{id:'champion',achieved:true}]).unlocked,[]);
});
test('MX-43 normalization removes malformed day and action entries, reconciles completed weeks',()=>{
 const s=gogo.clean({missions:{week:'2026-12-21',done:['list','list','purchase'],weeks:['2026-12-21','2026-12-21','2026-12-22','invalid']}});
 assert.deepEqual(s.missions,{week:'2026-12-21',done:missionActions,weeks:['2026-12-21']});
 assert.deepEqual(s.unlocked,['constant']);
 assert.deepEqual(gogo.clean({missions:{week:'2026-12-22',done:missionActions}}).missions,tipDefaults.missions);
});
test('MX-43 new outfits keep the original body in every palette and mood',()=>{
 const body='M45 123C28 105 40 67 66 48';
 for(const id of ['light','dark','christmas','new-year']){
  const p=theme.resolveTheme(id);
  const looks=[...gogo.seasonalLooks.map(a=>a.id),'constant','traveler','champion'];
  for(const mood of ['wave','think','discover','celebrate']){
   const rendered=looks.map(look=>art.svg(p,look,mood));
   assert.equal(new Set(rendered).size,looks.length);
   for(const svg of rendered){
    assert.ok(svg.includes(body)&&svg.includes('fill="'+p.logo.foreground+'"')&&svg.includes('fill="'+p.logo.ribbon+'"'));
    assert.equal((svg.match(/<g /g)||[]).length,(svg.match(/<\/g>/g)||[]).length);
   }
  }
 }
});
test('MX-58 cada apariencia del año viste a Gogo con su propio traje y los colores de su logo',()=>{
 const free=new Set(gogo.seasonalLooks.map(l=>l.id)),used=new Set();
 for(const o of theme.groups().year){
  const p=theme.resolveTheme(o.id);if(!p.craft)continue;
  assert.ok(free.has(p.craft.look),o.id);assert.ok(!used.has(p.craft.look));used.add(p.craft.look);
  for(const mood of ['wave','think','discover','celebrate']){
   const svg=art.svg({...p,season:undefined,smile:p.craft.smile},p.craft.look,mood),plain=art.svg({...p,season:undefined,smile:p.craft.smile},'classic',mood);
   assert.notEqual(svg,plain);assert.ok(svg.includes('fill="'+p.logo.foreground+'"')&&svg.includes('fill="'+p.logo.ribbon+'"'));
   assert.ok(!/NaN|undefined/.test(svg));assert.equal((svg.match(/<g /g)||[]).length,(svg.match(/<\/g>/g)||[]).length);
  }
 }
 assert.equal(used.size,10);
});
test('MX-60 Gogo dormido cierra los ojos y baja el brazo en todos los trajes, sin perder su forma',()=>{
 for(const id of ['light','dark','christmas','new-year','halloween','retro']){
  const p=theme.resolveTheme(id);
  for(const look of [...gogo.basicLooks,...gogo.seasonalLooks].map(l=>l.id)){
   const awake=art.svg(p,look,'wave'),asleep=art.svg(p,look,'sleep');
   assert.notEqual(awake,asleep);assert.ok(asleep.includes('M106 64Q117 75 128 64')&&!asleep.includes('M107 44Q117 37 125 42'));
   assert.ok(asleep.includes('M45 123C28 105 40 67 66 48')&&!/NaN|undefined/.test(asleep));
   assert.equal((asleep.match(/<g /g)||[]).length,(asleep.match(/<\/g>/g)||[]).length);
  }
 }
 const float=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/salego/GogoFloating.tsx'),'utf8');
 // Al menos la mitad de Gogo queda a la vista y se corta en el borde de la pantalla, no en su recuadro.
 assert.ok(gogo.PEEK_HIDDEN>.2&&gogo.PEEK_HIDDEN<.5&&gogo.NAP_DELAY>gogo.IDLE_DELAY);
 assert.ok(/overflow:peeking\?'visible'/.test(float)&&/layout\.width-base\.x-SIZE/.test(float));assert.ok(!/tuck\.interpolate\([^)]*\)[^}]*translateX/.test(float));
});
test('MX-62 Gogo sigue asomado al cambiar de pestaña, abrir una ventana o volver a la app',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=f=>fs.readFileSync(path.join(__dirname,'../src/salego',f),'utf8');
 const app=read('SaleGo.tsx'),float=read('GogoFloating.tsx');
 assert.ok(!/<GogoFloating[^>]*key=/.test(app));assert.ok(/<GogoFloating hidden=\{!gogoCore\.showFloating/.test(app));
 const canPeek=float.match(/const canPeek=([^;]+);/)[1];assert.ok(!/foreground|hidden/.test(canPeek));
});
test('MX-63 cambio de mes, opinión de la beta y ajustes de Apple',()=>{
 const {catalogNotice,opinion}=require('../src/salego/copy-core'),app=require('../app.json').expo.ios,eas=require('../eas.json').build.production;
 assert.equal(catalogNotice(274),null);assert.equal(catalogNotice(60),null);assert.notEqual(catalogNotice(0).title,catalogNotice(12).title);
 assert.ok(!/\d|enero|mañana/.test(catalogNotice(0).text));
 assert.equal(opinion('perdido','  No vi mi banco '),'Mi opinión de la beta de SaleGo\nMe perdí\nNo vi mi banco');assert.equal(opinion('','Bien'),'Mi opinión de la beta de SaleGo\nBien');
 assert.equal(app.config.usesNonExemptEncryption,false);assert.equal(app.privacyManifests.NSPrivacyTracking,false);assert.equal(app.privacyManifests.NSPrivacyAccessedAPITypes.length,4);
 assert.equal(eas.env.EXPO_PUBLIC_SALEGO_STORE,'true');assert.equal(eas.distribution,'store');
});
test('MX-64 correo de contacto en los textos legales y en la opinión',()=>{
 const legal=require('../src/salego/legal-core'),{opinionMail}=require('../src/salego/copy-core');
 assert.equal(legal.CONTACT,'salego.contacto@gmail.com');assert.equal(legal.ready,false);
 const all=JSON.stringify(legal.DOCS);assert.ok((all.match(/salego\.contacto@gmail\.com/g)||[]).length>=4);assert.ok(all.includes('[pendiente]'));
 const url=new URL(opinionMail(legal.CONTACT,'bien','Más bancos & tiendas?'));
 assert.equal(url.protocol,'mailto:');assert.equal(url.pathname,legal.CONTACT);assert.ok(url.searchParams.get('body').endsWith('Más bancos & tiendas?'));
});
test('MX-65 la página web toma el color de la apariencia y no deja una franja blanca',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{polish}=require('../scripts/build-web.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-'));fs.writeFileSync(path.join(dir,'index.html'),'<html lang="en"><title>SaleGo</title>');polish(dir);
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');fs.rmSync(dir,{recursive:true});
 assert.ok(html.includes('html,body{background:#181612}')&&html.includes('prefers-color-scheme:light'));
 for(const id of ['light','dark','christmas','new-year','halloween','dia-del-nino']){const p=theme.resolveTheme(id);assert.match(p.craft?p.bg:p.headerGradient[0],/^#[0-9a-f]{6}$/i)}
});
