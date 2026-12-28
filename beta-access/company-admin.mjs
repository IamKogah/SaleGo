import {tiers} from './memberships.mjs';
import {overview} from './usage.mjs';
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
 return {notes,suspended,profile};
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
 const offers=await list(db,`SELECT p.id,p.merchant,p.place,p.terms,p.starts,p.ends,p.state,p.discount,(SELECT value FROM company_records WHERE kind='promo-kind' AND target=p.id) kind,m.ref company,
  p.owner=? mine,m.until_ms>? covered ${business} ORDER BY p.created DESC`,owner,now);
 const reports=await list(db,`SELECT target id,note,stamp,value FROM company_records WHERE kind='report' ORDER BY stamp DESC`);
 const tests=await list(db,'SELECT plan,state,until_ms,checked FROM test_subscriptions WHERE owner=?',owner);
 // Current coverage at list price, independent of revenue and free trials.
 const covered=tests.filter(t=>Object.hasOwn(tiers,t.plan)&&['authorized','paused','cancelled'].includes(t.state)&&t.until_ms>now);
 metrics.testCount=covered.length;
 metrics.testValue=covered.reduce((sum,t)=>sum+tiers[t.plan].amount,0);
 const activity=await list(db,"SELECT created FROM promotions WHERE state!='sandbox' AND created>=?",now-31*86400000);
 return reply({metrics,companies,offers,reports,today,now,tests,configured,activity,usage:await overview(db)});
}
const upsert=' ON CONFLICT(kind,target) DO UPDATE SET actor=excluded.actor,value=excluded.value,note=excluded.note,stamp=excluded.stamp';
const result=r=>r.meta.changes?reply({ok:true}):error();
export async function report(db,b,owner,today){
 if(!['Vigencia','Tope','Condiciones','Falsa','Ofensiva','Otro'].includes(b.reason)||typeof b.id!=='string')return error('Revisa el motivo.',400);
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
  if(op==='approve'){
   // Launch offer: ten approved merchants, 90 days from the first approval.
   const fresh="ref=(SELECT membership_ref FROM promotions WHERE id=?) AND ref LIKE 'founder-%' AND checked=0";
   const waiting=await stmt(db,'SELECT 1 FROM memberships WHERE '+fresh,id).first();
   if(!waiting)return result(await update.run());
   const claim=stmt(db,`UPDATE memberships SET checked=?,until_ms=? WHERE ${fresh}
    AND (SELECT count(*) FROM memberships WHERE ref LIKE 'founder-%' AND checked>0)<10
    AND EXISTS(SELECT 1 FROM promotions WHERE ${guard})`,now,now+90*86400000,id,...args);
   const publish=stmt(db,'UPDATE promotions SET state=? WHERE '+guard+' AND EXISTS(SELECT 1 FROM memberships f WHERE f.ref=promotions.membership_ref AND f.checked>0)','published',...args);
   const done=(await db.batch([claim,publish]))[1];
   return done.meta.changes?reply({ok:true}):error('No se pudo aprobar. Revisa la vigencia o si ya se asignaron los 10 cupos gratuitos.');
  }
  if(op!=='correct')return result(await update.run());
  const log=stmt(db,`INSERT INTO company_records SELECT 'decision',id,?,'correct',?,? FROM promotions WHERE ${guard} ${upsert}`,owner,note,now,...args);
  return result((await db.batch([log,update]))[1]);
 }
 if(op==='resolve'&&Number.isSafeInteger(b.stamp))return result(await stmt(db,
  "UPDATE company_records SET value='closed' WHERE kind='report' AND target=? AND stamp=? AND value='open'",id,b.stamp).run());
 if(['suspend','restore','verify','unverify'].includes(op)){
  const kind=['verify','unverify'].includes(op)?'identity':'access';
  return result(await stmt(db,`INSERT INTO company_records SELECT ?,x.owner,?,?,?,? FROM
   (SELECT owner,ref FROM memberships WHERE audience='business' UNION SELECT owner,id FROM business_profiles) x
   WHERE x.ref=? AND x.owner<>? AND (?<>'verify' OR coalesce((SELECT updated FROM business_profiles WHERE owner=x.owner),0)=?) ${upsert}`,kind,owner,op,'',now,id,owner,op,b.updated??0).run());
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
