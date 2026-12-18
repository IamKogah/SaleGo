const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'site/index.html'),'utf8');
function line(prefix){const lines=source.split('\n').filter(x=>x.startsWith(prefix));assert.equal(lines.length,1,prefix);return lines[0]}
const start=source.indexOf('function filtered(favorites=false,upcoming=false)'),end=source.indexOf('\n',source.indexOf('return rows.sort',start));
assert.ok(start>=0&&end>start);
const original="function originalFiltered(favorites=false){let [a,b]=periodRange(),q=norm(state.q);let rows=offers.map(o=>({o,n:next(o,a,b),score:searchScore(o,q)})).filter(({o,n,score})=>(favorites?fav.has(o.id):!!n)&&(!o.day_unknown59||favorites||state.period!=='today')&&eligible(o)&&(!state.bank||state.bank===o.bank)&&(!state.category||state.category===o.category)&&score&&(!state.kind59||o.kind59===state.kind59)&&(!state.minRate||(percent(o)!==null&&percent(o)>=Number(state.minRate)))&&(!state.channel||channel(o)[state.channel])&&(!state.cardType||norm(o.card).includes(state.cardType)));return rows.sort((x,y)=>state.sort==='relevance'?(y.score-x.score||x.o.name.localeCompare(y.o.name,'es')):state.sort==='name'?x.o.name.localeCompare(y.o.name,'es'):state.sort==='percent'?(percent(y.o)??-1)-(percent(x.o)??-1)||x.o.name.localeCompare(y.o.name,'es'):(q?y.score-x.score:0)||(x.n||'9999').localeCompare(y.n||'9999')||x.o.name.localeCompare(y.o.name,'es'))}";
const base=JSON.parse(fs.readFileSync(path.join(root,'site/ofertas.json'),'utf8'));
const supplements=['itau_expansion.json','tenpo_59.json'].flatMap(n=>JSON.parse(fs.readFileSync(path.join(root,'site',n),'utf8')));
const rows=[...base,...supplements];
function fixture(offers=rows){
 const state={period:'month',q:'',bank:'',category:'',sort:'next',minRate:'',channel:'',cardType:'',kind59:'',only:false,limit:24,page:'home'};
 let nextCalls=0,searchCalls=0,featuredCalls=0;
 const nodes={count:{},results:{},moreResults:{},featured:{}};
 const ctx={load:(_,fallback)=>fallback,offers,state,fav:new Set(offers.slice(0,5).map(o=>o.id)),mine:new Set(['Bci','Itaú']),$:k=>nodes[k],E:String,I:()=>'',rowOffers:r=>r.map(x=>x.o.id).join(','),featured:()=>{featuredCalls++;return [1]}};
 vm.createContext(ctx);
 vm.runInContext([line('const date=s=>'),"const today=()=> '2026-12-14';",line('const applies='),line('function next('),line('function periodRange('),line('function planEligible692('),source.split('// BEGIN SMART CARDS 69')[1].split('// END SMART CARDS 69')[0],line('function cardsProfile69('),line('function cardVisible69('),line('function eligible('),line('const norm='),line('const synonyms='),line('const searchable='),line('function searchScore('),line('function channel('),line('const percent='),original,source.slice(start,end),line('function updateResults(')].join('\n'),ctx);
 const run=x=>vm.runInContext(x,ctx);
 const next=ctx.next,score=ctx.searchScore;ctx.next=(...a)=>{nextCalls++;return next(...a)};ctx.searchScore=(...a)=>{searchCalls++;return score(...a)};
 return {ctx,state,nodes,run,counts:()=>({next:nextCalls,search:searchCalls,featured:featuredCalls}),reset:()=>{nextCalls=searchCalls=featuredCalls=0}};
}
function normalized(r){return JSON.stringify(r.map(x=>[x.o.id,x.n,x.score]))}
test('Exact original output across periods, orders, queries and filters using published catalogs',()=>{const x=fixture();let checked=0;for(const period of ['today','week','month','all'])for(const sort of ['next','name','percent','relevance'])for(const favorite of [false,true])for(const filters of [{},{q:'sushi'},{q:'café'},{q:'banco crédito'},{bank:'Bci'},{category:'Gastronomía'},{minRate:'20'},{channel:'online'},{cardType:'debito'},{kind59:'coupon'},{only:true},{bank:'Itaú',q:'comida',minRate:'10',only:true},{minRate:'invalid'}]){Object.assign(x.state,{q:'',bank:'',category:'',minRate:'',channel:'',cardType:'',kind59:'',only:false,period,sort},filters);assert.equal(normalized(x.run('filtered('+favorite+')')),normalized(x.run('originalFiltered('+favorite+')')),JSON.stringify({period,sort,favorite,filters}));checked++}assert.equal(checked,416)});
test('Favorites avoid date and score work for non-favorite records',()=>{const x=fixture();x.run('originalFiltered(true)');const old=x.counts();x.reset();x.run('filtered(true)');const next=x.counts();assert.equal(old.next,rows.length);assert.equal(old.search,rows.length);assert.ok(next.next<=5&&next.search<=5);console.log('Favorites work: '+old.next+' -> '+next.next+' date calculations; '+old.search+' -> '+next.search+' scores')});
test('Bank filter excludes other banks before date or score computation',()=>{const x=fixture();x.state.bank='Bci';x.run('filtered()');assert.equal(x.counts().next,rows.filter(o=>o.bank==='Bci').length);assert.equal(x.counts().search,x.counts().next)});
test('No matching search avoids all date calculations',()=>{const x=fixture();x.state.q='fixture-no-match-84627';assert.equal(x.run('filtered()').length,0);assert.equal(x.counts().next,0)});
test('Hidden ranking does not recalculate featured promotions',()=>{const x=fixture();x.state.q='sushi';x.run('updateResults()');assert.equal(x.nodes.featured.hidden,true);assert.equal(x.counts().featured,0);x.state.q='';x.run('updateResults()');assert.equal(x.counts().featured,1);assert.equal(x.nodes.featured.hidden,false)});
test('Multiword search distinguishes La Fête from cafetería',()=>{
 const {ctx}=fixture();
 const score=(name,q)=>ctx.searchScore({name,terms:'La Araucanía'},q);
 assert.ok(score('La Fête Chocolat','la fete')>0);
 assert.equal(score('Chokolata Cafetería','la fete'),0);
 assert.ok(score('Chokolata Cafetería','choko cafe')>0);
 assert.ok(score('Chokolata Cafetería','kolata')>0);
});
