// One independent subscription per audience and signed beta profile.
export const tiers={
 personal:{audience:'person',title:'Personas Plus',amount:1990},
 business:{audience:'business',title:'Negocios Plus',amount:9990,limit:3},
 premium:{audience:'business',title:'Negocios Premium',amount:19990,limit:10}
};
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
const reply=(data,status=200)=>Response.json(data,{status});
const fail=(error,status=400)=>reply({error},status);
const sql=(db,q,...args)=>db.prepare(q).bind(...args);
const rows=async stmt=>(await stmt.all()).results;
const table=env=>env.testOnly===true?'test_subscriptions':'memberships';
const enabled=e=>!!(e.SALEGO_DB&&e.MP_ACCESS_TOKEN&&e.MP_SUBSCRIPTIONS==='enabled');
const idOK=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(id);
class PaymentError extends Error {}
async function mp(env,path,method='GET',body){
 const stage=path==='/users/me'?'VENDEDOR':path.startsWith('/authorized_payments/')?'FACTURAS':method==='POST'?'CREAR':method==='PUT'?'CANCELAR':'CONTRATO';
 try{
 const res=await fetch('https://api.mercadopago.com'+path,{
  method,redirect:'manual',headers:{Authorization:'Bearer '+env.MP_ACCESS_TOKEN,'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(9000)
 });
 if(!res.ok)throw new PaymentError(stage+'-'+res.status);
 const data=await res.json();
 if(!data||typeof data!=='object'||Array.isArray(data))throw new PaymentError(stage+'-FORMATO');
 return data;
 }catch(e){
  if(e instanceof PaymentError)throw e;
  throw new PaymentError(stage+(e instanceof SyntaxError?'-FORMATO':'-RED'));
 }
}
function checkout(value,provider){
 const base='https://www.mercadopago.cl/subscriptions/checkout';
 if(provider&&idOK(provider)&&(value==null||value===''))value=base+'?preapproval_id='+provider;
 if(typeof value!=='string'||!URL.canParse(value))throw new PaymentError('ENLACE-FORMATO');
 const url=new URL(value);
 if(url.origin!=='https://www.mercadopago.cl'||url.pathname!=='/subscriptions/checkout'||url.username||url.password)throw new PaymentError('ENLACE-ORIGEN');
 if(provider){
  const ids=url.searchParams.getAll('preapproval_id');
  if(ids.length!==1||ids[0]!==provider)throw new PaymentError('ENLACE-ID');
  return base+'?preapproval_id='+provider;
 }
 return url.href;
}
export function entitlement(invoices,sub){
 let until=0;
 for(const invoice of invoices){
  if(invoice.preapproval_id!==sub.provider||invoice.currency_id!=='CLP'||Number(invoice.transaction_amount)!==tiers[sub.plan].amount||
     invoice.status!=='processed'||invoice.payment?.status!=='approved'||!invoice.payment.id)continue;
  const due=new Date(invoice.debit_date);
  if(!Number.isFinite(+due)||+due>Date.now())continue;
  const d=due.getUTCDate();
  due.setUTCMonth(due.getUTCMonth()+1,1);
  const last=new Date(Date.UTC(due.getUTCFullYear(),due.getUTCMonth()+1,0)).getUTCDate();
  due.setUTCDate(Math.min(d,last));
  until=Math.max(until,+due);
 }
 return until;
}
function verify(r,sub){
 const a=r.auto_recurring;
 if(!idOK(r.id)||r.id!==sub.provider||r.external_reference!==sub.ref||
    a?.currency_id!=='CLP'||Number(a.transaction_amount)!==tiers[sub.plan].amount||
    a.frequency_type!=='months'||Number(a.frequency)!==1)throw new PaymentError('CONTRATO-DATOS');
}
async function refresh(env,sub,cancel=false){
 const path='/preapproval/'+sub.provider;
 let info=await mp(env,path);
 verify(info,sub);
 if(env.testOnly&&info.status==='pending'&&!cancel){
  // A pending contract has no confirmed entitlement. Do not depend on invoice search to resume.
  const saved=await sql(env.SALEGO_DB,`UPDATE test_subscriptions SET checked=? WHERE ref=? AND provider=? AND state='pending'`,
    Date.now(),sub.ref,sub.provider).run();
  if(!saved.meta.changes)throw new PaymentError('CONTRATO-CAMBIO');
  return info;
 }
 if(cancel&&info.status!=='cancelled'){
  info=await mp(env,path,'PUT',{status:'cancelled'});
  if(info.status!=='cancelled'||info.id!==sub.provider)throw Error('cancel');
 }
 const payments=await mp(env,'/authorized_payments/search?preapproval_id='+sub.provider+(env.testOnly?'':'&limit=100'));
 if(!Array.isArray(payments.results))throw new PaymentError('FACTURAS-FORMATO');
 const until=entitlement(payments.results,sub);
 if(env.testOnly){
  if(!['authorized','cancelled','paused'].includes(info.status))throw new PaymentError('CONTRATO-ESTADO');
  const saved=await sql(env.SALEGO_DB,`UPDATE test_subscriptions SET state=?,until_ms=?,checked=?
    WHERE ref=? AND provider=? AND checked=? AND (state!='cancelled' OR ?='cancelled')`,
    info.status,until,Math.max(Date.now(),sub.checked+1),sub.ref,sub.provider,sub.checked,info.status).run();
  if(!saved.meta.changes)throw new PaymentError('CONTRATO-CAMBIO');
  return info;
 }
 await sql(env.SALEGO_DB,`UPDATE ${table(env)} SET state=?,until_ms=?,checked=? WHERE ref=? AND (state<>? OR ?=?)`,
  info.status,until,Date.now(),sub.ref,'cancelled',info.status,'cancelled').run();
 return info;
}
export async function reconcile(env){
 if(!enabled(env))return;
 const list=await rows(sql(env.SALEGO_DB,"SELECT * FROM memberships WHERE provider IS NOT NULL AND (state!='cancelled' OR until_ms>?) ORDER BY checked LIMIT 15",Date.now()));
 for(const sub of list){
  try{await refresh(env,sub)}catch{await sql(env.SALEGO_DB,'UPDATE memberships SET checked=? WHERE ref=?',Date.now(),sub.ref).run()}
 }
}
async function subscribe(env,owner,b){
 if(!enabled(env))return fail('Los cobros aún no están habilitados.',503);
 if(typeof b.plan!=='string'||!Object.hasOwn(tiers,b.plan)||b.accept!==true||typeof b.email!=='string'||b.email.length>254||!/^\S+@\S+\.\S+$/.test(b.email))return fail('Revisa el correo y la autorización.');
 const plan=tiers[b.plan],ref=crypto.randomUUID(),db=env.SALEGO_DB;
 if(b.amount!==plan.amount)return fail('Vuelve a consultar el precio.');
 const claim=await sql(db,`INSERT INTO ${table(env)}(owner,audience,plan,ref,state) VALUES(?,?,?,?,'creating')
 ON CONFLICT(owner,audience) DO UPDATE SET plan=excluded.plan,ref=excluded.ref,provider=NULL,state='creating',until_ms=0,checked=0
 WHERE ${table(env)}.state='cancelled' AND ${table(env)}.until_ms<=?`,owner,plan.audience,b.plan,ref,Date.now()).run();
 if(!claim.meta.changes)return fail('Ya existe una suscripción o una solicitud en curso. Consulta su estado.',409);
 // Never repeat an uncertain POST. The unique reference allows manual reconciliation.
 const result=await mp(env,'/preapproval','POST',{
  reason:'SaleGo · '+plan.title,external_reference:ref,payer_email:b.email,
  auto_recurring:{frequency:1,frequency_type:'months',currency_id:'CLP',transaction_amount:plan.amount},
  back_url:env.testOnly?env.BETA_ORIGIN+'/admin?prueba=retorno':env.BETA_ORIGIN+'/?membership=return&tier='+b.plan,status:'pending'
 });
 if(!idOK(result.id)||result.external_reference!==ref)throw Error('reference');
 await sql(db,`UPDATE ${table(env)} SET provider=?,state=? WHERE ref=?`,result.id,result.status,ref).run();
 return reply({url:checkout(result.init_point)});
}
const dateOK=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v);
export function validPromo(b){
 return ['merchant','terms','place'].every(k=>typeof b[k]==='string'&&b[k].trim().length>=2&&b[k].length<={merchant:70,place:150,terms:600}[k])&&
 Number.isInteger(b.discount)&&b.discount>=1&&b.discount<=100&&dateOK(b.starts)&&dateOK(b.ends)&&b.starts<=b.ends&&b.ends>=day();
}
const fields='p.id,p.merchant,p.discount,p.place,p.terms,p.starts,p.ends,p.state';
const baseJoin=" FROM promotions p JOIN memberships m ON p.owner=m.owner AND p.membership_ref=m.ref AND m.audience='business' ";
export async function members(req,env,owner,moderator,admin=false){
 const db=env.SALEGO_DB;
 const panel=env.PRIVATE_COMPANIES===true?env.companyPanel:null;
 const join=baseJoin+(panel?panel.active:'');
 const path=new URL(req.url).pathname;
 try{
  if(panel&&req.method==='GET'&&path==='/members/shops'){
   if(req.headers.get('x-salego-profile')!==owner)return fail('Recarga la sesión.',403);
   return await panel.shops(db,owner,new URL(req.url).searchParams.get('id'));
  }
  if(panel&&req.method==='GET'&&path==='/members/community'){
   if(req.headers.get('x-salego-profile')!==owner)return fail('La sesión cambió. Recarga la página.',403);
   return await panel.community(db,owner);
  }
  if(panel&&req.method==='GET'&&path==='/members/logo'){
   if(!admin)return fail('Sin acceso.',403);
   const item=await sql(db,'SELECT logo FROM business_profiles WHERE id=?',new URL(req.url).searchParams.get('id')||'').first();
   if(!item?.logo)return fail('Sin logo.',404);
   return new Response(Uint8Array.from(atob(item.logo.split(',')[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg'}});
  }
  if(panel&&req.method==='GET'&&path==='/members/profile')return reply(await sql(db,'SELECT name,rut,address,contact,email,phone,logo,updated FROM business_profiles WHERE owner=?',owner).first()||{});
  if(panel&&req.method==='GET'&&path==='/members/admin'){
   if(!admin)return fail('Sin acceso.',403);
   return await panel.dashboard(db,owner,day(),!!(env.MP_TEST_SELLER_TOKEN&&env.MP_TEST_BUYER_EMAIL));
  }
  if(req.method==='GET'&&path==='/members/feed'){
   if(!db)return reply([]);
   return reply(await rows(sql(db,`SELECT ${fields},a.saved,a.redeemed
    ${panel?`,(SELECT bp.id FROM business_profiles bp JOIN company_records s ON s.target=bp.owner AND s.kind='shop' AND s.value='visible'
     JOIN company_records i ON i.target=bp.owner AND i.kind='identity' AND i.value='verify' WHERE bp.owner=p.owner AND bp.name=p.merchant) shopId,
     EXISTS(SELECT 1 FROM business_profiles bp JOIN company_records i ON i.kind='identity' AND i.target=bp.owner
     WHERE bp.owner=p.owner AND bp.name=p.merchant AND i.value='verify') verified`:''} ${join}
    LEFT JOIN promo_activity a ON a.promo=p.id AND a.viewer=? WHERE p.state='published' AND p.starts<=? AND p.ends>=? AND m.until_ms>? ORDER BY p.created DESC`,owner,day(),day(),Date.now())));
  }
  if(path!=='/members/account')return fail('Ruta no disponible.',404);
  if(req.method==='GET'){
   if(!db)return reply({enabled:false,subs:[],mine:[],queue:[]});
   const subs=await rows(sql(db,`SELECT plan,state,until_ms,
    (SELECT COUNT(*) FROM promotions p WHERE p.owner=m.owner AND p.membership_ref=m.ref
     AND p.state IN ('pending','published') AND p.ends>=?) AS used
    FROM memberships m WHERE owner=?`,day(),owner));
   const mine=await rows(sql(db,'SELECT '+fields+`,
    (SELECT count(*) FROM promo_activity a WHERE a.promo=p.id) AS views,
    (SELECT count(*) FROM promo_activity a WHERE a.promo=p.id AND saved=1) AS saves,
    (SELECT count(*) FROM promo_activity a WHERE a.promo=p.id AND redeemed IS NOT NULL) AS redemptions
    FROM promotions p WHERE owner=? AND membership_ref IN (SELECT ref FROM memberships) ORDER BY CASE WHEN state IN ('pending','published') AND ends>=? THEN 0 ELSE 1 END,created DESC LIMIT 50`,owner,day()));
   const queue=moderator?await rows(sql(db,`SELECT ${fields} ${join} WHERE p.state='pending' AND p.owner<>? AND p.ends>=? AND m.until_ms>? ORDER BY p.created LIMIT 50`,owner,day(),Date.now())):[];
   const extra=panel?await panel.feedback(db,owner):{};
   if(panel&&admin){
    extra.tests=await rows(sql(db,'SELECT plan,state,until_ms,checked FROM test_subscriptions WHERE owner=?',owner));
    for(const t of extra.tests){
     t.active=['authorized','cancelled','paused'].includes(t.state)&&t.until_ms>Date.now()&&(t.plan==='personal'||!extra.suspended);
     if(t.active&&tiers[t.plan]?.limit){
      t.limit=tiers[t.plan].limit;
      t.drafts=await rows(sql(db,`SELECT ${fields} FROM promotions p JOIN test_subscriptions t ON p.membership_ref=t.ref AND p.owner=t.owner
       WHERE t.owner=? AND t.plan=? AND p.state='sandbox' AND p.ends>=? ORDER BY p.created DESC`,owner,t.plan,day()));
     }
    }
   }
   return reply({...extra,trial:env.PRIVATE_COMPANIES===true,enabled:enabled(env),subs:subs.map(s=>({...s,active:s.until_ms>Date.now()&&!(extra.suspended&&s.plan!=='personal')})),mine,queue});
  }
  if(req.method!=='POST'||req.headers.get('origin')!==env.BETA_ORIGIN||req.headers.get('content-type')!=='application/json')return fail('Solicitud inválida.',403);
  if(!db)return fail('Servicio no configurado.',503);
  const raw=await req.text();
  if(raw.length>(panel?80000:4000))return fail('Formulario demasiado extenso.');
  const b=JSON.parse(raw);
  if(panel&&['profile','support','visit','shop','pilot','follow','plans'].includes(b.action)){
   if(req.headers.get('x-salego-profile')!==owner)return fail('La sesión cambió. Recarga la página.',403);
   return await panel.participate(db,owner,b);
  }
  if(panel&&admin&&b.action==='test-draft'){
   if(b.remove){
    const r=await sql(db,"DELETE FROM promotions WHERE owner=? AND state='sandbox' AND id=?",owner,b.remove).run();
    return r.meta.changes?reply({ok:true}):fail('Borrador no disponible.',404);
   }
   if(!validPromo(b))return fail('Revisa el descuento y sus fechas.');
   const r=await sql(db,`INSERT INTO promotions SELECT ?,?,m.ref,?,?,?,?,?,?,'sandbox',?
    FROM test_subscriptions m WHERE m.owner=? AND m.audience='business' ${panel.active}
    AND m.state IN ('authorized','paused','cancelled') AND m.until_ms>?
    AND (SELECT count(*) FROM promotions WHERE membership_ref=m.ref AND state='sandbox' AND ends>=?) <
    CASE m.plan WHEN 'premium' THEN 10 WHEN 'business' THEN 3 ELSE 0 END`,
    crypto.randomUUID(),owner,b.merchant.trim(),b.discount,b.terms.trim(),b.place.trim(),b.starts,b.ends,Date.now(),owner,Date.now(),day()).run();
   return r.meta.changes?reply({ok:true}):fail('Revisa la vigencia y los cupos de prueba.',409);
  }
  if(panel&&b.action==='register')return await panel.register(db,b,owner);
  if(panel&&b.action==='test-payment'){
   if(!admin)return fail('Sin acceso.',403);
   try{return await paymentTest(env,owner,b)}catch(e){
    const code=e instanceof PaymentError?e.message:'LOCAL';
    return fail('No se confirmó la operación de prueba ('+code+'). Actualiza el panel antes de repetir. No crees otra suscripción.',502);
   }
  }
  if(panel&&b.action==='report')return await panel.report(db,b,owner,day());
  if(panel&&b.action==='manage')return admin?await panel.manage(db,b,owner,day()):fail('Sin acceso.',403);
  if(panel&&['approve','reject'].includes(b.action)){
   return moderator||admin?await panel.manage(db,{op:b.action,id:b.id},owner,day()):fail('Sin acceso.',403);
  }
  if(b.action==='redeem'){
   const code=String(b.code||'').trim().toUpperCase();
   if(!/^[A-F0-9]{10}$/.test(code))return fail('Revisa los 10 caracteres del código.');
   const now=Date.now();
   const result=await sql(db,`UPDATE promo_activity SET redeemed=?,code=NULL,expires=NULL
    WHERE code=? AND expires>? AND redeemed IS NULL AND promo IN
    (SELECT p.id ${join} WHERE p.owner=? AND p.state='published' AND p.starts<=? AND p.ends>=? AND m.until_ms>?)`,
    now,code,now,owner,day(),day(),now).run();
   return result.meta.changes?reply({ok:true}):fail('Código inválido, vencido o ya utilizado.',409);
  }
  if(['view','save','unsave','issue'].includes(b.action)&&typeof b.id==='string'){
   const code=crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase();
   const expires=Date.now()+600000;
   const issue=b.action==='issue';
   const update=issue?'code=excluded.code,expires=excluded.expires WHERE redeemed IS NULL':
    b.action==='view'?'saved=promo_activity.saved':'saved=excluded.saved';
   const result=await sql(db,`INSERT INTO promo_activity(promo,viewer,saved,code,expires)
    SELECT p.id,?,?,?,? ${join} WHERE p.id=? AND p.owner<>? AND p.state='published'
    AND p.starts<=? AND p.ends>=? AND m.until_ms>?
    ON CONFLICT(promo,viewer) DO UPDATE SET ${update}`,
    owner,Number(b.action==='save'),issue?code:null,issue?expires:null,b.id,owner,day(),day(),Date.now()).run();
   if(!result.meta.changes)return fail('Este beneficio ya se usó o no está disponible.',409);
   return reply(issue?{code,expires}:{ok:true});
  }
  if(b.action==='trial'&&env.PRIVATE_COMPANIES===true&&!enabled(env)){
   const expires=Date.now()+30*86400000;
   const result=await sql(db,`INSERT INTO memberships(owner,audience,plan,ref,state,until_ms)
    VALUES(?,'business','premium',?,'trial',?) ON CONFLICT(owner,audience) DO NOTHING`,
    owner,crypto.randomUUID(),expires).run();
   return result.meta.changes?reply({ok:true}):fail('Este perfil ya tiene una membresía de prueba o un contrato.',409);
  }
  if(b.action==='subscribe')return await subscribe(env,owner,b);
  if(['sync','cancel','resume'].includes(b.action)&&Object.hasOwn(tiers,b.plan)&&enabled(env)){
   const sub=await sql(db,'SELECT * FROM memberships WHERE owner=? AND plan=?',owner,b.plan).first();
   if(!idOK(sub?.provider))return fail('Solicitud en revisión. No repitas el pago.',409);
   const info=await refresh(env,sub,b.action==='cancel');
   return reply(b.action==='resume'&&info.status==='pending'?{url:checkout(info.init_point)}:{ok:true});
  }
  if(b.action==='submit'&&validPromo(b)){
   const res=await sql(db,`INSERT INTO promotions SELECT ?,?,m.ref,?,?,?,?,?,?,'pending',?
    FROM memberships m WHERE m.owner=? AND m.audience='business' ${panel?panel.active:''} AND m.until_ms>?
    AND (SELECT count(*) FROM promotions WHERE owner=m.owner AND membership_ref=m.ref AND state IN ('pending','published') AND ends>=?) <
    CASE m.plan WHEN 'premium' THEN 10 WHEN 'business' THEN 3 ELSE 0 END`,
    crypto.randomUUID(),owner,b.merchant.trim(),b.discount,b.terms.trim(),b.place.trim(),b.starts,b.ends,Date.now(),owner,Date.now(),day()).run();
   return res.meta.changes?reply({ok:true}):fail('Revisa tu plan de negocio y los cupos disponibles.',403);
  }
  if(b.action==='withdraw'||(moderator&&['approve','reject'].includes(b.action))){
   const target={withdraw:'withdrawn',approve:'published',reject:'rejected'}[b.action];
   const rule=b.action==='withdraw'?"owner=? AND state IN ('pending','published')":"owner<>? AND state='pending'";
   const res=await sql(db,'UPDATE promotions SET state=? WHERE id=? AND '+rule,target,b.id,owner).run();
   return res.meta.changes?reply({ok:true}):fail('Operación no disponible.',403);
  }
  return fail('Revisa los datos o permisos.');
 }catch{return fail('No pudimos confirmar la operación. Consulta el estado antes de volver a intentarlo.',503)}
}

// Only the authenticated administrator can initiate tests. Only private previews use these records.
async function sandbox(env){
 const email=env.MP_TEST_BUYER_EMAIL;
 if(!env.MP_TEST_SELLER_TOKEN||!/^test_user_[a-z0-9_]+@testuser\.com$/i.test(email||''))return fail('Configura el comprador y vendedor de prueba.',503);

 const test={SALEGO_DB:env.SALEGO_DB,BETA_ORIGIN:env.BETA_ORIGIN,testOnly:true,MP_ACCESS_TOKEN:env.MP_TEST_SELLER_TOKEN,MP_SUBSCRIPTIONS:'enabled'};
 const seller=await mp(test,'/users/me');
 if(seller.site_id!=='MLC'||!Array.isArray(seller.tags)||!seller.tags.includes('test_user')||
    !/^test_user_[a-z0-9_]+@testuser\.com$/i.test(seller.email||'')||seller.email.toLowerCase()===email.toLowerCase())
  return fail('Se requiere una cuenta vendedora de prueba de Chile distinta al comprador.',403);
 return test;
}
async function paymentTest(env,owner,b){
 if(!Object.hasOwn(tiers,b.plan)||!['start','sync','cancel','resume'].includes(b.op))return fail('Prueba inválida.');
 const test=await sandbox(env);
 if(test instanceof Response)return test;
 if(b.op==='start')return subscribe(test,owner,{...b,email:env.MP_TEST_BUYER_EMAIL});
 const sub=await sql(env.SALEGO_DB,'SELECT * FROM test_subscriptions WHERE owner=? AND plan=?',owner,b.plan).first();
 if(!idOK(sub?.provider))return fail('Revisa el estado antes de repetir.',409);
 const info=await refresh(test,sub,b.op==='cancel');
 if(info.status==='pending'){
  if(b.op==='resume')return reply({url:checkout(info.init_point,sub.provider)});
  return reply({ok:true,message:'Pendiente de autorización. Pulsa Continuar para recuperar el enlace de prueba.'});
 }
 return reply({ok:true});
}

// Notifications are hints only. Re-read the test seller's contract and payments.
export async function testNotification(req,env){
 const done=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
 if(req.method!=='POST'||!env.MP_TEST_WEBHOOK_SECRET)return done(404);
 const q=new URL(req.url).searchParams,id=q.get('data.id'),type=q.get('type');
 const rid=req.headers.get('x-request-id')||'';
 const fields=(req.headers.get('x-signature')||'').split(',').map(s=>s.trim().split('='));
 const {ts,v1}=Object.fromEntries(fields);
 if(q.getAll('data.id').length!==1||!id||!/^[a-z0-9_-]{1,100}$/i.test(id)||!/^[a-z0-9_-]{1,128}$/i.test(rid)||
   !/^(?:\d{10}|\d{13})$/.test(ts)||Math.abs(Date.now()-Number(ts)*(ts.length===10?1000:1))>300000||
   !/^[a-f0-9]{64}$/i.test(v1||''))return done(401);
 try{
  const bytes=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',bytes.encode(env.MP_TEST_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const mac=Uint8Array.from(v1.match(/../g),v=>parseInt(v,16));
  if(!await crypto.subtle.verify('HMAC',key,mac,bytes.encode(`id:${id.toLowerCase()};request-id:${rid};ts:${ts};`)))return done(401);
  if(!['subscription_preapproval','subscription_authorized_payment'].includes(type))return done(204);
  const test=await sandbox(env);
  if(test instanceof Response)return done(503);
  let provider=id;
  if(type==='subscription_authorized_payment'){
   const invoice=await mp(test,'/authorized_payments/'+id);
   if(String(invoice.id)!==id||!idOK(invoice.preapproval_id))return done(503);
   provider=invoice.preapproval_id;
  }
  const sub=await sql(env.SALEGO_DB,'SELECT * FROM test_subscriptions WHERE provider=?',provider).first();
  if(sub)await refresh(test,sub);
  return done(200);
 }catch{return done(503)}
}
