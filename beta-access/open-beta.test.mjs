import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {address,check,project,publish} from './open-beta.mjs';
const open=createRequire(import.meta.url)('../mobile/scripts/build-open.cjs');
const list=(domains,name=project)=>JSON.stringify([{'Project Name':'otro','Project Domains':'otro.pages.dev'},{'Project Name':name,'Project Domains':domains}]);
function sample(t,script='1'){
 const dir=mkdtempSync(join(tmpdir(),'open-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(join(dir,'_expo'));writeFileSync(join(dir,'_expo','a.js'),script);
 writeFileSync(join(dir,'index.html'),'<html lang="en"><head><title>SaleGo</title></head><body><script src="/_expo/a.js"></script></body></html>');
 return dir;
}
test('The open beta is static, has share details and strict headers',t=>{
 const dir=sample(t,'x("/vendor/leaflet/leaflet.js")');open.dress(dir,'https://salego-beta.pages.dev');
 assert.ok(open.verify(dir)>8);
 const html=readFileSync(join(dir,'index.html'),'utf8');
 assert.match(html,/og:image" content="https:\/\/salego-beta\.pages\.dev\/icon-512\.png/);assert.match(html,/name="robots" content="noindex"/);
 const headers=readFileSync(join(dir,'_headers'),'utf8');
 for(const v of ["script-src 'self';","frame-ancestors 'none'",'geolocation=(self)','X-Robots-Tag: noindex'])assert.ok(headers.includes(v),v);
 assert.ok(!/firebase|googleapis|workers\.dev/.test(headers));
 assert.ok(headers.split('\n').every(l=>l.length<2000));
});
test('Building stops if a key, a private file or a missing piece would be published',t=>{
 assert.throws(()=>open.dress(sample(t),'https://malo.example'),/Dirección/);
 for(const [text,error] of [['"AIza'+'x'.repeat(35)+'"',/clave/],['"/vendor/falta/a.js"',/Falta el archivo/]]){const dir=sample(t,text);open.dress(dir,'https://a.pages.dev');assert.throws(()=>open.verify(dir),error)}
 const dir=sample(t);open.dress(dir,'https://a.pages.dev');writeFileSync(join(dir,'x.env'),'');assert.throws(()=>open.verify(dir),/no deben publicarse/);
});
test('The address comes from Cloudflare, including a suffix, and is never guessed',()=>{
 assert.equal(address(list('salego-beta-4xk.pages.dev, app.example')),'https://salego-beta-4xk.pages.dev');
 assert.equal(address('aviso\n'+list('x.pages.dev','ajeno')),'');
 assert.throws(()=>address('nada'));assert.throws(()=>address(list('salego.example')));
});
test('Publishing creates the project once, builds for its address and confirms the result',async()=>{
 const calls=[],built=[];let made=false;
 const run=(...a)=>{calls.push(a.slice(0,3).join(' '));if(a[2]==='create')made=true;return a[2]==='list'?(made?list('salego-beta.pages.dev'):'[]'):''};
 let tries=0;
 const url=await publish({run,make:v=>built.push(v),test:async()=>{if(!tries++)throw Error('aún no')},wait:async()=>{},log(){}});
 assert.equal(url,'https://salego-beta.pages.dev');assert.deepEqual(built,[url]);
 assert.equal(calls.filter(c=>c.includes('create')).length,1);assert.ok(calls.at(-1).startsWith('pages deploy'));
 calls.length=0;await publish({run,make(){},test:async()=>{},wait:async()=>{},log(){}});assert.ok(!calls.some(c=>c.includes('create')));
 await assert.rejects(publish({run,make(){},test:async()=>{throw Error('caída')},wait:async()=>{},log(){}}),/falta confirmar/);
});
test('The published page is checked before the link is offered',async()=>{
 const page=(status,csp)=>async u=>new Response(u.endsWith('.js')?'1':'SaleGo · Beta gratis<script src="/_expo/a.js">',{status,headers:csp?{'content-security-policy':"frame-ancestors 'none'"}:{}});
 await check('https://a.pages.dev',page(200,true));
 await assert.rejects(check('https://a.pages.dev',page(500,true)));await assert.rejects(check('https://a.pages.dev',page(200,false)),/seguridad/);
});
test('With optional accounts only their own public key is allowed in the build',t=>{
 const key='AIza'+'k'.repeat(35),dir=sample(t,'"'+key+'"');open.dress(dir,'https://salego-beta.pages.dev',true);
 assert.ok(open.verify(dir,key)>8);assert.throws(()=>open.verify(dir),/clave/);assert.throws(()=>open.verify(dir,'AIza'+'z'.repeat(35)),/clave/);
 assert.match(readFileSync(join(dir,'_headers'),'utf8'),/identitytoolkit\.googleapis\.com/);
});
