const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const lifecycle=require('../site/lifecycle696.js');
const rows=require('../site/ofertas.json').filter(o=>o.id.startsWith('reg70-'));
const pins=require('../data/regional70.json').records;
const today='2026-12-18';
test('regional batch has the exact 148 distinct IDs, issuer totals, and manual review',()=>{
 assert.equal(rows.length,148);
 assert.deepEqual(new Set(rows.map(o=>o.id)),new Set(Object.keys(pins)));
 const counts={};for(const o of rows){
  counts[o.bank]=(counts[o.bank]||0)+1;
  assert.ok(o.checked===today&&o.manual696===true&&o.start<=today&&o.end>=today);
  assert.ok(lifecycle.inWindow(o,today));assert.ok(lifecycle.block(o));
  assert.ok(!lifecycle.inWindow(o,'2026-12-26'));
 }
 assert.deepEqual(counts,{'Banco BICE':52,'Banco Security':22,'Banco Internacional':2,'Banco Consorcio':1,Coopeuch:54,'Dale Coopeuch':15,'Héroes Prepago':2});
});
test('authenticated catalog keeps reviewed cashbacks only as manual benefits, including variants',async()=>{
 const {current}=await import('../beta-access/integration.mjs');
 const d=new Date(today+'T15:00:00Z');
 assert.equal(current(rows,d).length,148);
 const cashback=rows.filter(o=>o.reward_kind==='cashback');
 assert.equal(cashback.length,10);
 for(const o of cashback){
  assert.equal(lifecycle.rewardKind(o),'cashback');
  assert.ok(lifecycle.block(o));
  for(const bad of [{...o,reviewed_cashback:false},{...o,manual696:false},{...o,id:'unreviewed'}]){
   assert.equal(current([bad],d).length,0);assert.equal(lifecycle.inWindow(bad,today),false);
  }
 }
 assert.equal(rows.filter(o=>o.name.startsWith('Mercado Libre — Cupón')).length,2);
 assert.equal(rows.filter(o=>o.name.startsWith('Copec —')).length,3);
 assert.equal(current(rows,new Date('2026-12-26T15:00:00Z')).length,0);
});
test('actual application loader consumes the three catalog assets and renders regional conditions',async()=>{
 const vm=require('node:vm'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
 const calls=[],renders=[];
 const ctx=vm.createContext({offers:[],stored:null,syncMode:'loading',syncInfo:'',centralDate:'',privateCatalog:false,
  lifecycle696:lifecycle,load:()=>null,save:()=>true,alertRememberCatalog:()=>{},
  render:()=>renders.push('render'),AbortController,setTimeout,clearTimeout,
  fetch:async url=>{calls.push(url);return new Response(fs.readFileSync(path.join(__dirname,'../site',url)))}
 });
 const get=prefix=>html.split('\n').find(x=>x.startsWith(prefix));
 for(const prefix of ['const $=','const date=','const fmt=','const applies=','function next(','function validDate(','function valid(','const norm=','const searchable=','const synonyms=','function searchScore(','function mergeTenpo59('])
  vm.runInContext(get(prefix),ctx);
 vm.runInContext("const today=()=> '2026-12-18';",ctx);
 const p=html.indexOf('function mergePrecision('),q=html.indexOf('\n',p);
 vm.runInContext(html.slice(p,q),ctx);
 vm.runInContext(html.slice(html.indexOf('function allowed695('),html.indexOf('function refresh()')),ctx);
 await ctx.catalogRefresh68();
 assert.deepEqual(calls.slice(0,3),['./ofertas.json','./itau_expansion.json','./tenpo_59.json']);
 assert.equal(ctx.syncMode,'live');assert.equal(ctx.offers.length,624);
 assert.equal(new Set(ctx.offers.map(o=>o.id)).size,624);
 assert.ok(renders.length);
 const loaded=ctx.offers.filter(o=>o.id.startsWith('reg70-'));
 assert.equal(loaded.length,148);
 vm.runInContext(html.slice(html.indexOf('function conditionDetails696('),html.indexOf('function detail(id)')),ctx);
 for(const o of loaded){
  assert.ok(ctx.next(o,today,'2026-12-25'));
  const details=ctx.conditionDetails696(o);
  assert.match(details,/revalidación semanal/);
  if(!o.channels?.length)assert.match(details,/Canal no informado/);
  if(o.geography?.regions?.length)assert.match(details,/Cobertura:/);
 }
 assert.ok(loaded.filter(o=>ctx.searchScore(o,'ancud')>0).length);
});
