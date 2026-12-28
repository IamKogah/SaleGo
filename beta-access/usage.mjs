// Anonymous daily counters. A row is a day, what was counted and how many times.
// No account, device identifier, IP address or browsing history is received or stored.
import {active} from './company-admin.mjs';

const sql=(db,q,...args)=>db.prepare(q).bind(...args);
const rows=async s=>(await s.all()).results;
export const today=(now=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(now);
const minus=(day,n)=>new Date(Date.parse(day)-n*86400000).toISOString().slice(0,10);
// Fixed vocabulary: nothing written by a person can become a counter.
export const allowed={
 visit:['new','back'],device:['phone','computer'],
 screen:['Inicio','Billetera','Favoritos','Mi ahorro','Mi cuenta','Mis beneficios','Agenda','Lista de compras','Para ti','Comparador','Resumen semanal','Asistente de ahorro','Buscar','Siguiendo','Cerca de ti','Subir cartola'],
 bank:['MACHBANK','Tenpo','Banco de Chile','Bci','BancoEstado','Santander','Itaú','Cencosud','Scotiabank','Coopeuch','Dale Coopeuch','Banco BICE','Banco Security','Banco Falabella','Banco Internacional','Banco Consorcio','Héroes Prepago','Mercado Pago']
};
// Keeps a flood of requests inside the free database plan.
const dailyRequests=15000,maxEvents=20,maxCount=50;
const add="INSERT INTO usage_daily(day,kind,target,n) VALUES(?,?,?,?) ON CONFLICT(day,kind,target) DO UPDATE SET n=n+excluded.n";

export async function record(db,b){
 if(!Array.isArray(b?.events)||!b.events.length||b.events.length>maxEvents)return false;
 const events=b.events.filter(e=>e&&Number.isInteger(e.n)&&e.n>0&&e.n<=maxCount&&typeof e.t==='string'&&
  (e.k==='promo'?/^[a-z0-9_-]{1,100}$/i.test(e.t):Object.hasOwn(allowed,e.k)&&allowed[e.k].includes(e.t)&&(!['visit','device'].includes(e.k)||e.n===1)));
 if(events.length!==b.events.length)return false;
 const day=today(),now=Date.now();
 const gate=await sql(db,`INSERT INTO usage_daily(day,kind,target,n) VALUES(?,'request','all',1)
  ON CONFLICT(day,kind,target) DO UPDATE SET n=n+1 WHERE n<?`,day,dailyRequests).run();
 if(!gate.meta.changes)return true;
 await db.batch(events.map(e=>e.k!=='promo'?sql(db,add,day,e.k,e.t,e.n):
  sql(db,`INSERT INTO usage_daily(day,kind,target,n) SELECT ?,'promo',p.id,? FROM promotions p
   JOIN memberships m ON p.owner=m.owner AND p.membership_ref=m.ref AND m.audience='business' ${active}
   WHERE p.id=? AND p.state='published' AND p.starts<=? AND p.ends>=? AND m.until_ms>?
   ON CONFLICT(day,kind,target) DO UPDATE SET n=n+excluded.n`,day,e.n,e.t,day,day,now)));
 return true;
}
// Never blocks the operation being counted.
export async function count(db,kind,target){
 try{await sql(db,add,today(),kind,target,1).run()}catch{}
}
const days=(until,n)=>Array.from({length:n},(_,i)=>minus(until,n-1-i));
const redeemedByDay=list=>{const out={};for(const r of list){const d=today(r.redeemed);out[d]=(out[d]||0)+1}return out};

// Only promotions of the verified owner. Totals never identify a customer.
export async function company(db,owner){
 const until=today(),since=minus(until,29),range=days(until,30);
 const profile=await sql(db,'SELECT name FROM business_profiles WHERE owner=?',owner).first();
 if(!profile)return {company:null};
 const counts=await rows(sql(db,`SELECT u.day,u.kind,u.target,u.n FROM usage_daily u JOIN promotions p ON p.id=u.target
  WHERE p.owner=? AND p.state<>'sandbox' AND u.kind IN ('promo','code') AND u.day>=?`,owner,since));
 const used=(await rows(sql(db,`SELECT a.promo,a.redeemed FROM promo_activity a JOIN promotions p ON p.id=a.promo
  WHERE p.owner=? AND a.redeemed>?`,owner,Date.now()-31*86400000))).filter(r=>today(r.redeemed)>=since);
 const list=await rows(sql(db,`SELECT p.id,p.discount,p.terms,p.place,p.starts,p.ends,p.state,
  (SELECT value FROM company_records WHERE kind='promo-kind' AND target=p.id) kind FROM promotions p
  WHERE p.owner=? AND p.state<>'sandbox' ORDER BY p.created DESC LIMIT 30`,owner));
 const total=(kind,id)=>counts.reduce((s,r)=>s+(r.kind===kind&&(!id||r.target===id)?r.n:0),0);
 const byDay=redeemedByDay(used);
 return {company:profile.name,since,until,
  totals:{views:total('promo'),codes:total('code'),redeemed:used.length},
  days:range.map(day=>({day,views:counts.reduce((s,r)=>s+(r.kind==='promo'&&r.day===day?r.n:0),0),redeemed:byDay[day]||0})),
  promotions:list.map(({kind,...p})=>({...p,...(kind?{kind}:{}),views:total('promo',p.id),codes:total('code',p.id),redeemed:used.filter(r=>r.promo===p.id).length}))};
}
// Called only by the administration panel, after its own identity check.
export async function overview(db){
 try{
  const until=today(),since=minus(until,29);
  const all=await rows(sql(db,"SELECT day,kind,target,n FROM usage_daily WHERE day>=? AND kind<>'request'",since));
  const sum=(kind,from=since,target)=>all.reduce((s,r)=>s+(r.kind===kind&&r.day>=from&&(!target||r.target===target)?r.n:0),0);
  const top=kind=>Object.entries(all.reduce((o,r)=>{if(r.kind===kind)o[r.target]=(o[r.target]||0)+r.n;return o},{})).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const used=(await rows(sql(db,`SELECT p.owner,a.redeemed FROM promo_activity a JOIN promotions p ON p.id=a.promo WHERE a.redeemed>?`,Date.now()-31*86400000))).filter(r=>today(r.redeemed)>=since);
  const owners=await rows(sql(db,`SELECT x.owner,coalesce(b.name,(SELECT merchant FROM promotions WHERE owner=x.owner AND state<>'sandbox' ORDER BY created DESC LIMIT 1),'Empresa sin nombre') name
   FROM (SELECT owner FROM business_profiles UNION SELECT owner FROM promotions WHERE state<>'sandbox') x LEFT JOIN business_profiles b ON b.owner=x.owner`));
  const map=new Map((await rows(sql(db,'SELECT id,owner FROM promotions'))).map(p=>[p.id,p.owner]));
  const of=(kind,owner)=>all.reduce((s,r)=>s+(r.kind===kind&&map.get(r.target)===owner?r.n:0),0);
  return {since,until,today:sum('visit',until),week:sum('visit',minus(until,6)),month:sum('visit'),fresh:sum('visit',since,'new'),phone:sum('device',since,'phone'),computer:sum('device',since,'computer'),
   days:days(until,30).map(day=>[day,all.reduce((s,r)=>s+(r.kind==='visit'&&r.day===day?r.n:0),0)]),screens:top('screen'),banks:top('bank'),
   companies:owners.map(({owner,name})=>({name,views:of('promo',owner),codes:of('code',owner),redeemed:used.filter(r=>r.owner===owner).length})).sort((a,b)=>b.views-a.views||b.redeemed-a.redeemed)};
 }catch{return null}
}
