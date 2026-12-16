const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {offers,html,research,ctx}=require('../scripts/january696.cjs');
const {januaryQueue}=require('../scripts/recovery696.cjs');

test('January review has unique bounded opportunities and never activates an offer',()=>{
 const before=JSON.stringify(offers);
 const q=januaryQueue(offers,research);
 assert.equal(offers.length,452);
 assert.equal(q.length,63);
 assert.equal(new Set(q.map(x=>x.row.id)).size,63);
 assert.deepEqual(q.filter(x=>!x.from).map(x=>x.row.name).sort(),['Don Teo – Las Condes','Don Teo – Machalí']);
 assert.match(q.find(x=>x.row.name==='El Volcán').note,/Contrastar/);
 let prev;
 for(const x of q){
  assert.equal(ctx.next(x.row,'2027-01-01','2027-01-31'),null);
  if(!x.from)continue;
  assert.equal(Date.UTC(2027,0,x.days[0])-Date.parse(x.from),7*86400000);
  if(prev)assert.ok(prev.from<x.from||prev.from===x.from&&prev.priority<=x.priority);
  prev=x;
 }
 assert.equal(JSON.stringify(offers),before);
});

test('private import counts resolved reviews once and checks authorization again after file read',async()=>{
 let change,allowed=true;
 const output={isConnected:true};
 const sandbox={adminOK65:()=>allowed,admin64:{seq:4},banks:['Santander'],E:s=>s.replaceAll('<','&lt;'),
  document:{addEventListener:(name,handler)=>{change=handler}},$:()=>output};
 const start=html.lastIndexOf("document.addEventListener('change'",html.indexOf("input.id!=='reviewFile696'"));
 vm.runInNewContext(html.slice(start,html.indexOf('function revalidationPanel696(')),sandbox);
 const row={id:'a',url:'<unsafe>',reason:'tope',bank:'Santander',status:'pending'};
 const file={size:100,text:async()=>JSON.stringify({queue:[row,{...row,status:'resolved'},row,{...row,id:'b'}]})};
 const event={target:{id:'reviewFile696',files:[file]}};
 await change(event);
 assert.match(output.innerHTML,/1 pendientes · 1 resueltas/);
 assert.ok(!output.innerHTML.includes('<unsafe>'));
 output.innerHTML='';
 file.text=async()=>{allowed=false;return '{"queue":[]}'};
 await change(event);
 assert.equal(output.innerHTML,'');
});
