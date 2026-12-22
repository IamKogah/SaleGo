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
 const profile=await stmt(db,'SELECT id,name FROM business_profiles WHERE owner=?',owner).first();
 const verified=!!profile&&!suspended&&!!await stmt(db,"SELECT 1 FROM company_records WHERE kind='identity' AND value='verify' AND target=?",owner).first();
 return {notes,suspended,profile,verified};
}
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
 const tickets=await list(db,"SELECT target id,value status,note,stamp FROM company_records WHERE kind='help' ORDER BY value='closed',stamp DESC LIMIT 100");
 return reply({metrics,companies,offers,reports,today,now,tests,configured,activity,users,tickets});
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
 if(['approve','reject','correct','remove'].includes(op)){
  const note=op==='correct'&&typeof b.note==='string'?b.note.trim():'';
  if(op==='correct'&&(note.length<3||note.length>300))return error('Indica la corrección en 3 a 300 caracteres.',400);
  const guard="id=? AND owner<>? AND state=?"+(op==='approve'?
   " AND ends>=? AND EXISTS(SELECT 1 FROM memberships m WHERE m.ref=promotions.membership_ref AND m.owner=promotions.owner AND m.audience='business' AND m.until_ms>? "+active+")":'');
  const args=[id,owner,op==='remove'?'published':'pending',...(op==='approve'?[today,now]:[])];
  const update=stmt(db,'UPDATE promotions SET state=? WHERE '+guard,op==='approve'?'published':'rejected',...args);
  if(op!=='correct')return result(await update.run());
  const log=stmt(db,`INSERT INTO company_records SELECT 'decision',id,?,'correct',?,? FROM promotions WHERE ${guard} ${upsert}`,owner,note,now,...args);
  return result((await db.batch([log,update]))[1]);
 }
 if(op==='close-help'&&Number.isSafeInteger(b.stamp))return result(await stmt(db,
  "UPDATE company_records SET value='closed' WHERE kind='help' AND target=? AND stamp=? AND value!='closed'",id,b.stamp).run());
 if(op==='resolve'&&Number.isSafeInteger(b.stamp))return result(await stmt(db,
  "UPDATE company_records SET value='closed' WHERE kind='report' AND target=? AND stamp=? AND value='open'",id,b.stamp).run());
 if(['suspend','restore','verify','unverify'].includes(op)){
  const kind=['verify','unverify'].includes(op)?'identity':'access';
  return result(await stmt(db,`INSERT INTO company_records SELECT ?,x.owner,?,?,?,? FROM
   (SELECT owner,ref FROM memberships WHERE audience='business' UNION SELECT owner,id FROM business_profiles) x
   WHERE x.ref=? AND x.owner<>? AND (?<>'verify' OR (SELECT updated FROM business_profiles WHERE owner=x.owner)=?) ${upsert}`,kind,owner,op,'',now,id,owner,op,b.updated??0).run());
 }
 if(['extend','stop','business','premium'].includes(op)){
  const change=op==='extend'?'until_ms=max(until_ms,?)+604800000':op==='stop'?'until_ms=?':'plan=?';
  const restriction=op==='business'?" AND (SELECT count(*) FROM promotions WHERE membership_ref=memberships.ref AND state IN ('pending','published') AND ends>=?)<=3":"";
  return result(await stmt(db,`UPDATE memberships SET ${change} WHERE ref=? AND owner<>? AND audience='business'
   AND state='trial' AND provider IS NULL AND until_ms=? AND plan=? ${restriction}`,
   ['extend','stop'].includes(op)?now:op,id,owner,b.until_ms,b.plan,...(restriction?[today]:[])).run());
 }
 return error();
}

// The audience only changes navigation. Identity and privileges come from the session.
export async function community(db,owner){
 const profile=await stmt(db,"SELECT value audience,note name,stamp joined FROM company_records WHERE kind='profile' AND target=?",owner).first();
 const support=await list(db,"SELECT value status,stamp created FROM company_records WHERE kind='help' AND actor=? ORDER BY stamp DESC LIMIT 5",owner);
 return reply({profile:profile||null,support});
}
export async function participate(db,owner,b){
 const now=Date.now();
 if(b.action==='profile'){
  const name=typeof b.name==='string'?b.name.trim():'';
  if(!['person','business'].includes(b.audience)||name.length<2||name.length>40||/[<>\u0000-\u001f]/.test(name))
   return error('Usa un nombre o alias de 2 a 40 caracteres.',400);
  await stmt(db,`INSERT INTO company_records VALUES('profile',?,?,?,?,?)
   ON CONFLICT(kind,target) DO UPDATE SET note=excluded.note,value=excluded.value`,owner,owner,b.audience,name,now).run();
 }
 if(b.action==='support'){
  const note=typeof b.message==='string'?b.message.trim():'';
  if(!['error','idea'].includes(b.category)||note.length<8||note.length>800)return error('Escribe entre 8 y 800 caracteres.',400);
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
