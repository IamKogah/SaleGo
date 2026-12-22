import {tiers} from './memberships.mjs';
export {registration,register} from './business.mjs';
export {page,enhance} from './company-ui.mjs';
const reply=data=>Response.json(data);
const error=(msg='La información cambió o la operación no está permitida.',status=409)=>Response.json({error:msg},{status});
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
const list=async(...args)=>(await stmt(...args).all()).results;
export const active=" AND NOT EXISTS(SELECT 1 FROM company_records s WHERE s.kind='access' AND s.target=m.owner AND s.value='suspend') ";
const business=" FROM promotions p JOIN memberships m ON p.owner=m.owner AND p.membership_ref=m.ref AND m.audience='business' ";
const live=business+" WHERE p.state='published' AND p.starts<=? AND p.ends>=? AND m.until_ms>? "+active;

export async function feedback(db,owner){
 const notes=await list(db,`SELECT p.id,p.merchant,r.note FROM company_records r JOIN promotions p ON p.id=r.target
  WHERE p.owner=? AND p.state='rejected' AND r.kind='decision' AND r.value='correct' ORDER BY r.stamp DESC LIMIT 20`,owner);
 const suspended=!!await stmt(db,"SELECT 1 FROM company_records WHERE kind='access' AND target=? AND value='suspend'",owner).first();
 const profile=await stmt(db,'SELECT id,name,updated FROM business_profiles WHERE owner=?',owner).first();
 const verified=!!profile&&!suspended&&!!await stmt(db,"SELECT 1 FROM company_records WHERE kind='identity' AND value='verify' AND target=?",owner).first();
 const shop=await stmt(db,"SELECT note FROM company_records WHERE kind='shop' AND target=?",owner).first();
 const fans=await stmt(db,"SELECT count(*) n FROM company_records WHERE kind='follow' AND value=?",profile?.id||'').first();
 return {notes,suspended,profile,verified,shop:shop?JSON.parse(shop.note):null,followers:fans.n};
}
// Read older closed tickets even when the original category was not retained.
const ticketFields=`CASE WHEN value LIKE 'closed%' THEN 'closed' ELSE value END status,
 CASE WHEN value='closed' THEN NULL WHEN value LIKE 'closed:%' THEN substr(value,8) ELSE value END category`;
