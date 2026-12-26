import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHmac} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import companies,{companyOrigin as origin} from './companies-worker.mjs';
import {configuration} from './launch-companies.mjs';

const key=randomBytes(32);
const call=(path,{signed=true,on=true,method='GET'}={})=>{
 const env={...configuration('test','fixtureClientId00001').vars,BETA_SESSION_KEY:key.toString('base64url'),GITHUB_CLIENT_SECRET:'fixture',...(on?{WEB_APP:'enabled'}:{}),SALEGO_DB:{},
  ASSETS:{fetch(req){const p=new URL(req.url).pathname;assert.equal(req.headers.get('cookie'),p.startsWith('/app')?null:req.headers.get('cookie'));
   return p==='/app/'||p==='/'?new Response('<html><head></head></html>',{headers:{'Content-Type':'text/html'}}):p==='/app/_expo/a.js'?new Response('1',{headers:{'Content-Type':'text/javascript'}}):new Response(null,{status:404})}}};
 const data='367581084.'+(Math.floor(Date.now()/1000)+60);
 const cookie='__Host-salego-beta-session='+data+'.'+createHmac('sha256',key).update(origin+'/'+data).digest('base64url');
 return companies.fetch(new Request(origin+path,{method,redirect:'manual',headers:signed?{cookie}:{}}),env);
};
test('The web app stays behind the private sign-in and only reaches Firebase sign-in',async()=>{
 for(const path of ['/app','/app/','/app/_expo/a.js'])assert.equal((await call(path,{signed:false})).status,401);
 const page=await call('/app/');
 assert.equal(page.status,200);assert.match(page.headers.get('cache-control'),/no-store/);
 const policy=page.headers.get('content-security-policy');
 assert.match(policy,/connect-src 'self' https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com;/);
 assert.match(policy,/frame-ancestors 'none'/);
 assert.equal((await call('/app/_expo/a.js')).headers.get('cache-control'),'private, max-age=86400');
 assert.equal((await call('/app')).headers.get('location'),'/app/');
 assert.equal((await call('/app/missing.js')).status,404);
 assert.equal((await call('/app/',{method:'POST'})).status,405);
 const home=await call('/');
 assert.match(await home.text(),/Nueva versión de SaleGo/);
 assert.ok(!home.headers.get('content-security-policy').includes('identitytoolkit'));
});
test('Without the compiled app nothing changes in the current website',async()=>{
 assert.equal((await call('/app/',{on:false})).status,404);
 assert.ok(!(await (await call('/',{on:false})).text()).includes('Nueva versión'));
});
test('The compiled page is rewritten and rejected when its links are wrong',t=>{
 const {polish,verify}=createRequire(import.meta.url)('../mobile/scripts/build-web.cjs');
 const dir=mkdtempSync(join(tmpdir(),'sg-web-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(join(dir,'assets','node_modules'),{recursive:true});writeFileSync(join(dir,'assets','node_modules','f.ttf'),'x');
 writeFileSync(join(dir,'a.js'),'"/app/assets/node_modules/f.ttf"');writeFileSync(join(dir,'index.html'),'<html lang="en"><title>S</title><script src="/app/a.js"></script></html>');
 polish(dir);assert.ok(verify(dir)>=3);
 assert.ok(existsSync(join(dir,'assets','lib','f.ttf')));assert.match(readFileSync(join(dir,'a.js'),'utf8'),/assets\/lib/);
 writeFileSync(join(dir,'index.html'),'<script src="/a.js"></script>');assert.throws(()=>verify(dir),/enlaces/);
});
