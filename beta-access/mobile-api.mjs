// Mobile entry for merchants. Identity: Firebase ID token of the isolated beta project.
// Never accepts web cookies, never charges and never publishes without a separate reviewer.
import {validPromo} from './memberships.mjs';
import {register} from './business.mjs';
import {active,report} from './company-admin.mjs';
import {company as companyUsage,count,record} from './usage.mjs';

export const project='salego-beta';
export const keysUrl='https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
// The free public web lives on another origin. Only it may call from a browser; no cookies are used.
export const publicWeb='https://salego-beta.pages.dev';
export const founderSlots=10;
export const founderMs=90*86400000;
export const termsVersion='borrador-2';
const limits={business:3,premium:10};
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
const reply=(data,status=200,cache='private, no-store')=>Response.json(data,{status,headers:{'Cache-Control':cache,'X-Content-Type-Options':'nosniff'}});
const fail=(error,status=400)=>reply({error},status);
const sql=(db,q,...args)=>db.prepare(q).bind(...args);
const rows=async s=>(await s.all()).results;
const encoder=new TextEncoder();
const bytes=v=>Uint8Array.from(atob(v.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const base64url=v=>btoa(String.fromCharCode(...v)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');

let cached={until:0,keys:[]};
export function forgetKeys(){cached={until:0,keys:[]}}
async function publicKey(kid){
 if(cached.until<Date.now()){
  const res=await fetch(keysUrl,{redirect:'manual',signal:AbortSignal.timeout(6000)});
  if(!res.ok)throw Error('keys');
  const {keys}=await res.json();
  if(!Array.isArray(keys))throw Error('keys');
  const age=Number(/max-age=(\d+)/.exec(res.headers.get('cache-control')||'')?.[1]||0);
  cached={keys,until:Date.now()+Math.min(age,21600)*1000};
 }
 return cached.keys.find(k=>k.kid===kid&&k.kty==='RSA');
}
// Returns the verified uid, or '' for any token that is not a current, verified-email beta identity.
export async function identify(header){
 const token=/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(header||'')?.[1];
 if(!token||token.length>4096)return '';
 const [head,body,signature]=token.split('.');
 let h,c,mac;
 try{const text=new TextDecoder();h=JSON.parse(text.decode(bytes(head)));c=JSON.parse(text.decode(bytes(body)));mac=bytes(signature)}catch{return ''}
 const now=Math.floor(Date.now()/1000);
 if(h?.alg!=='RS256'||typeof h.kid!=='string'||c?.aud!==project||c.iss!=='https://securetoken.google.com/'+project||
  typeof c.sub!=='string'||!c.sub||c.sub.length>128||c.email_verified!==true||
  !(c.exp>now)||!(c.iat<=now+60)||!(c.auth_time<=now+60))return '';
 const jwk=await publicKey(h.kid);
 if(!jwk)return '';
 const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:jwk.n,e:jwk.e},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,mac,encoder.encode(head+'.'+body))?c.sub:'';
}
async function sign(env,value){
 const key=await crypto.subtle.importKey('raw',bytes(env.BETA_SESSION_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return base64url(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(value))));
}
// A 2x1 is stored as 50 plus a record of its kind, so the verified schema does not change.
const kindOf="(SELECT value FROM company_records WHERE kind='promo-kind' AND target=p.id) kind";
const plain=({kind,...v})=>kind?{...v,kind}:v;
const slots="(SELECT count(*) FROM memberships WHERE ref LIKE 'founder-%' AND checked>0)";

async function feed(db){
 const today=day();
 const found=await rows(sql(db,`SELECT p.id,p.merchant,p.discount,p.place,p.terms,p.starts,p.ends,${kindOf} FROM promotions p
  JOIN memberships m ON p.owner=m.owner AND p.membership_ref=m.ref AND m.audience='business' ${active}
  WHERE p.state='published' AND p.starts<=? AND p.ends>=? AND m.until_ms>? ORDER BY p.created DESC LIMIT 50`,today,today,Date.now()));
 return reply({today,promotions:found.map(plain)},200,'public, max-age=60');
}
// Reports need no account and store no reporter. One open report per promotion keeps abuse bounded.
async function flag(db,b){
 if(b.action!=='report'||typeof b.id!=='string'||b.id.length>100)return fail('Solicitud inválida.');
 const res=await report(db,{id:b.id,reason:b.reason},'anonymous',day());
 if(res.status!==409)return reply(await res.json(),res.status);
 const open=await sql(db,"SELECT 1 FROM company_records WHERE kind='report' AND target=? AND value='open'",b.id).first();
 return open?reply({ok:true}):fail('Esta promoción ya no está disponible.',409);
}
async function body(req){
 if(req.headers.get('content-type')!=='application/json')return null;
 const raw=await req.text();
 if(raw.length>6000)return null;
 try{const b=JSON.parse(raw);return b&&typeof b==='object'?b:null}catch{return null}
}
async function state(db,owner){
 const profile=await sql(db,'SELECT name,rut,address,contact,email,phone,updated FROM business_profiles WHERE owner=?',owner).first()||null;
 const plan=await sql(db,"SELECT plan,ref,state,until_ms,checked FROM memberships WHERE owner=? AND audience='business'",owner).first();
 const suspended=!!await sql(db,"SELECT 1 FROM company_records WHERE kind='access' AND target=? AND value='suspend'",owner).first();
 const used=await sql(db,"SELECT count(*) n FROM promotions WHERE owner=? AND state IN ('pending','published') AND ends>=?",owner,day()).first();
 const taken=await sql(db,'SELECT '+slots+' n').first();
 const promotions=await rows(sql(db,`SELECT p.id,p.discount,p.place,p.terms,p.starts,p.ends,p.state,${kindOf},
  CASE WHEN p.state='rejected' THEN r.note END note,
  (SELECT count(*) FROM promo_activity a WHERE a.promo=p.id AND a.redeemed IS NOT NULL) redeemed FROM promotions p
  LEFT JOIN company_records r ON r.kind='decision' AND r.target=p.id WHERE p.owner=? AND p.state<>'sandbox' ORDER BY p.created DESC LIMIT 30`,owner));
 const founder=!!plan?.ref.startsWith('founder-');
 return reply({profile,suspended,promotions:promotions.map(plain),used:used.n,limit:limits[plan?.plan]||limits.business,
  founderSlots:Math.max(0,founderSlots-taken.n),
  plan:plan?{founder,approved:!founder||plan.checked>0,active:plan.until_ms>Date.now(),until:plan.until_ms}:null});
}
// Redemption codes: ten characters, ten minutes, one use per person and promotion.
const codeMs=600000;
const livePromo=`FROM promotions p JOIN memberships m ON p.owner=m.owner AND p.membership_ref=m.ref AND m.audience='business' ${active}
 WHERE p.state='published' AND p.starts<=? AND p.ends>=? AND m.until_ms>?`;
async function codeState(db,viewer,id){
 const row=await sql(db,'SELECT code,expires,redeemed FROM promo_activity WHERE promo=? AND viewer=?',id,viewer).first();
 if(row?.redeemed)return {status:'used',redeemed:row.redeemed};
 return row?.code&&row.expires>Date.now()?{status:'active',code:row.code,expires:row.expires}:{status:'none'};
}
async function issue(db,viewer,b){
 if(typeof b.id!=='string'||b.id.length>100)return fail('Promoción inválida.');
 const before=await codeState(db,viewer,b.id);
 if(before.status!=='none')return reply(before);
 const now=Date.now(),today=day();
 const code=[...crypto.getRandomValues(new Uint8Array(5))].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
 const done=await sql(db,`INSERT INTO promo_activity(promo,viewer,saved,code,expires) SELECT p.id,?,0,?,? ${livePromo} AND p.id=? AND p.owner<>?
  ON CONFLICT(promo,viewer) DO UPDATE SET code=excluded.code,expires=excluded.expires WHERE redeemed IS NULL AND coalesce(promo_activity.expires,0)<=?`,
  viewer,code,now+codeMs,today,today,now,b.id,viewer,now).run();
 if(done.meta.changes)await count(db,'code',b.id);
 const after=await codeState(db,viewer,b.id);
 return done.meta.changes||after.status!=='none'?reply(after):fail('Esta promoción no está disponible para ti. No puedes canjear las de tu propia empresa.',409);
}
async function redeem(db,owner,b){
 const code=typeof b.code==='string'?b.code.replace(/[\s-]/g,'').toUpperCase():'';
 if(!/^[A-F0-9]{10}$/.test(code))return fail('Revisa los 10 caracteres del código.');
 const now=Date.now(),today=day();
 const promo=await sql(db,`SELECT p.id,p.discount,p.terms,${kindOf} ${livePromo} AND p.owner=? AND p.id=(SELECT promo FROM promo_activity WHERE code=?)`,today,today,now,owner,code).first();
 const done=promo?await sql(db,'UPDATE promo_activity SET redeemed=?,code=NULL,expires=NULL WHERE code=? AND promo=? AND expires>? AND redeemed IS NULL',now,code,promo.id,now).run():null;
 return done?.meta.changes?reply(plain({ok:true,discount:promo.discount,terms:promo.terms,kind:promo.kind})):fail('Código inválido, vencido, ya usado o de otro comercio.',409);
}
async function submit(env,db,owner,b){
 const profile=await sql(db,'SELECT name FROM business_profiles WHERE owner=?',owner).first();
 if(!profile)return fail('Completa los datos de tu empresa antes de enviar.',409);
 if(typeof b.draft!=='string'||!/^[a-z0-9-]{1,64}$/i.test(b.draft))return fail('Borrador inválido.');
 const promo={merchant:profile.name,discount:b.discount,terms:b.terms,place:b.place,starts:b.starts,ends:b.ends};
 const pair=b.kind==='2x1';
 if(!validPromo(promo)||(b.kind!==undefined&&!(pair&&b.discount===50)))return fail('Revisa el descuento, las condiciones y las fechas.');
 if(await sql(db,"SELECT 1 FROM company_records WHERE kind='access' AND target=? AND value='suspend'",owner).first())return fail('Tu empresa está suspendida. Contacta a SaleGo.',403);
 // The same draft with the same content always gets the same id, so a retry never duplicates it.
 const id='m-'+(await sign(env,JSON.stringify(['mobile-promo',owner,b.draft,b.discount,b.terms.trim(),b.place.trim(),b.starts,b.ends,...(pair?['2x1']:[])])));
 const before=await sql(db,'SELECT state FROM promotions WHERE id=? AND owner=?',id,owner).first();
 if(before)return ['pending','published'].includes(before.state)?reply({ok:true,id}):fail('Ya enviaste esta misma versión. Corrígela o duplícala antes de reenviar.',409);
 const now=Date.now(),today=day();
 const recent=await sql(db,'SELECT count(*) n FROM promotions WHERE owner=? AND created>?',owner,now-86400000).first();
 if(recent.n>=10)return fail('Alcanzaste el máximo de envíos por hoy. Intenta mañana.',429);
 // A founder place is only used on the first approval; the 90 days are counted from there.
 await sql(db,`INSERT INTO memberships(owner,audience,plan,ref,state,until_ms) SELECT ?,'business','business',?,'trial',?
  WHERE ${slots}<? ON CONFLICT(owner,audience) DO NOTHING`,owner,'founder-'+crypto.randomUUID(),now+founderMs,founderSlots).run();
 const plan=await sql(db,"SELECT until_ms FROM memberships WHERE owner=? AND audience='business'",owner).first();
 if(!plan)return fail('Los 10 cupos gratuitos ya fueron asignados. Los planes pagados aún no están disponibles.',409);
 if(plan.until_ms<=now)return fail('Tu período gratuito terminó. Los planes pagados aún no están disponibles.',403);
 const add=sql(db,`INSERT INTO promotions SELECT ?,?,m.ref,?,?,?,?,?,?,'pending',? FROM memberships m
  WHERE m.owner=? AND m.audience='business' ${active} AND m.until_ms>?
  AND (SELECT count(*) FROM promotions WHERE owner=m.owner AND state IN ('pending','published') AND ends>=?) <
  CASE m.plan WHEN 'premium' THEN 10 WHEN 'business' THEN 3 ELSE 0 END ON CONFLICT(id) DO NOTHING`,
  id,owner,promo.merchant.trim(),b.discount,b.terms.trim(),b.place.trim(),b.starts,b.ends,now,owner,now,today);
 const mark=sql(db,"INSERT INTO company_records SELECT 'promo-kind',id,owner,'2x1','',? FROM promotions WHERE id=? AND owner=? ON CONFLICT(kind,target) DO NOTHING",now,id,owner);
 const [done]=pair?await db.batch([add,mark]):[await add.run()];
 return done.meta.changes?reply({ok:true,id}):fail('Ya usaste todos tus cupos. Retira una promoción para enviar otra.',409);
}
async function withdraw(db,owner,b){
 if(typeof b.id!=='string')return fail('Promoción inválida.');
 const done=await sql(db,"UPDATE promotions SET state='withdrawn' WHERE id=? AND owner=? AND state IN ('pending','published')",b.id,owner).run();
 return done.meta.changes?reply({ok:true}):fail('La promoción ya no está activa.',409);
}
// Called before deleting the Firebase account. Removes every row tied to this profile,
// except a suspension mark, which holds no company data and stops a blocked merchant from returning.
async function erase(db,owner){
 await db.batch([
  sql(db,"DELETE FROM promo_activity WHERE viewer=? OR promo IN (SELECT id FROM promotions WHERE owner=?)",owner,owner),
  sql(db,"DELETE FROM company_records WHERE NOT(kind='access' AND value='suspend') AND (target=? OR actor=? OR target IN (SELECT id FROM promotions WHERE owner=?))",owner,owner,owner),
  sql(db,"DELETE FROM usage_daily WHERE kind IN ('promo','code') AND target IN (SELECT id FROM promotions WHERE owner=?)",owner),
  sql(db,'DELETE FROM promotions WHERE owner=?',owner),
  sql(db,"DELETE FROM memberships WHERE owner=? AND provider IS NULL",owner),
  sql(db,'DELETE FROM business_profiles WHERE owner=?',owner)
 ]);
 return reply({ok:true});
}
export async function mobile(req,env){
 const shared=req.headers.get('origin')===publicWeb;
 if(req.method==='OPTIONS')return new Response(null,{status:shared?204:403,headers:shared?{'Access-Control-Allow-Origin':publicWeb,'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Max-Age':'86400',Vary:'Origin'}:{'Cache-Control':'no-store'}});
 const res=await answer(req,env);
 if(shared)res.headers.set('Access-Control-Allow-Origin',publicWeb);
 res.headers.append('Vary','Origin');
 return res;
}
async function answer(req,env){
 const db=env.SALEGO_DB,path=new URL(req.url).pathname;
 try{
  if(path==='/mobile/v1/promotions'){
   if(req.method==='GET')return await feed(db);
   if(req.method!=='POST')return fail('Método no permitido.',405);
   const b=await body(req);
   return b?await flag(db,b):fail('Solicitud inválida.');
  }
  if(path==='/mobile/v1/usage'){
   if(req.method!=='POST')return fail('Método no permitido.',405);
   const b=await body(req);
   return b&&await record(db,b)?reply({ok:true}):fail('Solicitud inválida.');
  }
  if(!['/mobile/v1/business','/mobile/v1/codes','/mobile/v1/stats'].includes(path))return fail('Ruta no disponible.',404);
  if(!['GET','POST'].includes(req.method))return fail('Método no permitido.',405);
  const uid=await identify(req.headers.get('authorization'));
  if(!uid)return fail('Tu sesión ya no es válida. Vuelve a iniciar sesión.',401);
  const owner=await sign(env,'mobile-profile:'+project+'/'+uid);
  if(path==='/mobile/v1/stats')return req.method==='GET'?reply(await companyUsage(db,owner)):fail('Método no permitido.',405);
  const codes=path==='/mobile/v1/codes';
  if(req.method==='GET')return codes?reply(await codeState(db,owner,(new URL(req.url).searchParams.get('promo')||'').slice(0,100))):await state(db,owner);
  const b=await body(req);
  if(!b)return fail('Solicitud inválida.');
  if(codes)return b.action==='issue'?await issue(db,owner,b):b.action==='redeem'?await redeem(db,owner,b):fail('Operación no disponible.');
  if(b.action==='register'){
   if(b.adult!==true||b.terms!==termsVersion)return fail('Confirma que eres mayor de 18 años y acepta las condiciones vigentes. Si no aparecen, actualiza la app.');
   const res=await register(db,{...b,logo:''},owner);
   if(res.ok)await sql(db,`INSERT INTO company_records(kind,target,actor,value,note,stamp) VALUES('terms',?,?,?,'',?)
    ON CONFLICT(kind,target) DO UPDATE SET value=excluded.value,stamp=excluded.stamp WHERE company_records.value<>excluded.value`,owner,owner,termsVersion,Date.now()).run();
   return new Response(res.body,{status:res.status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}});
  }
  if(b.action==='submit')return await submit(env,db,owner,b);
  if(b.action==='withdraw')return await withdraw(db,owner,b);
  if(b.action==='erase')return await erase(db,owner);
  return fail('Operación no disponible.');
 }catch{return fail('No pudimos confirmar la operación. Revisa el estado antes de repetir.',503)}
}
