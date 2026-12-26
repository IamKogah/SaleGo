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

const day='2027-01-25';
function workspace(...items){return b.cleanWorkspace({profile,drafts:items});}
test('MX-19 antiguo borrador conserva compatibilidad sin estado publicado',()=>{
 assert.equal(b.stage(draft,day),'draft');
 const ready=b.setStage(workspace(draft),draft.id,'ready',day);
 assert.equal(ready.drafts[0].status,'draft');
 assert.equal(b.stage(ready.drafts[0],day),'ready');
 assert.deepEqual(b.cleanWorkspace(JSON.parse(JSON.stringify(ready))),ready);
 assert.deepEqual(b.setStage(ready,draft.id,'published',day),ready);
});
test('MX-19 cualquier edición de una promoción preparada exige revisar nuevamente',()=>{
 const ready=b.setStage(workspace(draft),draft.id,'ready',day);
 const edited=b.saveDraft(ready,{...ready.drafts[0],terms:'Nuevas condiciones'});
 assert.equal(edited.drafts.length,1);
 assert.equal(b.stage(edited.drafts[0],day),'draft');
 assert.equal(edited.drafts[0].localStage,undefined);
 assert.equal(b.stage(ready.drafts[0],day),'ready');
});
test('MX-19 archivar es reversible y no concede permisos ni activa cupos',()=>{
 const w=workspace(draft);
 const archived=b.setStage(w,draft.id,'archived',day);
 assert.equal(b.stage(archived.drafts[0],day),'archived');
 assert.deepEqual(b.setStage(archived,draft.id,'ready',day),archived);
 assert.deepEqual(b.setStage(archived,draft.id,'draft',day),w);
});
test('MX-19 vencimiento regresa la preparación efectiva sin enviar a revisión',()=>{
 const ready=b.setStage(workspace(draft),draft.id,'ready',day);
 assert.equal(b.stage(ready.drafts[0],'2027-02-01'),'draft');
 assert.deepEqual(b.setStage(workspace(draft),draft.id,'ready','2027-02-01'),workspace(draft));
 assert.deepEqual(b.setStage(workspace(draft),draft.id,'ready','invalid'),workspace(draft));
 assert.equal(b.windowState(draft,'2027-01-01'),'current');
 assert.equal(b.windowState(draft,'2027-01-31'),'current');
 assert.equal(b.windowState(draft,'2026-12-31'),'upcoming');
});
test('MX-19 dashboard calcula etapas y fechas reales, no incluye archivo en calendario',()=>{
 const upcoming={...draft,id:'up',start:'2027-02-01',end:'2027-02-15'};
 const expired={...draft,id:'expired',start:'2027-01-01',end:'2027-01-24',localStage:'ready'};
 const archive={...draft,id:'archive',localStage:'archived'};
 const throughToday={...draft,id:'today',end:day};
 const week={...draft,id:'week',end:'2027-02-01'};
 const out={...draft,id:'out',end:'2027-02-02'};
 const w=workspace({...draft,localStage:'ready'},upcoming,expired,archive,throughToday,week,out);
 const stats=b.overview(w,day);
 assert.deepEqual({total:stats.total,draft:stats.draft,ready:stats.ready,archived:stats.archived,upcoming:stats.upcoming,current:stats.current,expired:stats.expired},{total:7,draft:5,ready:1,archived:1,upcoming:1,current:4,expired:1});
 assert.deepEqual(stats.expiring.map(x=>x.id),['today','d-1','week']);
 assert.equal(stats.draft+stats.ready+stats.archived,stats.total);
 assert.equal('redemptions' in stats,false);
});
test('MX-19 búsqueda y filtros conservan la separación entre etapas y acentos',()=>{
 const ready={...draft,id:'ready',title:'Promoción especial',localStage:'ready'};
 const archived={...draft,id:'archive',title:'Promoción especial',localStage:'archived'};
 const w=workspace(draft,ready,archived);
 assert.deepEqual(b.selectDrafts(w,day,'ready','PROMOCION').map(x=>x.id),['ready']);
 assert.deepEqual(b.selectDrafts(w,day,'archived','').map(x=>x.id),['archive']);
 assert.equal(b.selectDrafts(w,day,'draft','no match').length,0);
 assert.equal(b.selectDrafts(w,day,'all').length,3);
});
test('MX-19 recuperación defensiva descarta etapas ajenas y datos comerciales inventados',()=>{
 const result=b.cleanWorkspace({profile:{...profile,verified:true},drafts:[{...draft,localStage:'published',views:100,status:'published'}],redemptions:50});
 assert.deepEqual(result,workspace(draft));
 assert.deepEqual(b.overview({},day),{total:0,draft:0,ready:0,archived:0,upcoming:0,current:0,expired:0,expiring:[]});
});