export async function dashboard(db,owner,today,configured=false){
 const now=Date.now();
 const metrics=await stmt(db,`SELECT
  (SELECT count(*) FROM (SELECT owner FROM memberships UNION SELECT viewer FROM promo_activity UNION SELECT actor FROM company_records UNION SELECT owner FROM business_profiles)) profiles,
  (SELECT count(*) FROM (SELECT owner FROM memberships WHERE audience='business' UNION SELECT owner FROM business_profiles)) companies,
  (SELECT count(*) FROM memberships m WHERE audience='business' AND state='trial' AND until_ms>? ${active}) trials,
  (SELECT count(*) FROM memberships WHERE provider IS NOT NULL AND until_ms>?) paid,
  (SELECT count(*) ${live}) live`,now,now,today,today,now).first();
 const companies=await list(db,`SELECT coalesce(m.ref,b.id) id,m.plan,m.state,m.until_ms,x.owner=? mine,CASE WHEN length(b.logo)>0 THEN b.id END logoId,b.rut,b.address,b.contact,b.email,b.phone,b.updated,
  coalesce(b.name,(SELECT merchant FROM promotions WHERE state<>'sandbox' AND owner=x.owner ORDER BY created DESC LIMIT 1)) merchant,
  (SELECT value FROM company_records WHERE kind='access' AND target=x.owner) access,
  (SELECT value FROM company_records WHERE kind='identity' AND target=x.owner) verified
  FROM (SELECT owner FROM memberships WHERE audience='business' UNION SELECT owner FROM business_profiles) x
  LEFT JOIN memberships m ON m.owner=x.owner AND m.audience='business'
  LEFT JOIN business_profiles b ON b.owner=x.owner ORDER BY m.until_ms DESC`,owner);
 const offers=await list(db,`SELECT p.id,p.merchant,p.place,p.terms,p.starts,p.ends,p.state,p.discount,m.ref company,
  p.owner=? mine,m.until_ms>? covered ${business} ORDER BY p.created DESC`,owner,now);
 const reports=await list(db,`SELECT target id,note,stamp,value FROM company_records WHERE kind='report' ORDER BY stamp DESC`);
 const tests=await list(db,'SELECT plan,state,until_ms,checked FROM test_subscriptions WHERE owner=?',owner);
 // Current coverage at list price, independent of revenue and free trials.
 const covered=tests.filter(t=>Object.hasOwn(tiers,t.plan)&&['authorized','paused','cancelled'].includes(t.state)&&t.until_ms>now);
 metrics.testCount=covered.length;
 metrics.testValue=covered.reduce((sum,t)=>sum+tiers[t.plan].amount,0);
 const activity=await list(db,"SELECT created FROM promotions WHERE state!='sandbox' AND created>=?",now-31*86400000);
 const users=await stmt(db,`SELECT count(*) total,
  count(CASE WHEN p.value='business' THEN 1 END) businesses,
  count(CASE WHEN v.stamp>=? THEN 1 END) active,
  count(CASE WHEN p.stamp>=? THEN 1 END) recent,
  count(CASE WHEN p.stamp>=? AND p.stamp<? THEN 1 END) previous
  FROM company_records p LEFT JOIN company_records v ON v.kind='visit' AND v.target=p.target WHERE p.kind='profile'`,
  now-7*86400000,now-7*86400000,now-14*86400000,now-7*86400000).first();
 const tickets=await list(db,`SELECT target id,${ticketFields},note,stamp FROM company_records WHERE kind='help' ORDER BY status='closed',stamp DESC LIMIT 100`);
 const insights=await stmt(db,`SELECT
  count(CASE WHEN v.stamp>=?1 THEN 1 END) daily,
  count(CASE WHEN v.stamp>=?2 THEN 1 END) monthly,
  count(CASE WHEN p.stamp>=?3 AND p.stamp<?4 THEN 1 END) cohort,
  count(CASE WHEN p.stamp>=?3 AND p.stamp<?4 AND v.stamp>=?4 THEN 1 END) returned,
  count(CASE WHEN f.stamp>=p.stamp THEN 1 END) interested,
  count(CASE WHEN f.stamp>=p.stamp AND EXISTS(SELECT 1 FROM memberships m WHERE m.owner=p.target AND m.provider IS NOT NULL AND m.until_ms>?5 AND m.plan IN ('business','personal')) THEN 1 END) converted,
  (SELECT count(*) FROM company_records WHERE kind='pilot') signups
  FROM company_records p LEFT JOIN company_records v ON v.kind='visit' AND v.target=p.target
  LEFT JOIN company_records f ON f.kind='plans' AND f.target=p.target WHERE p.kind='profile'`,
  now-86400000,now-30*86400000,now-14*86400000,now-7*86400000,now).first();
 const ranking=await list(db,`SELECT p.merchant,p.discount,p.place,count(*) views,count(a.redeemed) uses
  FROM promotions p JOIN promo_activity a ON a.promo=p.id WHERE p.state='published'
  GROUP BY p.id ORDER BY views DESC,p.created DESC LIMIT 5`);
 const stores=await list(db,`SELECT p.merchant,count(DISTINCT a.viewer) views FROM promotions p
  JOIN promo_activity a ON a.promo=p.id WHERE p.state='published' GROUP BY p.owner,p.merchant ORDER BY views DESC LIMIT 5`);
 const audit=await list(db,"SELECT value op,substr(note,1,8) ref,stamp FROM company_records WHERE kind='audit' ORDER BY stamp DESC LIMIT 50");
 return reply({insights,ranking,stores,audit,metrics,companies,offers,reports,today,now,tests,configured,activity,users,tickets});
}
const upsert=' ON CONFLICT(kind,target) DO UPDATE SET actor=excluded.actor,value=excluded.value,note=excluded.note,stamp=excluded.stamp';
const result=r=>r.meta.changes?reply({ok:true}):error();
export async function report(db,b,owner,today){
 if(!['Vigencia','Tope','Condiciones','Otro'].includes(b.reason)||typeof b.id!=='string')return error('Revisa el motivo.',400);
 const now=Date.now();
 return result(await stmt(db,`INSERT INTO company_records SELECT 'report',p.id,?,'open',?,? ${live}
  AND p.id=? AND p.owner<>? ${upsert} WHERE company_records.value='closed'`,owner,b.reason,now,today,today,now,b.id,owner).run());
}
export async function manage(db,b,owner,today){
 const {op,id}=b, now=Date.now();
 if(typeof id!=='string'||!id||id.length>100)return error();
 // Record only successful changes in the same transaction.
 async function recorded(write,before=[]){
  const log=stmt(db,"INSERT INTO company_records SELECT 'audit',?,?,?,?,? WHERE changes()=1",crypto.randomUUID(),owner,op,id,now);
  return result((await db.batch([...before,write,log]))[before.length]);
 }
 if(['approve','reject','correct','remove'].includes(op)){
  const note=op==='correct'&&typeof b.note==='string'?b.note.trim():'';
  if(op==='correct'&&(note.length<3||note.length>300))return error('Indica la corrección en 3 a 300 caracteres.',400);
  const guard="id=? AND owner<>? AND state=?"+(op==='approve'?
   " AND ends>=? AND EXISTS(SELECT 1 FROM memberships m WHERE m.ref=promotions.membership_ref AND m.owner=promotions.owner AND m.audience='business' AND m.until_ms>? "+active+")":'');
  const args=[id,owner,op==='remove'?'published':'pending',...(op==='approve'?[today,now]:[])];
  const update=stmt(db,'UPDATE promotions SET state=? WHERE '+guard,op==='approve'?'published':'rejected',...args);
  if(op!=='correct')return recorded(update);
  const log=stmt(db,`INSERT INTO company_records SELECT 'decision',id,?,'correct',?,? FROM promotions WHERE ${guard} ${upsert}`,owner,note,now,...args);
  return recorded(update,[log]);
 }
 if(op==='close-help'&&Number.isSafeInteger(b.stamp))return recorded(stmt(db,
  "UPDATE company_records SET value='closed:'||value WHERE kind='help' AND target=? AND stamp=? AND value IN ('error','idea','critique')",id,b.stamp));
 if(op==='resolve'&&Number.isSafeInteger(b.stamp))return recorded(stmt(db,
  "UPDATE company_records SET value='closed' WHERE kind='report' AND target=? AND stamp=? AND value='open'",id,b.stamp));
 if(['suspend','restore','verify','unverify'].includes(op)){
  const kind=['verify','unverify'].includes(op)?'identity':'access';
  return recorded(stmt(db,`INSERT INTO company_records SELECT ?,x.owner,?,?,?,? FROM
   (SELECT owner,ref FROM memberships WHERE audience='business' UNION SELECT owner,id FROM business_profiles) x
   WHERE x.ref=? AND x.owner<>? AND (?<>'verify' OR (SELECT updated FROM business_profiles WHERE owner=x.owner)=?) ${upsert}`,kind,owner,op,'',now,id,owner,op,b.updated??0));
 }
 if(['extend','stop','business','premium'].includes(op)){
  const change=op==='extend'?'until_ms=max(until_ms,?)+604800000':op==='stop'?'until_ms=?':'plan=?';
  const restriction=op==='business'?" AND (SELECT count(*) FROM promotions WHERE membership_ref=memberships.ref AND state IN ('pending','published') AND ends>=?)<=3":"";
  return recorded(stmt(db,`UPDATE memberships SET ${change} WHERE ref=? AND owner<>? AND audience='business'
   AND state='trial' AND provider IS NULL AND until_ms=? AND plan=? ${restriction}`,
   ['extend','stop'].includes(op)?now:op,id,owner,b.until_ms,b.plan,...(restriction?[today]:[])));
 }
 return error();
}

