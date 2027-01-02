const {test}=require('node:test');
const assert=require('node:assert/strict');
const r=require('../src/salego/remote-core');
const legal=require('../src/salego/legal-core');
const {createSession}=require('../src/salego/auth-session-core');
const {createAuth}=require('../src/salego/auth-core');
const today='2026-12-26';
const draft={id:'d-1',title:'Almuerzo',offer:'20% de descuento',terms:'Tope $5.000',start:'2026-12-01',end:'2027-01-31',status:'draft'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
test('MX-32 solo convierte porcentajes exactos',()=>{
 for(const [v,n] of [['20%',20],['20 % dcto',20],['100% OFF',100],[' 5% de descuento ',5],['Hasta 30%',0],['2x1',0],['0%',0],['101%',0],['20% o 30%',0],['20% en la segunda unidad',0],[null,0]])assert.equal(r.percent(v),n,String(v));
});
test('MX-32 arma el envío o explica qué falta',()=>{
 assert.deepEqual(r.payload(draft,'Ñuñoa',today).body,{action:'submit',draft:'d-1',discount:20,terms:'Almuerzo\nTope $5.000',place:'Ñuñoa',starts:'2026-12-01',ends:'2027-01-31'});
 assert.match(r.payload({...draft,offer:'3x2'},'Ñuñoa',today).error,/porcentaje/);
 assert.match(r.payload({...draft,terms:'x'.repeat(600)},'Ñuñoa',today).error,/609 de 600/);
 assert.match(r.payload(draft,'',today).error,/comuna/);
 assert.match(r.payload({...draft,end:'2026-12-25'},'Ñuñoa',today).error,/fechas/);
});
test('MX-32 el listado público descarta datos inválidos, repetidos, futuros y vencidos',()=>{
 const base={id:'a',merchant:'Café',discount:20,place:'Ñuñoa',terms:'Almuerzo\nTope',starts:'2026-12-01',ends:'2027-01-01'};
 const list=r.cleanFeed({promotions:[base,base,{...base,id:'b',discount:120},{...base,id:'c',ends:'2026-12-25'},{...base,id:'d',starts:'2026-12-27'},{...base,id:'e',merchant:''},null]},today);
 assert.deepEqual(list,[{id:'a',discount:20,place:'Ñuñoa',title:'Almuerzo',terms:'Tope',start:'2026-12-01',end:'2027-01-01',merchant:'Café'}]);
 assert.deepEqual(r.cleanFeed('x',today),[]);
});
test('MX-32 distingue servidor sin la función, caída, rechazo y sesión',async()=>{
 const make=fetcher=>r.createRemote({fetcher,token:async()=>'t'});
 const code=async(res,write)=>{const c=make(typeof res==='function'?res:async()=>res);return (write?c.submit({}):c.state()).then(()=>'OK',e=>e.code)};
 assert.equal(await code(new Response('Sin acceso.',{status:401})),'UNAVAILABLE');
 assert.equal(await code(new Response('<html>',{status:502}),true),'UNCONFIRMED');
 assert.equal(await code(async()=>{throw Error()}),'OFFLINE');
 assert.equal(await code(async()=>{throw Error()},true),'UNCONFIRMED');
 assert.equal(await code(json({error:'x'},401)),'SESSION');
 await assert.rejects(make(async()=>json({error:'Sin cupos'},409)).submit({}),/Sin cupos/);
 let seen;await make(async(url,init)=>{seen=[url,init];return json({promotions:[]})}).feed(today);
 assert.equal(seen[0],r.ORIGIN+'/mobile/v1/promotions');assert.equal(seen[1].headers.Authorization,undefined);
});
test('MX-32 al eliminar la cuenta borra antes los datos de empresa y se detiene si no lo confirma',async()=>{
 const key='AIza'+'a'.repeat(35);
 const auth=run=>{const calls=[];return {calls,client:createAuth({enabled:'true',key,beforeDelete:async t=>{calls.push('erase:'+t);await run()},fetcher:async url=>{
  const path=url.split('/v1/')[1].split('?')[0];calls.push(path);
  return json(path==='projects'?{projectId:'salego-beta'}:{idToken:'tok',localId:'u1'})}})}};
 const ok=auth(async()=>{});await ok.client.deleteAccount('u1','a@b.cl','password');
 assert.deepEqual(ok.calls,['projects','accounts:signInWithPassword','erase:tok','accounts:delete']);
 const bad=auth(async()=>{throw Error()});await assert.rejects(bad.client.deleteAccount('u1','a@b.cl','password'),{code:'REMOTE_DELETE'});
 assert.ok(!bad.calls.includes('accounts:delete'));
 await r.eraser(async()=>new Response('Método no permitido.',{status:405}))('t');
 await assert.rejects(r.eraser(async()=>new Response('',{status:503}))('t'),{code:'UNCONFIRMED'});
});
test('MX-32 el token del servidor queda en memoria, se renueva y termina al cerrar sesión',async()=>{
 let time=0,n=0;const written=[];
 const client={loginSession:async()=>({status:'verified',profile:{uid:'u',email:'a@b.cl',expiresAt:1},provider:'password',refreshToken:'r0'}),sessionToken:async()=>{n++;return {token:'t'+n,refreshToken:'r'+n,expiresAt:time+3600000}}};
 const storage={available:async()=>true,read:async()=>null,write:async(_,v)=>{written.push(v)},remove:async()=>{}};
 const s=createSession({client,storage,now:()=>time});
 await assert.rejects(s.token(),{code:'INVALID_REFRESH_TOKEN'});
 await s.login('a@b.cl','password',false,true);
 assert.equal(await s.token(),'t1');assert.equal(await s.token(),'t1');
 time=3500000;assert.equal(await s.token(),'t2');
 assert.ok(written.at(-1).includes('"r2"')&&!written.join().includes('"t'));
 await s.logout();await assert.rejects(s.token(),{code:'INVALID_REFRESH_TOKEN'});
});
test('MX-33 reportar es anónimo y registrar declara mayoría de edad y versión aceptada',async()=>{
 const sent=[];const c=r.createRemote({fetcher:async(url,init)=>{sent.push([url,init]);return json({ok:true})},token:async()=>'t'});
 await c.report('p1',r.REASONS[0].id);
 assert.equal(sent[0][0],r.ORIGIN+'/mobile/v1/promotions');assert.equal(sent[0][1].headers.Authorization,undefined);
 assert.deepEqual(JSON.parse(sent[0][1].body),{action:'report',id:'p1',reason:'Vigencia'});
 await c.register({name:'x'});assert.deepEqual(JSON.parse(sent[1][1].body),{action:'register',name:'x',adult:true,terms:legal.VERSION});
});
test('MX-33 los textos legales están completos y se declaran preliminares mientras falten datos',()=>{
 for(const id of ['privacy','terms','merchants']){const d=legal.DOCS[id];assert.ok(d.title&&d.sections.length>5);for(const [,...lines] of d.sections)assert.ok(lines.length&&lines.every(Boolean))}
 const text=JSON.stringify(legal.DOCS);
 assert.equal(legal.ready,!text.includes('[pendiente]'));
});
test('MX-35 códigos: formato, vencimiento y envío limpio',async()=>{
 assert.equal(r.prettyCode('A1B2C3D4E5'),'A1B2C 3D4E5');assert.equal(r.cleanCode(' a1b2c-3d4e5 '),'A1B2C3D4E5');
 assert.equal(r.timeLeft(600000),'10:00');assert.equal(r.timeLeft(61000),'1:01');assert.equal(r.timeLeft(-5),'0:00');
 assert.deepEqual(r.codeView({status:'active',code:'A1B2C3D4E5',expires:5},10),{status:'none'});
 assert.deepEqual(r.codeView({status:'active',code:'<b>',expires:50},10),{status:'none'});
 assert.deepEqual(r.codeView({status:'used',redeemed:1},10),{status:'used'});
 const sent=[];const c=r.createRemote({token:async()=>'t',fetcher:async(url,init)=>{sent.push([url,init]);return json({ok:true,discount:20,terms:'Almuerzo\nTope'})}});
 assert.deepEqual(await c.redeem('a1b2c 3d4e5'),{discount:20,title:'Almuerzo'});
 assert.equal(JSON.parse(sent[0][1].body).code,'A1B2C3D4E5');assert.equal(sent[0][1].headers.Authorization,'Bearer t');
});
test('MX-54 las ofertas 2x1 viajan con su tipo y nunca se muestran como 50%',()=>{
 const draft={id:'d-2',title:'Pizzas',offer:' 2 X 1 ',terms:'Pagas la de mayor precio',start:'2026-12-01',end:'2027-01-01'};
 const body=r.payload(draft,'Ñuñoa','2026-12-26').body;assert.equal(body.kind,'2x1');assert.equal(body.discount,50);
 assert.ok(!('kind' in r.payload({...draft,offer:'50%'},'Ñuñoa','2026-12-26').body));
 for(const offer of ['3x2','2x1 en pizzas','hasta 30%'])assert.ok(r.payload({...draft,offer},'Ñuñoa','2026-12-26').error);
 const base={id:'a',merchant:'Café',discount:50,place:'Ñuñoa',terms:'Pizzas\nTope',starts:'2026-12-01',ends:'2027-01-01'};
 const rows=r.cleanFeed({promotions:[{...base,kind:'2x1'},{...base,id:'b',kind:'<b>'}]},'2026-12-26');
 assert.deepEqual(rows.map(r.offerLabel),['2x1','50%']);
});
test('MX-55 la beta abierta no publica lo confirmado a mano ni oculta comercios en la privada',()=>{
 const {publishable}=require('../src/salego/renewal-core'),all={a:{level:'manual'},b:{level:'exact'}};
 assert.deepEqual(Object.keys(publishable(all,true)),['b']);assert.equal(publishable(all,false),all);
 const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'../src/salego');
 for(const f of fs.readdirSync(dir).filter(f=>/\.tsx?$/.test(f)))assert.ok(!/import \{[^}]*\bopen\b[^}]*\} from '\.\/build-mode'/.test(fs.readFileSync(path.join(dir,f),'utf8')),f);
});
