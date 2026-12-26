'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const onboarding=require('../src/salego/onboarding-core');
const programs=require('../src/salego/programs.json');
const screen=require('../src/salego/screens-core');

test('legacy and malformed preferences restore as optional personal onboarding',()=>{
 for(const value of [null,undefined,[],{},'negocios',{status:'admin',audience:'administrator'},{status:7,audience:7}]){
  assert.deepEqual(onboarding.clean(value),{status:'pending',audience:'personas'});
 }
});
test('completed and skipped choices persist as UI preferences only',()=>{
 assert.deepEqual(onboarding.clean({status:'completed',audience:'negocios',token:'wrong',role:'admin'}),{status:'completed',audience:'negocios'});
 assert.deepEqual(onboarding.clean({status:'skipped',audience:'personas'}),{status:'skipped',audience:'personas'});
});
test('omitting does not change the current account space or reopen a completed flow',()=>{
 assert.deepEqual(onboarding.skip({status:'pending',audience:'negocios'}),{status:'skipped',audience:'negocios'});
 assert.deepEqual(onboarding.skip({status:'completed',audience:'personas'}),{status:'completed',audience:'personas'});
});
test('completion changes only display preferences, never a role or plan',()=>{
 const previous={status:'pending',audience:'personas',plan:'plus',email:'unused@example.test'};
 assert.deepEqual(onboarding.finish(previous,'negocios'),{status:'completed',audience:'negocios'});
 assert.deepEqual(onboarding.finish(previous,'admin'),{status:'completed',audience:'personas'});
 assert.equal(previous.status,'pending');
});
test('adding banks never removes valid existing banks or duplicates them',()=>{
 const before=['Banco de Chile','Bci'];
 const added=['Bci','Santander','invalid',null,123,'Santander'];
 assert.deepEqual(onboarding.mergeIds(before,added,['Banco de Chile','Bci','Santander']),['Banco de Chile','Bci','Santander']);
 assert.deepEqual(before,['Banco de Chile','Bci']);
});
test('empty and invalid inputs cannot inject preferences',()=>{
 assert.deepEqual(onboarding.mergeIds(null,{},['Bci']),[]);
 assert.deepEqual(onboarding.mergeIds(['Bci'],[],['Bci']),['Bci']);
 assert.deepEqual(onboarding.mergeIds([],['__proto__','constructor'],['Bci']),[]);
});
test('municipal and telecom selections retain existing memberships and Movistar',()=>{
 const municipal=programs.find(p=>p.kind==='municipal');
 const movistar=programs.find(p=>p.kind==='telefonia'&&p.name==='Movistar');
 assert.ok(municipal&&movistar);
 assert.deepEqual(onboarding.mergeIds([municipal.id],[movistar.id,'unknown'],programs.map(p=>p.id)),[municipal.id,movistar.id]);
});
test('interests are additive, catalog-backed, and independent of banks',()=>{
 assert.deepEqual(onboarding.mergeIds(['Farmacias'],['Combustible','Bci','Farmacias'],screen.CATEGORIES),['Farmacias','Combustible']);
});
test('option search handles accents, casing, whitespace and empty searches',()=>{
 assert.equal(onboarding.matches('Viña del Mar Región de Valparaíso',' VINA '),true);
 assert.equal(onboarding.matches('Movistar','MOVI'),true);
 assert.equal(onboarding.matches('Entel','movi'),false);
 assert.equal(onboarding.matches('WOM',''),true);
});

test('the welcome opens by itself only for a new and empty app',()=>{
 const empty=[[],[],[],[],[]];
 assert.equal(onboarding.shouldWelcome({status:'pending',audience:'personas'},empty),true);
 assert.equal(onboarding.shouldWelcome(null,empty),true);
 for(const status of ['skipped','completed'])assert.equal(onboarding.shouldWelcome({status,audience:'personas'},empty),false);
 for(let n=0;n<5;n++)assert.equal(onboarding.shouldWelcome({status:'pending'},empty.map((x,i)=>i===n?['algo']:x)),false);
});