// The audience only changes navigation. Identity and privileges come from the session.
export async function community(db,owner){
 const profile=await stmt(db,"SELECT value audience,note name,stamp joined FROM company_records WHERE kind='profile' AND target=?",owner).first();
 const support=await list(db,`SELECT ${ticketFields},note message,stamp created FROM company_records WHERE kind='help' AND actor=? ORDER BY stamp DESC LIMIT 5`,owner);
 const joined=!!await stmt(db,"SELECT 1 FROM company_records WHERE kind='pilot' AND target=?",owner).first();
 return reply({profile:profile||null,support,joined});
}
export async function participate(db,owner,b){
 const now=Date.now();
 if(b.action==='shop'){
  if(typeof b.visible!=='boolean'||typeof b.hours!=='string'||typeof b.branches!=='string'||b.hours.length>160||b.branches.length>500||
   typeof b.cover!=='string'||b.cover.length>70000||b.cover&&!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(b.cover))return error('Revisa la ficha y su portada.',400);
  try{if(b.cover&&!atob(b.cover.split(',')[1]).endsWith('\xff\xd9'))throw Error()}catch{return error('Portada inválida.',400)}
  const note=JSON.stringify({hours:b.hours.trim(),branches:b.branches.trim(),cover:b.cover,visible:b.visible});
  return result(await stmt(db,`INSERT INTO company_records SELECT 'shop',owner,owner,?,?,? FROM business_profiles WHERE owner=? AND updated=? ${upsert}`,
   b.visible?'visible':'hidden',note,now,owner,b.updated??0).run());
 }
 if(b.action==='follow'){
  if(typeof b.id!=='string'||b.id.length>50||typeof b.enabled!=='boolean')return error();
  if(!b.enabled){
   await stmt(db,"DELETE FROM company_records WHERE kind='follow' AND actor=? AND value=?",owner,b.id).run();
   return reply({ok:true});
  }
  return result(await stmt(db,`INSERT INTO company_records SELECT 'follow',?,?,b.id,'',? ${directory} AND b.id<>'' AND b.id=? AND b.owner<>? ${upsert}`,
   owner+':'+b.id,owner,now,b.id,owner).run());
 }
 if(b.action==='pilot'||b.action==='plans'){
  if(b.action==='pilot'&&b.join!==true){
   if(b.join!==false)return error();
   await stmt(db,"DELETE FROM company_records WHERE kind='pilot' AND target=?",owner).run();
   return reply({ok:true});
  }
  const write=await stmt(db,`INSERT INTO company_records SELECT ?,?,?,'','',? WHERE EXISTS(SELECT 1 FROM company_records WHERE kind='profile' AND target=?) ${upsert}`,
   b.action,owner,owner,now,owner).run();
  return write.meta.changes?reply({ok:true}):error('Completa tu perfil en Mi cuenta.');
 }
 if(b.action==='profile'){
  const name=typeof b.name==='string'?b.name.trim():'';
  if(!['person','business'].includes(b.audience)||name.length<2||name.length>40||/[<>\u0000-\u001f]/.test(name))
   return error('Usa un nombre o alias de 2 a 40 caracteres.',400);
  await stmt(db,`INSERT INTO company_records VALUES('profile',?,?,?,?,?)
   ON CONFLICT(kind,target) DO UPDATE SET note=excluded.note,value=excluded.value`,owner,owner,b.audience,name,now).run();
 }
 if(b.action==='support'){
  const note=typeof b.message==='string'?b.message.trim():'';
  if(!['error','idea','critique'].includes(b.category)||note.length<8||note.length>800)return error('Escribe entre 8 y 800 caracteres.',400);
  const saved=await stmt(db,`INSERT INTO company_records SELECT 'help',?,?,?,?,?
    WHERE (SELECT count(*) FROM company_records WHERE actor=? AND kind='help' AND stamp>?)<5
    AND NOT EXISTS(SELECT 1 FROM company_records WHERE actor=? AND kind='help' AND note=? AND stamp>?)`,
    crypto.randomUUID(),owner,b.category,note,now,owner,now-86400000,owner,note,now-60000).run();
  return saved.meta.changes?reply({ok:true}):error('Ya recibimos este mensaje o alcanzaste el límite de 5 envíos en 24 horas.',429);
 }
 await stmt(db,`INSERT INTO company_records SELECT 'visit',?,?,'','',?
   WHERE EXISTS(SELECT 1 FROM company_records WHERE kind='profile' AND target=?)
   ON CONFLICT(kind,target) DO UPDATE SET stamp=excluded.stamp WHERE company_records.stamp<=?`,
   owner,owner,now,owner,now-900000).run();
 return reply({ok:true});
}

// Only signed-in beta users can view opted-in, verified stores.
const directory=`FROM business_profiles b
 JOIN company_records i ON i.kind='identity' AND i.target=b.owner AND i.value='verify'
 JOIN company_records s ON s.kind='shop' AND s.target=b.owner AND s.value='visible'
 WHERE NOT EXISTS(SELECT 1 FROM company_records x WHERE x.kind='access' AND x.target=b.owner AND x.value='suspend')`;
export async function shops(db,owner,id){
 const cols=id?'b.logo,s.note,':'';
 const items=await list(db,`SELECT b.id,b.name,${cols} b.owner=? mine,
 EXISTS(SELECT 1 FROM company_records f WHERE f.kind='follow' AND f.actor=? AND f.value=b.id) following,
 (SELECT count(*) FROM company_records f WHERE f.kind='follow' AND f.value=b.id) followers
 ${directory} ${id?'AND b.id=?':''} ORDER BY following DESC,b.name LIMIT 100`,owner,owner,...(id?[id]:[]));
 if(!id)return reply(items);
 if(!items.length)return error('Ficha no disponible.',404);
 const {note,...item}=items[0];
 return reply({...item,...JSON.parse(note)});
}
