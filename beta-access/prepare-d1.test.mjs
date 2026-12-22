import test from 'node:test';
import assert from 'node:assert/strict';
import {remote} from './prepare-d1.mjs';

const target={name:'salego-empresas-pruebas',uuid:'12345678-1234-1234-1234-123456789abc'};
const expected=[['memberships','CREATE TABLE memberships (owner TEXT)']];
function fixture({exists=false,schema=[]}={}){
 const writes=[],configured=[];
 function run(...args){
  assert.equal(args[0],'d1');
  if(args[1]==='list')return JSON.stringify([{...target,name:'production'},...(exists?[target]:[])]);
  if(args[1]==='create'){
   assert.deepEqual(args.slice(2),[target.name,'--no-update-config']);
   exists=true;
   writes.push('create');
   return '';
  }
  assert.equal(configured.at(-1),target.uuid);
  assert.deepEqual(args.slice(1,4),['execute','SALEGO_DB','--remote']);
  if(args.includes('--file')){
   assert.deepEqual(args.slice(4),['--file','schema.sql','--yes']);
   writes.push('schema');
   schema=expected;
   return '';
  }
  assert.match(args.at(-1),/^SELECT name,sql FROM sqlite_master/);
  return JSON.stringify([{success:true,results:schema.map(([name,sql])=>({name,sql}))}]);
 }
 return {writes,check:mode=>remote(mode,run,id=>configured.push(id),expected)};
}
test('Review does not create, import or deploy',()=>{
 for(const options of [{},{exists:true},{exists:true,schema:expected}]){
  const f=fixture(options);
  f.check('revisar');
  assert.deepEqual(f.writes,[]);
 }
});
test('Create targets only the isolated database and rerunning is read-only',()=>{
 const f=fixture();
 f.check('crear');
 f.check('crear');
 assert.deepEqual(f.writes,['create','schema']);
});
test('Resume only an empty database and reject incompatible schemas',()=>{
 const empty=fixture({exists:true});
 empty.check('crear');
 assert.deepEqual(empty.writes,['schema']);
 const conflict=fixture({exists:true,schema:[['unknown','CREATE TABLE unknown (id TEXT)']]});
 assert.throws(()=>conflict.check('crear'),/no coincide/);
 assert.deepEqual(conflict.writes,[]);
});
test('Authentication or malformed listing never falls back to creation',()=>{
 for(const invalid of ['{}','not json',JSON.stringify([target,target])]){
  const calls=[];
  assert.throws(()=>remote('crear',(...args)=>{calls.push(args[1]);return invalid},()=>{},expected));
  assert.deepEqual(calls,['list']);
 }
});
