const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
const start=source.indexOf('const syncKeys61='),end=source.indexOf('function backup61(',start);
assert.ok(start>=0&&end>start);
const cleanProfile=source.split('\n').find(x=>x.startsWith('function cleanProfile63('));
const code=cleanProfile+'\n'+source.slice(start,end);
const plain=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const disk=new Map(),writes=[],refreshes=[],schedules=[];
 let failure=null,remote=null,beforeGet=null,beforeCommit=null,reads=0;
 const storage={
  getItem:k=>disk.has(k)?disk.get(k):null,
  setItem(k,v){if(failure?.(k,v))throw Error('storage unavailable');disk.set(k,String(v))},
  removeItem(k){if(failure?.(k,null))throw Error('storage unavailable');disk.delete(k)}
 };
 const nav={onLine:true},auth={currentUser:{uid:'a'}};
 const sdk={doc:(_db,col,uid)=>({col,uid}),serverTimestamp:()=> 'synthetic',
  async runTransaction(_db,fn){let staged;const result=await fn({get:async ref=>{reads++;assert.equal(ref.col,'salegoSync');if(beforeGet)await beforeGet();return {exists:()=>remote!==null,data:()=>remote}},set:(ref,data)=>{staged={ref,data:plain(data)}}});if(beforeCommit)await beforeCommit();if(staged){writes.push(staged);remote=staged.data}return result}};
 const scope={localStorage:storage,accountKey60:(k,u)=>u+':'+k,account60:{auth},navigator:nav,TextEncoder,Date,clearTimeout:()=>{},setTimeout:()=>1};
 vm.createContext(scope);vm.runInContext(code,scope);
 const run=code=>vm.runInContext(code,scope);
 scope.sdk=sdk;scope.draw=()=>{};scope.refresh=()=>refreshes.push(true);scope.schedule=delay=>schedules.push(delay);
 run("db61=async()=>({});drawCloud61=draw;refreshLocal61=refresh;schedule61=schedule;cloud61.sdk=sdk;cloud61.uid='a';cloud61.enabled=true;cloud61.generation=1;writeMeta61('a',{enabled:true,base:empty61(),last:null})");
 const local=(k,v,u='a')=>storage.setItem(u+':'+k,JSON.stringify(v));
 const meta=(u='a')=>plain(run("readMeta61("+JSON.stringify(u)+")"));
 const snapshot=(fields={})=>{scope.fields=fields;return plain(run("({schema:1,closed:false,values:wire61({...empty61(),...fields}),updatedAt:'synthetic'})"))};
 return {disk,storage,nav,auth,writes,refreshes,schedules,run,local,meta,snapshot,get reads(){return reads},remote:v=>{remote=v},getRemote:()=>remote,fail:fn=>failure=fn,onGet:fn=>beforeGet=fn,onCommit:fn=>beforeCommit=fn,sync:()=>run('syncRun61()'),state:()=>plain(run("({uid:cloud61.uid,busy:cloud61.busy,message:cloud61.message,conflicts:cloud61.conflicts,enabled:cloud61.enabled})"))};
}
test('Offline personal edits stay local and synchronize after reconnection',async()=>{const x=fixture();x.local('fav',['offer']);x.local('ledger-v2',[{id:'saving',name:'Fixture',amount:500,date:'2026-12-14'}]);x.local('only',true);x.nav.onLine=false;assert.equal(x.run("localPending68('a')"),'pending');await x.sync();assert.equal(x.reads,0);assert.equal(x.writes.length,0);assert.equal(x.meta().last,null);x.nav.onLine=true;await x.sync();assert.equal(x.writes.length,1);assert.deepEqual(JSON.parse(x.getRemote().values.fav),['offer']);assert.equal(JSON.parse(x.getRemote().values['ledger-v2'])[0].amount,500);assert.equal(JSON.parse(x.getRemote().values.only),true);assert.equal(x.run("localPending68('a')"),'clean');assert.ok(x.meta().last)});
test('Independent remote and local favorites merge; unchanged remote is not rewritten',async()=>{const x=fixture();x.local('fav',['local']);x.remote(x.snapshot({fav:['remote']}));await x.sync();assert.deepEqual(JSON.parse(x.storage.getItem('a:fav')),['local','remote']);assert.equal(x.writes.length,1);await x.sync();assert.equal(x.writes.length,1)});
test('Edits made while transaction is in flight survive and remain pending',async()=>{const x=fixture();x.local('fav',['first']);x.onCommit(()=>{x.local('fav',['first','second']);x.onCommit(null)});await x.sync();assert.deepEqual(JSON.parse(x.storage.getItem('a:fav')),['first','second']);assert.equal(x.run("localPending68('a')"),'pending');assert.equal(x.schedules.length,1);await x.sync();assert.deepEqual(JSON.parse(x.getRemote().values.fav),['first','second']);assert.equal(x.run("localPending68('a')"),'clean')});
test('Conflicting profile edits block all cloud writes',async()=>{const x=fixture();const profile={enabled:true,learn:false,push:false,interests:['A'],budget:1000,counts:{}};x.local('personal63',profile);x.remote(x.snapshot({personal63:{...profile,budget:2000}}));await x.sync();assert.equal(x.writes.length,0);assert.deepEqual(x.state().conflicts.keys,['personal63']);assert.equal(x.meta().last,null);assert.equal(JSON.parse(x.storage.getItem('a:personal63')).budget,1000)});
test('Account change during transaction read prevents stale write and cross-account local updates',async()=>{const x=fixture();x.local('fav',['a-private']);x.local('fav',['b-private'],'b');x.onGet(()=>{x.auth.currentUser={uid:'b'};x.run("cloud61.uid='b';cloud61.generation++;cloud61.busy=false;cloud61.flight=null;cloud61.message=''")});await x.sync();assert.equal(x.writes.length,0);assert.deepEqual(JSON.parse(x.storage.getItem('b:fav')),['b-private']);assert.equal(x.state().message,'')});
test('Pause from another tab during transaction read prevents remote write',async()=>{const x=fixture();x.local('fav',['pending']);x.onGet(()=>x.run("writeMeta61('a',{enabled:false,base:empty61(),last:null})"));await x.sync();assert.equal(x.writes.length,0);assert.equal(x.state().enabled,false);assert.deepEqual(JSON.parse(x.storage.getItem('a:fav')),['pending'])});
test('Storage failure after remote confirmation rolls back local changes and keeps confirmation timestamp',async()=>{const x=fixture();x.local('fav',['local']);x.remote(x.snapshot({mine:['bank'],only:true}));let failed=false;x.fail(k=>k==='a:only'&&!failed&&(failed=true));await x.sync();assert.equal(x.writes.length,1);assert.equal(x.storage.getItem('a:mine'),null);assert.equal(x.storage.getItem('a:only'),null);assert.deepEqual(JSON.parse(x.storage.getItem('a:fav')),['local']);assert.equal(x.meta().last,null);assert.match(x.state().message,/no se pudo guardar toda/);x.fail(null);await x.sync();assert.deepEqual(JSON.parse(x.storage.getItem('a:mine')),['bank']);assert.equal(JSON.parse(x.storage.getItem('a:only')),true);assert.ok(x.meta().last)});
test('Metadata quota failure also rolls back local changes without creating extra storage keys',async()=>{const x=fixture();x.remote(x.snapshot({mine:['bank']}));const keys=[...x.disk.keys()];x.fail(k=>k==='salego61-sync-a');await x.sync();assert.equal(x.storage.getItem('a:mine'),null);assert.equal(x.meta().last,null);assert.deepEqual([...x.disk.keys()],keys);assert.match(x.state().message,/no se pudo guardar toda/)});
test('Corrupt local state blocks network and indicates unknown status',async()=>{const x=fixture();x.storage.setItem('a:fav','{bad');assert.equal(x.run("localPending68('a')"),'unknown');await x.sync();assert.equal(x.reads,0);assert.equal(x.writes.length,0);assert.equal(x.storage.getItem('a:fav'),'{bad')});
