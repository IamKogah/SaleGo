'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const a=require('../scripts/automatico.cjs'),read=f=>fs.readFileSync(path.resolve(__dirname,'../..',f),'utf8');
test('La tarea corre a diario, con el usuario normal, y al encender si el equipo estaba apagado',()=>{
 const x=a.taskXml({folder:'C:\\Users\\ma & tia\\SaleGo',time:'10:20',day:'2026-12-28',user:'PC\\matia'});
 for(const v of ['2026-12-28T10:20:00','<DaysInterval>1<','LeastPrivilege','InteractiveToken','<StartWhenAvailable>true','IgnoreNew','<Arguments>correr<','ma &#38; tia\\SaleGo\\automatico.cmd'])assert.ok(x.includes(v),v);
 assert.ok(!/HighestAvailable|Password/.test(x));
});
test('La hora se valida',()=>{assert.equal(a.hour(),'10:20');assert.equal(a.hour('9:05'),'09:05');for(const v of ['25:00','10','10:20 & calc'])assert.throws(()=>a.hour(v))});
test('Reintenta una vez y deja anotado si se publicó o falló',async()=>{
 const go=async codes=>{let saved,waits=0,n=0;const code=await a.run({attempt:async()=>codes[n++],wait:async()=>{waits++},save:s=>{saved=s},state:{ok:'2026-12-20T00:00:00.000Z'},now:()=>'2026-12-28T13:20:00.000Z',log(){}});return {code,saved,waits,n}};
 assert.deepEqual(await go([0]),{code:0,saved:{ok:'2026-12-28T13:20:00.000Z'},waits:0,n:1});
 assert.deepEqual(await go([1,0]),{code:0,saved:{ok:'2026-12-28T13:20:00.000Z'},waits:1,n:2});
 const bad=await go([1,1]);assert.equal(bad.code,1);assert.equal(bad.saved.ok,'2026-12-20T00:00:00.000Z');assert.ok(bad.saved.failed);
});
test('Avisa si lleva días sin actualizar',()=>{
 const now=new Date('2026-12-28T13:00:00Z');
 assert.ok(a.describe({ok:'2026-12-20T13:00:00.000Z'},now).some(l=>/AVISO/.test(l)));
 assert.ok(!a.describe({ok:'2026-12-28T12:00:00.000Z'},now).some(l=>/AVISO/.test(l)));
});
test('Nunca trae código nuevo sola ni toca la beta privada',()=>{
 const code=read('mobile/scripts/automatico.cjs').replace(/\/\/.*/g,'')+read('automatico.cmd');
 assert.ok(!/git |panel-empresas|publicar-empresas/.test(code));assert.match(code,/beta-gratis\.cmd/);
});
