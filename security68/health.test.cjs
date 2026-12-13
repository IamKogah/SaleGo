const {test}=require('node:test');const assert=require('node:assert/strict');const {snapshot}=require('../site/health68.js');const get=s=>Object.fromEntries(snapshot(s));
test('unknown is not healthy',()=>assert.equal(get({signed:true,syncEnabled:true})['Cloud Sync'],'Sin verificar'));
test('offline preserves local',()=>assert.equal(get({signed:true,syncEnabled:true,online:false})['Cloud Sync'],'Cambios locales'));
test('conflicts not healthy',()=>assert.equal(get({signed:true,syncEnabled:true,syncConflict:true})['Cloud Sync'],'Conflicto pendiente'));
test('not signed in',()=>assert.equal(get({signed:false})['Smart Push'],'No aplica'));
test('permission revoked',()=>assert.equal(get({signed:true,pushActive:true,pushSupported:true,pushConfigured:true,pushPermission:'denied'})['Smart Push'],'Requiere revisión'));
test('no diagnostic leakage',()=>assert.doesNotMatch(JSON.stringify(snapshot({syncLast:'token-secret',signed:true,syncEnabled:true,email:'private-email'})),/token-secret|private-email/));
test('historic authorization not current authorization',()=>assert.match(get({signed:true,adminAllowed:true})['Smart Admin'],/vigencia sin verificar/));
test('catalog received not precision proven',()=>assert.match(get({collectorMode:'live'})['Smart Collector Precision'],/precisión sin verificar/));
