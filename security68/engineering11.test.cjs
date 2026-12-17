const {test}=require('node:test');
const assert=require('node:assert/strict');
const {snapshot,betaSnapshot,probeStorage}=require('../site/health68.js');
const fs=require('node:fs');
const read=p=>fs.readFileSync(require('node:path').resolve(__dirname,'..',p),'utf8');
const get=s=>Object.fromEntries(betaSnapshot(s));
test('beta OAuth identity is not Firebase authority',()=>{
 const rows=get({betaProfileValid:true,signed:true,adminAllowed:true,planChecked:true,syncEnabled:true,pushActive:true});
 assert.match(rows.Autenticación,/sesión actual sin comprobar/);
 for(const label of ['Cloud Sync','Smart Push','Smart Admin','Service Worker'])assert.match(rows[label],/Desactivado/);
 assert.match(rows['SaleGo Plus'],/sin cobros/);
 assert.match(get({betaProfileValid:false}).Autenticación,/sin verificar/);
 assert.match(get({betaProfileValid:true,betaSession:'confirmed'}).Autenticación,/no implica permisos Firebase/);
 assert.match(get({betaProfileValid:true,betaSession:'rejected'}).Autenticación,/rechazada/);
 assert.match(get({betaProfileValid:true,betaSession:'unavailable'}).Autenticación,/No se pudo/);
});
test('beta never claims catalog verified or exposes input fields',()=>{
 const rows=get({collectorMode:'live',catalogAge:'recent',uid:'SECRET_PROFILE',syncLast:'SECRET_PROFILE'});
 assert.match(rows['Smart Collector Precision'],/precisión sin verificar/);
 assert.match(rows['Fecha de revisión del catálogo'],/vigencia sin verificar/);
 assert.doesNotMatch(JSON.stringify(rows),/SECRET_PROFILE/);
});
test('temporary storage check preserves existing keys and cleans up',()=>{
 const map=new Map([['favorites','private'],['salego-health-probe-collision','keep']]);
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 assert.equal(probeStorage(storage,'salego-health-probe-new'),'ok');
 assert.equal(probeStorage(storage,'salego-health-probe-collision'),'degraded');
 assert.equal(probeStorage(storage,'favorites'),'degraded');
 assert.deepEqual([...map],[['favorites','private'],['salego-health-probe-collision','keep']]);
 assert.equal(probeStorage({...storage,setItem(){throw Error('quota')}},'salego-health-probe-new'),'degraded');
 assert.match(get({local:'ok',localWrite:'ok'})['Almacenamiento local'],/ensayo comprobadas/);
 assert.match(get({local:'ok',localWrite:'degraded'})['Almacenamiento local'],/fallida/);
 assert.match(get({local:'ok'})['Almacenamiento local'],/sin comprobar/);
});
test('production diagnostics keep original behavior',()=>{
 assert.equal(Object.fromEntries(snapshot({signed:false}))['Smart Push'],'No aplica');
});
test('mobile active button has explicit theme-specific contrast and account navigation is named',()=>{
 const css=read('site/brand/visual-refresh.css'),html=read('site/index.html');
 assert.match(css,/body\.dark nav\.mobilebar#navMobile \.navbtn\[aria-current="page"\]\{background:#463823;color:#E9BD70\}/);
 assert.match(html,/\['account','Mi cuenta','user60'\]/);
 assert.match(html,/primary=\['home','cards','favorites','savings','account'\]/);
 assert.match(html,/panel\.outerHTML=healthPanel68\(true,betaSession\)/);
});
test('build identifiers agree',()=>{
 const v=JSON.parse(read('site/version.json')).build;
 assert.ok(read('site/index.html').includes("currentBuild='"+v+"'"));
 assert.ok(read('site/sw.js').includes("CACHE='radar-v"+v+"'"));
});
