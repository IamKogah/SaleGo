import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('Restart local demo with pending payment, promotion, cancellation and withdrawal', {timeout:30000},async t=>{
 const folder=mkdtempSync(join(tmpdir(),'salego-demo-'));
 let server,origin;
 async function stop(){
  if(server&&server.exitCode===null&&!server.signalCode){
   const exited=once(server,'exit');
   server.kill();
   await exited;
  }
 }
 t.after(async()=>{await stop();rmSync(folder,{recursive:true,force:true,maxRetries:3})});
 async function start(keep=true){
  await stop();
  server=spawn(process.execPath,[fileURLToPath(new URL('./demo-planes.mjs',import.meta.url)), '--puerto-libre',...(keep?['--guardar']:[])],{
   env:{...process.env,LOCALAPPDATA:folder},stdio:['ignore','pipe','inherit']
  });
  const lines=createInterface({input:server.stdout});
  const {value}=await lines[Symbol.asyncIterator]().next();
  lines.close();
  assert.ok(value,'Demo did not start');
  origin=new URL(value.split(' | ').at(-1)).origin;
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
 }
 async function api(body,role='/',path='account'){
  const r=await fetch(origin+'/members/'+path+'?role='+encodeURIComponent(role),body?{
   method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)
  }:{});
  const data=await r.json();
  assert.equal(r.status,200,JSON.stringify(data));
  return data;
 }
 const feed=()=>api(null,'/cliente','feed');
 const act=action=>api({action,plan:'business'});
 await start();
 const {url}=await api({action:'subscribe',email:'demo@example.invalid',plan:'business',amount:9990,accept:true});
 await start();
 assert.equal((await act('resume')).url,url);
 const back=await fetch(origin+url+'&ok=1',{method:'POST',headers:{origin},redirect:'manual'});
 assert.equal(back.status,303);
 assert.equal(new URL(back.headers.get('location')).origin,origin);
 await act('sync');
 await api({action:'submit',merchant:'Demo',place:'Online',discount:15,starts:'2025-01-01',ends:'2099-01-01',terms:'Sin tope'});
 await start();
 assert.deepEqual(await feed(),[]);
 const {id}=(await api(null,'/revision')).queue[0];
 await api({action:'approve',id},'/revision');
 await act('cancel');
 await start(false);
 assert.deepEqual((await api()).subs,[]);
 assert.deepEqual(await feed(),[]);
 await start();
 await act('sync');
 const [sub]=(await api()).subs;
 assert.equal(sub.state,'cancelled');
 assert.equal(sub.active,true);
 assert.equal(sub.used,1);
 assert.equal((await feed())[0].id,id);
 await api({action:'withdraw',id});
 await start();
 assert.equal((await api()).subs[0].used,0);
 assert.deepEqual(await feed(),[]);
});
