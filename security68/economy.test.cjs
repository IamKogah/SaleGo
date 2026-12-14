const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
function line(prefix){const found=source.split('\n').filter(x=>x.startsWith(prefix));assert.equal(found.length,1,prefix);return found[0]}
function fixture(){
 let now=300000, next=0, runs=0;
 const timers=new Map(),listeners={},intervals=[];
 const c={uid:'a',generation:1,enabled:true,busy:false,conflicts:null,timer:null,lastTry:0};
 const nav={onLine:true};
 const doc={visibilityState:'visible',addEventListener:(k,fn)=>listeners[k]=fn};
 const scope={cloud61:c,navigator:nav,document:doc,window:{addEventListener:(k,fn)=>listeners[k]=fn},Date:{now:()=>now},accountScope60:'a',syncKeys61:['fav'],current61:(u,g)=>c.uid===u&&c.generation===g&&u===scope.accountScope60,clearTimeout:id=>timers.delete(id),setTimeout:(fn,delay)=>{const id=++next;timers.set(id,{fn,delay});return id},setInterval:(fn,delay)=>intervals.push({fn,delay}),drawCloud61:()=>{},errCloud61:()=> 'error',syncRun61:()=>{if(!c.enabled||c.busy||c.conflicts)return;runs++;c.lastTry=now;}};
 vm.createContext(scope);
 vm.runInContext([line('function schedule61('),line('function changed61('),line('async function syncNow61('),line('const CLOUD_IDLE_CHECK68='),line('function idleCheck68('),line("window.addEventListener('online',()=>schedule61(150))")].join('\n'),scope);
 return {c,nav,doc,scope,timers,listeners,intervals,now:v=>{now=v},runs:()=>runs,call:(code)=>vm.runInContext(code,scope),fire:()=>{const t=timers.get(c.timer);assert.ok(t);timers.delete(c.timer);return t.fn()}};
}
test('Idle remote checks only after five minutes; local clock tick is not a read',()=>{const x=fixture();assert.equal(x.intervals[0].delay,30000);x.now(299999);x.intervals[0].fn();assert.equal(x.timers.size,0);x.now(300000);x.intervals[0].fn();assert.equal(x.timers.size,1);x.fire();assert.equal(x.runs(),1);x.now(329999);x.intervals[0].fn();assert.equal(x.timers.size,0)});
test('Focus and visibility refresh after a minute, not on every focus',()=>{const x=fixture();x.now(59999);x.listeners.focus();assert.equal(x.timers.size,0);x.now(60000);x.listeners.visibilitychange();assert.equal(x.timers.get(x.c.timer).delay,150);x.fire();assert.equal(x.runs(),1);x.listeners.focus();assert.equal(x.timers.size,0)});
test('Offline, hidden, paused, busy and conflict idle checks do not schedule',()=>{for(const [obj,k,v] of [['nav','onLine',false],['doc','visibilityState','hidden'],['c','enabled',false],['c','busy',true],['c','conflicts',{}],['scope','accountScope60','b']]){const x=fixture();x[obj][k]=v;x.intervals[0].fn();assert.equal(x.timers.size,0,k)}});
test('Local change stays at 1.4 seconds; idle check never replaces pending change',()=>{const x=fixture();x.call("changed61('fav')");const id=x.c.timer;assert.equal(x.timers.get(id).delay,1400);x.intervals[0].fn();x.listeners.focus();assert.equal(x.c.timer,id);x.fire();assert.equal(x.runs(),1)});
test('Reconnect and manual sync stay immediate and do not duplicate timers',async()=>{const x=fixture();x.listeners.online();assert.equal(x.timers.get(x.c.timer).delay,150);await x.call('syncNow61()');assert.equal(x.timers.size,0);assert.equal(x.runs(),1)});
test('Stale scheduled callback and deferred lock cannot run against another account',async()=>{const x=fixture();x.call('schedule61()');const fn=x.timers.get(x.c.timer).fn;x.c.uid='b';x.c.generation++;x.scope.accountScope60='b';fn();assert.equal(x.runs(),0);let callback;x.nav.locks={request:(name,opts,cb)=>{callback=cb;return Promise.resolve()}};await x.call('syncNow61()');x.c.uid='c';x.c.generation++;x.scope.accountScope60='c';callback({});assert.equal(x.runs(),0);callback(null);assert.equal(x.runs(),0)});
test('Lock contention retries without overriding pending local edits',async()=>{const x=fixture();x.nav.locks={request:(name,opts,cb)=>Promise.resolve(cb(null))};await x.call('syncNow61()');assert.equal(x.timers.get(x.c.timer).delay,2000);x.call("changed61('fav')");assert.equal(x.timers.get(x.c.timer).delay,1400)});
