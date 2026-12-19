const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {ctx,html,offers,research}=require('../scripts/january696.cjs');
const rows=offers.filter(o=>o.manual696 && !/^(reg70|fin70)-/.test(o.id));
const row=i=>rows.find(o=>o.id==='multi696-'+i);
const l=ctx.lifecycle696;
test('offline snapshot retains reviewed bank variants with a bounded calendar',()=>{
 for(const start of ['function validDate(','function valid('])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),ctx);
 const cached=JSON.parse(JSON.stringify(offers));
 assert.ok(ctx.valid(cached));
 assert.equal(rows.length,77);
 for(const o of cached.filter(x=>x.manual696 && !/^(reg70|fin70)-/.test(x.id))){
  const source=research.find(r=>r.merchant===o.name&&r.bank===o.bank);
  assert.equal(source.status,'verified');
  assert.deepEqual(source.conflicts,[]);
  assert.equal(o.end,source.end);
  assert.ok(l.block(o));
  assert.ok(ctx.next(o,'2026-12-15','2026-12-22'));
  assert.equal(ctx.next(o,'2026-12-23','2027-01-31'),null);
  assert.equal(ctx.applies({...o,status:'pending'},'2026-12-15'),false);
 }
 assert.ok(!ctx.applies(row(202),'2026-12-17'));
 assert.ok(ctx.applies(row(202),'2026-12-18'));
 assert.ok(ctx.applies(row(203),'2026-12-16'));
 assert.ok(!ctx.applies(row(202),'2026-12-16'));
 assert.ok(!ctx.applies(row(203),'2026-12-17'));
 assert.match(row(203).terms,/solo dermocosmética/);
 assert.match(row(213).terms,/12.000/);
 assert.equal(row(213).minimum_clp,null);
 assert.ok(!/débito/i.test(row(213).card));
 assert.equal(row(221).minimum_clp,15000);
});
test('bank, payment and channel filters exclude incompatible variants',()=>{
 Object.assign(ctx,{offers:rows,eligible:()=>true,searchScore:()=>1,norm:s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),
  periodRange:()=>['2026-12-15','2026-12-22'],state:{q:'',bank:'Santander',channel:'online',cardType:'debito'}});
 vm.runInContext(html.split('\n').find(line=>line.startsWith('function channel(')),ctx);
 vm.runInContext(html.slice(html.indexOf('function filtered('),html.indexOf('const percent=')),ctx);
 const ids=()=>Array.from(ctx.filtered(),x=>x.o.id).sort();
 assert.deepEqual(ids(),[204,207,210].map(i=>row(i).id));
 ctx.state.bank='Banco Falabella';
 assert.deepEqual(ids(),[212,290,308,311].map(i=>row(i).id));
 ctx.state.channel='presencial';
 assert.deepEqual(ids(),[212,290,291,305,308,311].map(i=>row(i).id));
 ctx.state.bank='Scotiabank';
 assert.deepEqual(ids(),[]);
 ctx.state.channel='online';
 assert.equal(ids().length,14);
});
test('freshness, expiry and quarantine have separate review reasons',()=>{
 const reason=(day,o=row(185))=>l.reviewQueue([o],day)[0].reason;
 assert.equal(reason('2026-12-20'),'Próxima a perder frescura');
 assert.equal(reason('2026-12-23'),'En revisión');
 assert.equal(reason('2027-01-01'),'Vencida');
 assert.equal(reason('2026-12-15',{...row(185),end:'2026-12-16'}),'Vencimiento');
});
test('search, personalization and alerts use the selected bank and verified dates',()=>{
 vm.runInContext(html.slice(html.indexOf('function filtered('),html.indexOf('const percent=')),ctx);
 Object.assign(ctx,{offers:rows,eligible:()=>true,periodRange:()=>['2026-12-15','2026-12-22'],norm:s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')});
 vm.runInContext(html.split('\n').find(line=>line.startsWith('function channel(')),ctx);
 Object.assign(ctx,{synonyms:{},mine:new Set(['Santander']),load:()=>['Santander|Débito'],
  state:{bank:'Santander',q:'domino',channel:'online'},fav:new Set([row(204).id]),
  alertPrefs:{favorites:true},alertRead:new Set(),today:()=> '2026-12-15',planEligible692:()=>true,
  fmt:String,ruleText:()=>'',compare:{day:'2026-12-15',only:true}});
 for(const prefix of ['const searchable=','function searchScore(','function compatible63(','function disputed693(','function compareRows('])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(prefix)),ctx);
 for(const [a,b] of [['function alertItems(','function updateAlertBadge('],['function compareEstimate(','function compareRows(']])
  vm.runInContext(html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a))),ctx);
 assert.deepEqual(Array.from(ctx.filtered(true),x=>x.o.id),[row(204).id]);
 assert.ok(ctx.compatible63(row(204)));
 assert.ok(!ctx.compatible63(row(208)));
 assert.ok(ctx.compareRows().some(x=>x.o.id===row(204).id&&x.reason&&!x.saving));
 assert.ok(ctx.alertItems().some(x=>x.id===row(204).id));
 ctx.offers=[{...row(204),status:'pending'}];
 assert.equal(ctx.alertItems().length,0);
});
test('release eligibility stays inside the documented channel and product boundaries',()=>{
 const win=row(307);
 assert.deepEqual(win.channels,['presencial']);
 assert.equal(win.commercial_start,null);
 assert.ok(ctx.applies(win,'2026-12-22'));
 assert.ok(!ctx.applies(win,'2026-12-23'));
 assert.equal(row(310).minimum_clp,25001);
 assert.ok(!ctx.applies(row(308),'2027-01-04'));
 assert.equal(offers.filter(o=>o.name==='Piwén'&&o.bank==='Banco de Chile').length,1);
 assert.ok(!offers.some(o=>o.id==='itau696-tololo-beach'));
 for(const name of ['Tololo Beef','Trattoria Di Torlaschi']){
  const matches=offers.filter(o=>o.name===name&&o.bank==='Itaú');
  assert.equal(matches.length,1);
  assert.ok(matches[0].card_products.includes('Visa Business'));
  assert.equal(matches[0].cap_clp,100000);
  assert.equal(matches[0].cap_period,'monthly');
 }
 assert.ok(!offers.find(o=>o.id==='itau696-coya').card_products.some(s=>s.includes('Business')));
});
test('MACHBANK app does not promise the disputed McDonald’s purchase threshold',()=>{
 const scope=vm.createContext({lifecycle696:l,compare:{}});
 for(const start of ['const norm=','const percent='])
  vm.runInContext(html.split('\n').find(line=>line.startsWith(start)),scope);
 vm.runInContext(html.slice(html.indexOf('function compareEstimate('),html.indexOf('function compareRows(')),scope);
 for(const id of ['mach671-mcd-credito','mach671-mcd-debito']){
  const offer=offers.find(x=>x.id===id);
  assert.equal(offer.terms,require('../data/precision673_reviewed.json').find(x=>x.id===id).terms);
  assert.match(offer.terms,/12\.000 exactos el descuento no está confirmado/);
  assert.doesNotMatch(offer.terms,/compra mínima \$12\.000/);
  const result=scope.compareEstimate(offer,12000);
  assert.ok(result.reason && result.saving===undefined);
 }
});
