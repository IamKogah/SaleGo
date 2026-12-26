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
 assert.equal((await call('/app/_expo/a.js',{signed:false})).status,401);
 const page=await call('/app/');
 assert.equal(page.status,200);assert.match(page.headers.get('cache-control'),/no-store/);
 const policy=page.headers.get('content-security-policy');
 assert.match(policy,/connect-src 'self' https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com https:\/\/raw\.githubusercontent\.com\/IamKogah\/SaleGo\/;/);
 assert.match(policy,/frame-ancestors 'none'/);
 assert.equal((await call('/app/_expo/a.js')).headers.get('cache-control'),'private, max-age=86400');
 assert.equal((await call('/app')).headers.get('location'),'/app/');
 assert.equal((await call('/app/missing.js')).status,404);
 assert.equal((await call('/app/',{method:'POST'})).status,405);
 const home=await call('/');
 assert.match(await home.text(),/Nueva versión de SaleGo/);
 assert.ok(!home.headers.get('content-security-policy').includes('identitytoolkit'));
});
test('Opening the app without a session goes through sign-in and returns to the app',async t=>{
 const env={...configuration('test','fixtureClientId00001').vars,BETA_SESSION_KEY:key.toString('base64url'),GITHUB_CLIENT_SECRET:'fixture',WEB_APP:'enabled',SALEGO_DB:{},ASSETS:{fetch:()=>assert.fail('no assets without a session')}};
 const go=(path,cookie='')=>companies.fetch(new Request(origin+path,{redirect:'manual',headers:cookie?{cookie}:{}}),env);
 for(const path of ['/app','/app/']){const r=await go(path);assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/')}
 const hint=(await go('/app/')).headers.getSetCookie();assert.equal(hint.length,1);
 assert.match(hint[0],/^__Host-salego-beta-app=1;.*Secure; HttpOnly; SameSite=Lax$/);
 const pair=hint[0].split(';')[0];assert.equal((await go('/',pair)).status,401);
 t.mock.method(globalThis,'fetch',async url=>String(url).includes('access_token')?Response.json({access_token:'x',scope:'',token_type:'bearer'}):Response.json({id:367581084}));
 const enter=async extra=>{const login=await go('/_beta/login'),state=new URL(login.headers.get('location')).searchParams.get('state');return go('/_beta/callback?code=ok&state='+state,[login.headers.getSetCookie()[0].split(';')[0],extra].filter(Boolean).join('; '))};
 const back=await enter(pair);assert.equal(back.status,303);assert.equal(back.headers.get('location'),'/app/');
 const set=back.headers.getSetCookie();assert.ok(set.some(c=>c.startsWith('__Host-salego-beta-session=3')));assert.ok(set.some(c=>/^__Host-salego-beta-app=;.*Max-Age=0/.test(c)));
 assert.equal((await enter('')).headers.get('location'),'/?empresas');
 assert.equal((await go('/_beta/callback?code=ok&state=bad',pair)).status,401);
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
