const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=require('node:fs').readFileSync(__dirname+'/../site/index.html','utf8');
const ctx=vm.createContext({mine:new Set(['Banco de Chile']),bankingPlan692:()=> 'oceano',cardVisible69:()=>true});
for(const start of ['const date=', 'const applies=', 'function validDate(', 'function valid(', 'function planEligible692('])
 vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),ctx);
vm.runInContext(html.split('// BEGIN CAMPAIGNS 693')[1].split('// END CAMPAIGNS 693')[0],ctx);
const row={...require('../data/chile69_reviewed.json')[0],required_plan:'oceano',campaign_id:'test',channels:['presencial'],cap_period:'code',cap_clp:1,code_required:true,stackable:false};
test('Solo en el panel del plan y en fecha aplicable',()=>{
 assert.equal(ctx.valid([row]),false);
 assert.equal(ctx.campaign693(row,'2026-12-14'),true);
 for(const day of ['2026-12-15','2026-12-23','2027-01-01'])assert.equal(ctx.campaign693(row,day),false);
 for(const patch of [{banking_plan:'oceano'},{code_required:false},{coupon:'x'},{cap_clp:true},{url:'https://example.org/'},{stackable:true},{checked:'2026-12-06'}])
  assert.equal(ctx.campaign693({...row,...patch},'2026-12-14'),false);
 ctx.bankingPlan692=()=> 'unknown';
 assert.equal(ctx.campaign693(row,'2026-12-14'),false);
});
