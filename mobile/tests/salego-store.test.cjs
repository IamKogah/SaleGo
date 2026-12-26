const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {review,load}=require('../scripts/check-store.cjs');
const root=path.join(__dirname,'..');
const good={expo:{ios:{bundleIdentifier:'cl.ejemplo.app'},android:{package:'cl.ejemplo.app'}},icon:{width:1024,height:1024,alpha:false},legal:{ready:true,DOCS:{}},origin:'https://api.ejemplo.cl',project:'ejemplo',env:{EXPO_PUBLIC_SALEGO_STORE:'true'}};
test('MX-34 la revisión de tienda aprueba solo con todo completo',()=>{
 assert.ok(review(good).every(v=>v.ok));
 for(const change of [{env:{}},{icon:{width:512,height:512,alpha:false}},{icon:{width:1024,height:1024,alpha:true}},{legal:{ready:false,DOCS:{}}},{legal:{ready:true,DOCS:{a:'etapa beta'}}},{origin:'https://x-beta.workers.dev'},{project:'salego-beta'},{expo:{ios:{bundleIdentifier:'Mal ID'},android:{package:'cl.ejemplo.app'}}}])
  assert.equal(review({...good,...change}).filter(v=>!v.ok).length,1);
});
test('MX-34 el ícono actual ya cumple el tamaño y no tiene transparencia',()=>{
 assert.ok(review(load(root,{})).find(v=>v.title.startsWith('Ícono')).ok);
});
