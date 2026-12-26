'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const gogo=require('../src/salego/gogo-core');
const neutral={saved:[],schedule:[],goal:null};
test('Gogo defaults are local, classic and current appearance free',()=>{
 assert.deepEqual(gogo.clean(null),{outfit:'theme',unlocked:[],motion:true});
 assert.equal(gogo.choose(null,'classic').outfit,'classic');
 assert.equal(gogo.choose(null,'explorer').outfit,'theme');
});
test('restoration rejects unknown outfits and rewards, and preserves motion preference',()=>{
 assert.deepEqual(gogo.clean({outfit:'bogus',unlocked:['unknown','star','star'],motion:false}),{outfit:'theme',unlocked:['star'],motion:false});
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
