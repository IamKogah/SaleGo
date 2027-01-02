'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const core=require('../src/salego/backup-core');
const src=n=>fs.readFileSync(path.join(__dirname,'../src/salego',n),'utf8');
const data={banks:['Bci'],saved:['a','b'],entries:[{id:'1'}],extra:{incomes:[{},{}],name:'Ana'},daily:{items:[{}]},selectedPrograms:[]};
test('MX-84 la copia vuelve igual y no incluye empresa, sesión ni otros datos',()=>{
 const text=core.make({...data,businessWorkspace:{rut:'1'},refreshToken:'x'},'2026-12-28'),back=core.read(text);
 assert.equal(back.ok,true);assert.equal(back.day,'2026-12-28');assert.deepEqual(back.data,data);
 assert.ok(!/rut|refreshToken/.test(text));
 assert.equal(core.fileName('2026-12-28'),'SaleGo-copia-2026-12-28.json');
});
test('MX-84 un archivo ajeno, dañado, enorme o más nuevo no se acepta',()=>{
 for(const t of ['','{','[]','{"app":"Otra","format":1}',JSON.stringify({app:'SaleGo',format:1,day:'2026-12-28',data:{banks:'x'}}),JSON.stringify({app:'SaleGo',format:1,day:'ayer',data:{}})])assert.equal(core.read(t).ok,false,t);
 assert.match(core.read(JSON.stringify({app:'SaleGo',format:2,day:'2026-12-28',data:{}})).message,/más nueva/);
 assert.match(core.read('x'.repeat(core.LIMIT+1)).message,/demasiado grande/);
});
test('MX-84 el resumen cuenta lo que trae, con singular y plural',()=>{
 assert.deepEqual(core.summary(data),['1 banco','2 favoritos','1 compra anotada','2 ingresos','1 producto en tu lista']);
 assert.deepEqual(core.summary({}),[]);
});
test('MX-84 lo guardado y la copia tienen los mismos campos, salvo la empresa',()=>{
 const main=src('SaleGo.tsx'),line=/const snapshot=\(\)=>\(\{([^}]+)\}\)/.exec(main)[1];
 const fields=line.replace(/:assistantCore.*$/,'').split(',').map(v=>v.trim()).filter(v=>v!=='businessWorkspace').sort();
 assert.deepEqual(fields,[...core.FIELDS].sort());
 assert.match(main,/notify\('Copia recuperada',\(\)=>load\(before\)\)/);
});
