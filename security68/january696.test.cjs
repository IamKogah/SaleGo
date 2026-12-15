const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {ctx,html,offers,holds,research}=require('../scripts/january696.cjs');
const fav=new Set(offers.map(o=>o.id));
let day='2027-01-01';
Object.assign(ctx,{offers,fav,state:{q:'',period:'today'},today:()=>day,fmt:String,
 norm:String,eligible:()=>true,searchScore:()=>1,planEligible692:()=>true,
 compare:{day},compareEstimate:()=>({}),alertRead:new Set(),alertPrefs:{favorites:true},ruleText:()=>''});
for(const prefix of ['function periodRange(','function disputed693(','function status(','function compareRows('])
 vm.runInContext(html.split('\n').find(line=>line.startsWith(prefix)),ctx);
for(const [start,end] of [['function filtered(','const percent='],['function alertItems(','function updateAlertBadge(']])
 vm.runInContext(html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start))),ctx);

test('January availability excludes expired campaigns across all 31 days',()=>{
 const seen=new Set();
 for(let i=1;i<=31;i++){
  day=ctx.compare.day='2027-01-'+String(i).padStart(2,'0');
  // Sunday through Saturday. Only Itaú has January purchase days in this snapshot.
  const expected=[1,5,4,1,5,1,1][new Date(day).getUTCDay()];
  const visible=ctx.filtered(), compared=ctx.compareRows();
  assert.equal(visible.length,expected,day);
  assert.deepEqual(Array.from(visible,x=>x.o.id).sort(),Array.from(compared,x=>x.o.id).sort());
  for(const {o} of visible){
   assert.equal(o.bank,'Itaú');
   assert.ok(o.start<=day&&day<=o.end&&!holds[o.id]);
   assert.ok(!o.dates||o.dates.includes(day));
   seen.add(o.name.trim());
  }
  for(const alert of ctx.alertItems())assert.ok(offers.find(o=>o.id===alert.id).end>=day);
 }
 assert.deepEqual([...seen].sort(),['Entre Ríeles','Fuente Peruana','Happy Point','Laika Mascotas','Mr. Wurster','Otto Cocina & Café — lunes','Piso 28','Sushisan','UNNO Underwear','ZULU bar']);
});

test('expired favorites remain visible as history, including both Temu variants',()=>{
 day='2027-01-01';
 const history=ctx.filtered(true);
 assert.equal(history.length,offers.length);
 assert.equal(fav.size,offers.length);
 const past=history.filter(({o})=>o.end<day);
 assert.equal(past.length,305);
 assert.ok(past.every(({o,n})=>ctx.status(o,n)==='Vencido'));
 assert.deepEqual(Array.from(past,({o})=>o.variant59).filter(Boolean).sort().filter(x=>['nuevo','antiguo'].includes(x)),['antiguo','nuevo']);
});

test('bank evidence supports the December addition without automatic renewals',()=>{
 const rows=offers.filter(o=>o.bank==='Banco de Chile');
 assert.equal(rows.length,86);
 assert.ok(rows.every(o=>!holds[o.id]));
 const item=rows.find(o=>o.id==='chile69-la-sociedad-50visa');
 const source=research.find(o=>o.merchant===item.name&&o.bank===item.bank);
 assert.equal(source.status,'verified');
 for(const field of ['start','end','channels','days','discount','cap_clp','checked'])
  assert.deepEqual(item[field],source[field]);
 assert.equal(item.card,source.cards);
 assert.equal(source.cap_period,'por mesa');
 assert.ok(ctx.applies(item,'2026-12-17'));
 assert.ok(!ctx.applies(item,'2026-12-24'));
 assert.ok(!ctx.applies(item,'2027-01-07'));
});
