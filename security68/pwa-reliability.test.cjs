const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../site/sw.js'),'utf8');
const origin='https://example.invalid/SaleGo/';
function fixture({status=200,networkError=false,openError=false,putError=false,matchError=false,old=true,redirected=false}={}){
 const handlers={},writes=[],reads=[],network=[],disk=new Map();
 if(old){disk.set(origin+'index.html','cached shell');disk.set(origin+'ofertas.json','cached catalog')}
 const cache={put:async(k,r)=>{writes.push(k);if(putError)throw Error('quota');disk.set(k,await r.text())},match:async k=>{reads.push(k);if(matchError)throw Error('storage');return disk.has(k)?new Response(disk.get(k),{headers:{'Content-Type':'text/plain'}}):undefined}};
 const scope={URL,Response,Headers,caches:{open:async()=>{if(openError)throw Error('storage');return cache}},fetch:async req=>{network.push(req.url);if(networkError)throw Error('offline');const r=new Response('network '+status,{status});if(redirected)Object.defineProperty(r,'redirected',{value:true});return r},self:{registration:{scope:origin},addEventListener:(k,fn)=>handlers[k]=fn}};
 vm.createContext(scope);vm.runInContext(source,scope);
 function dispatch(relative,mode='cors',method='GET'){let answer;handlers.fetch({request:{url:relative.startsWith('https:')?relative:origin+relative,method,mode},respondWith:p=>answer=p});return answer}
 return {dispatch,writes,reads,network,disk,handlers};
}
test('Fresh public data is cached under canonical key',async()=>{const x=fixture();const r=await x.dispatch('ofertas.json');assert.equal(await r.text(),'network 200');assert.equal(x.disk.get(origin+'ofertas.json'),'network 200');assert.equal(r.headers.get('X-SaleGo-Cache'),null)});
test('Offline and temporary HTTP responses recover existing cache with marker',async()=>{for(const opts of [{networkError:true},{status:500},{status:503},{status:408},{status:429}]){const x=fixture(opts);const r=await x.dispatch('ofertas.json');assert.equal(await r.text(),'cached catalog');assert.equal(r.headers.get('X-SaleGo-Cache'),'offline');assert.equal(x.writes.length,0)}});
test('Permanent HTTP failures remain visible',async()=>{for(const status of [401,403,404,410]){const x=fixture({status});const r=await x.dispatch('ofertas.json');assert.equal(r.status,status);assert.equal(x.reads.length,0)}});
test('Cache open, put or read errors never hide successful network response',async()=>{for(const opts of [{openError:true},{putError:true},{matchError:true}]){const x=fixture(opts);const r=await x.dispatch('ofertas.json');assert.equal(await r.text(),'network 200')}});
test('Without cache return original HTTP failure or network error',async()=>{for(const opts of [{old:false},{openError:true},{matchError:true}]){const x=fixture({...opts,status:503});assert.equal((await x.dispatch('ofertas.json')).status,503);const y=fixture({...opts,networkError:true});assert.equal((await y.dispatch('ofertas.json')).type,'error')}});
test('Notification navigation can use offline shell without poisoning canonical cache',async()=>{const x=fixture();assert.equal(await (await x.dispatch('?push=1','navigate')).text(),'network 200');assert.equal(x.writes.length,0);const y=fixture({networkError:true});const r=await y.dispatch('?push=1','navigate');assert.equal(await r.text(),'cached shell');assert.equal(r.headers.get('X-SaleGo-Cache'),'offline')});
test('Private config, external URLs, writes and query data bypass interception',()=>{const x=fixture();for(const [u,mode,method] of [['firebase-config.json'],['push-config.json'],['https://other.invalid/SaleGo/ofertas.json'],['https://example.invalid/SaleGoOther/ofertas.json'],['ofertas.json','cors','POST'],['ofertas.json?private=1']])assert.equal(x.dispatch(u,mode,method),undefined);assert.equal(x.network.length,0)});
test('Redirected responses are returned but never cached',async()=>{const x=fixture({redirected:true});assert.equal((await x.dispatch('ofertas.json')).status,200);assert.equal(x.writes.length,0)});
