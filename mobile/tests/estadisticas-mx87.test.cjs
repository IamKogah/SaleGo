'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createCounter,visit}=require('../src/salego/usage-core'),{cleanStats,createRemote,ORIGIN}=require('../src/salego/remote-core');
const src=n=>fs.readFileSync(path.join(__dirname,'../src/salego',n),'utf8');
test('MX-86 los avisos de la web usan los colores de la apariencia y Cancelar se lee',()=>{
 const t=src('alert.web.ts');
 assert.match(src('SaleGo.tsx'),/alertColors\(p\)/);
 assert.match(t,/quiet\?ink/);assert.doesNotMatch(t,/#faf6ee|getComputedStyle/);
});
test('MX-87 el contador suma, limita y no lleva nada que identifique',()=>{
 const c=createCounter();for(let i=0;i<80;i++)c.add('screen','Inicio');c.add('visit','new');
 assert.deepEqual(c.take(),{events:[{k:'screen',t:'Inicio',n:50},{k:'visit',t:'new',n:1}]});assert.equal(c.take(),null);
 assert.equal(visit(null,'2026-12-28'),'new');assert.equal(visit('2026-12-27','2026-12-28'),'back');assert.equal(visit('2026-12-28','2026-12-28'),null);
 const t=src('usage.ts');assert.match(t,/credentials:'omit'/);assert.match(t,/globalPrivacyControl/);assert.doesNotMatch(t,/uid|email|authProfile|token/);
});
test('MX-87 las secciones y bancos de la app existen en el vocabulario del servidor',async()=>{
 const {allowed}=await import('../../beta-access/usage.mjs');
 const tabs=/type Tab=([^;]+);/.exec(src('SaleGo.tsx'))[1].split('|').map(v=>v.replaceAll("'",'').trim());
 assert.deepEqual([...allowed.screen].sort(),tabs.sort());
 const banks=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'../../site/ofertas.json'),'utf8')).flatMap?.(o=>o.bank||[])||[]);
 for(const b of banks)assert.ok(allowed.bank.includes(b),b);
});
test('MX-87 la empresa recibe solo totales válidos y con su sesión',async()=>{
 assert.deepEqual(cleanStats({company:null}),{company:null});assert.throws(()=>cleanStats({}));
 let seen;const r=createRemote({token:async()=>'t',fetcher:async(url,o)=>{seen=[url,o.headers.Authorization];return {ok:true,headers:new Headers({'content-type':'application/json'}),json:async()=>({company:'Café',since:'2026-11-29',until:'2026-12-28',totals:{views:3,codes:-1,redeemed:1},days:[{day:'2026-12-28',views:3,redeemed:1},{day:'x'}],promotions:[]})}}});
 const v=await r.stats();assert.deepEqual(seen,[ORIGIN+'/mobile/v1/stats','Bearer t']);
 assert.deepEqual(v.totals,{views:3,codes:0,redeemed:1});assert.equal(v.days.length,1);
});
test('MX-88 el panel del administrador usa los colores actuales de cada apariencia',()=>{
 const {FILE,source}=require('../scripts/temas-panel.cjs');
 assert.equal(fs.readFileSync(FILE,'utf8').replaceAll('\r\n','\n'),source(),'Ejecuta node mobile/scripts/temas-panel.cjs');
});
