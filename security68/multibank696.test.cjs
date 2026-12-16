const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {offers,research,html,ctx}=require('../scripts/january696.cjs');
const l=require('../site/lifecycle696.js');
const {rewards}=require('../scripts/rewards696.cjs');
test('separate code, redemption and use without cash equivalence',()=>{
 assert.equal(research.length,280);
 const rows=rewards(research);
 assert.equal(rows.length,10);
 const points=rows.filter(o=>o.reward_kind==='points');
 assert.deepEqual(points.map(o=>[o.unit,o.points]),[1300,2000,6600,180000,8500,15000,10000,8000].map((n,i)=>[i<4?'Fpuntos':'ScotiaPesos',n]));
 for(const o of points){
  assert.equal(o.windows.issue,null);
  assert.equal(o.windows.redemption,null);
  assert.ok(l.valid(o.windows.use.end));
  assert.equal(o.windows.purchase,undefined);
 }
 for(const o of rows){
  assert.ok(l.block(o));
  assert.equal(l.classify(o,'2026-12-15'),'quarantine');
  assert.ok(!offers.some(x=>x.name===o.merchant&&o.bank===x.bank));
 }
});
test('review queue is private, ordered and read only',()=>{
 const day='2026-12-15',before=JSON.stringify(offers);
 const q=l.reviewQueue(offers,day);
 assert.equal(q.length,434);
 assert.equal(new Set(q.map(o=>o.id)).size,434);
 for(let i=1;i<q.length;i++){
  const a=q[i-1],b=q[i];
  if(a.bank===b.bank)assert.ok(a.priority<b.priority||a.priority===b.priority&&a.due<=b.due);
  else assert.ok(a.bank.localeCompare(b.bank,'es')<0);
 }
 const [urgent]=l.reviewQueue([{...offers[0],end:day}],day);
 assert.equal(urgent.priority,1);
 assert.equal(urgent.due,day);
 ctx.adminOK65=()=>false;
 vm.runInContext(html.slice(html.indexOf('function revalidationPanel696('),html.indexOf('function commercialPanel695(')),ctx);
 assert.equal(ctx.revalidationPanel696(),'');
 Object.assign(ctx,{adminOK65:()=>true,E:String,offers,today:()=>day});
 assert.match(ctx.revalidationPanel696(),/Banco de Chile · 108 fichas/);
 assert.equal(JSON.stringify(offers),before);
});
test('in person payment and calendar boundaries',()=>{
 ctx.norm=String;
 for(const start of ['const percent=','function hourMatches(','function reviewedEstimate('])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),ctx);
 const o=offers.find(x=>x.name==='Animal Cocktail Lab');
 const estimate=(card,payment)=>ctx.reviewedEstimate(o,10000,{name:o.name,day:'2027-01-06',card,payment,channel:'presencial',confirmLegend:true,monthly:10000}).saving;
 assert.equal(estimate('Crédito','wallet'),3500);
 assert.equal(estimate('Débito','physical'),3500);
 assert.equal(estimate('Débito','wallet'),undefined);
 assert.equal(estimate('Crédito',''),undefined);
 assert.equal(ctx.applies(offers.find(x=>x.name.startsWith('Barros Negros')),'2026-12-31'),false);
 for(const [id,day] of [['mach696-copec-credito','2026-12-19'],['tenpo59-papajohns-domingos','2026-12-20']]){
  const row=offers.find(x=>x.id===id);
  assert.ok(ctx.applies(row,day));
  assert.ok(!ctx.applies(row,'2027-01-02'));
  assert.equal(ctx.reviewedEstimate(row,30000,{day,name:row.name,confirmLegend:true,card:'Crédito',channel:row.channels[0]}).saving,undefined);
 }
});
