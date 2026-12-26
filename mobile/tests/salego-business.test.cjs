const {test}=require('node:test');
const assert=require('node:assert/strict');
const b=require('../src/salego/business-core');
const s=require('../src/salego/subscription-core');
const {updatedEnv}=require('../scripts/setup-beta-auth.cjs');
const profile={name:'Comercio de prueba',category:'Gastronomía',commune:'Santiago'};
const draft={id:'d-1',title:'Oferta de prueba',offer:'Precio de prueba',terms:'Condición de prueba',start:'2027-01-01',end:'2027-01-31',status:'draft'};
test('MX-17 restauración anterior: espacio de empresa vacío, sin perfil autenticado ni plan',()=>{
 assert.deepEqual(b.cleanWorkspace(undefined),{profile:null,drafts:[]});
 assert.deepEqual(b.cleanWorkspace({profile:{},drafts:[draft],verified:true}),{profile:null,drafts:[]});
});
test('MX-17 perfil y promociones son locales, obligatorios y nunca tienen estado publicado',()=>{
 const business=b.saveProfile(null,{...profile,ownerUid:'other',verified:true});
 const withDraft=b.saveDraft(business,{...draft,status:'published',uid:'other',active:true,redemptions:500});
 assert.deepEqual(withDraft,{profile,drafts:[draft]});
 assert.deepEqual(b.cleanWorkspace(JSON.parse(JSON.stringify(withDraft))),withDraft);
 assert.deepEqual(b.saveDraft(null,draft),{profile:null,drafts:[]});
});
test('MX-17 valida campos, fechas y orden de vigencia sin perder borradores',()=>{
 const initial=b.saveDraft(b.saveProfile(null,profile),draft);
 for(const malformed of [{...draft,terms:' '},{...draft,end:'2027-02-31'},{...draft,start:'2027-03-01'},{...draft,id:''}]){
  assert.deepEqual(b.saveDraft(initial,malformed),initial);
 }
 assert.deepEqual(b.saveProfile(initial,{name:'',category:'',commune:''}),initial);
});
test('MX-17 edición y eliminación de borradores independientes del perfil y planes',()=>{
 const w=b.saveDraft(b.saveProfile(null,profile),draft);
 const edited=b.saveDraft(w,{...draft,title:'Nuevo título'});
 assert.equal(edited.drafts.length,1);
 assert.equal(edited.drafts[0].title,'Nuevo título');
 assert.deepEqual(b.removeDraft(edited,draft.id),{profile,drafts:[]});
 const day='2026-12-25';
 const plans=s.saveDemo({},s.quote('negocios-plus','monthly','purchase',day),day);
 assert.equal(s.subscriptionView(plans,'negocios',day).actualPlan,null);
 assert.equal(s.subscriptionView(plans,'personas',day).actualPlan,'personas-free');
 assert.equal(s.subscriptionView(plans,'negocios',day).billingEnabled,false);
});
test('MX-17 máximo de borradores, deduplicación y restauración defensiva',()=>{
 const drafts=Array.from({length:55},(_,i)=>({...draft,id:'draft-'+i}));
 const restored=b.cleanWorkspace({profile,drafts:[draft,draft,...drafts]});
 assert.equal(restored.drafts.length,b.LIMIT);
 assert.equal(new Set(restored.drafts.map(x=>x.id)).size,b.LIMIT);
 assert.deepEqual(b.saveDraft(restored,{...draft,id:'new'}),restored);
 assert.equal(b.saveDraft(restored,{...draft,title:'Edición'}).drafts[0].title,'Edición');
});
test('MX-17 configuración de beta conserva variables ajenas y no acepta formato inválido',()=>{
 const key='AIza'+'X'.repeat(35);
 const previous='# otras variables\nOTHER=value\nEXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED=false\nEXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY=old\n';
 const env=updatedEnv(previous,key);
 assert.equal(env,'# otras variables\nOTHER=value\nEXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED=true\nEXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY='+key+'\n');
 assert.throws(()=>updatedEnv(previous,'private-key'));
});
