import {members,reconcile} from './memberships.mjs';
import gate from './worker.mjs';

import {hashes} from './e11-hashes.mjs';
import {verifyRelease} from './release-check.mjs';

// MI10 holds where eligibility cannot be established by the frozen UI.
const review = new Set([
  'chile69-marathon-zapatillas-20dto', // conflicting scopes
  'multi696-248', // per-product threshold, physical card, limited allocation
  'tenpo59-jumbo-prime', // membership, not a direct grocery discount
  'itau-ficha-be47c90c36becb79979c', // delivery and purchase both restricted
  'chile69-dunkin-dto','chile69-bioparque-buinzoo','itau696-tololo-beach'
]);
const catalogs = new Set(['/ofertas.json','/itau_expansion.json','/tenpo_59.json','/itau_precision.json']);
const chile = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'});
function day(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString().startsWith(value) ? ms / 86400000 : NaN;
}
export function current(rows, now = new Date()) {
  const today = day(chile.format(now));
  return rows.filter(row => {
    const reviewedCashback=row?.reward_kind==='cashback'&&/^(?:reg70|fin70)-[a-f0-9]{14}$/.test(row.id)&&row.manual696===true&&row.reviewed_cashback===true;
    if (!row || review.has(row.id) || row.conflict || ['pending','contradictory'].includes(row.status) ||
        (row.reward_kind!=null && row.reward_kind!=='direct' && !reviewedCashback)) return false;
    const checked=day(row.checked), start=day(row.start), end=day(row.end);
    if (!(checked<=today && today<=checked+7 && start<=end)) return false;
    if (row.commercial_start===null && (!row.dates || start!==checked)) return false;
    if (['days','dates','excluded_dates'].some(k=>row[k]!==undefined && !Array.isArray(row[k]))) return false;
    // Retain future occurrences only inside the verified window. The app
    // still applies the selected date, not the verification day.
    for (let n=Math.max(today,start); n<=Math.min(end,checked+7); n++) {
      const d=new Date(n*86400000), iso=d.toISOString().slice(0,10);
      if ((!row.days || row.days.includes(d.getUTCDay())) &&
          (!row.dates || row.dates.includes(iso)) && !row.excluded_dates?.includes(iso)) return true;
    }
    return false;
  });
}

export default {
  scheduled(event,env,ctx){ctx.waitUntil(reconcile(env))},
  async fetch(request, env) {
    // Apply filtering inside the authenticated asset handler, before no-store headers.
    const assets = env.ASSETS;
    const response = await gate.fetch(request, {
      ...env,
      async serveBeta(req, profile, legacyOwner, moderator, admin) {
        const path = new URL(req.url).pathname;
        if(env.companyPanel && path==='/registro')return env.companyPanel.registration();
        if(env.companyPanel && path==='/admin')return env.companyPanel.page(admin);
        if(path.startsWith('/members/')) return members(req,env,profile,moderator,admin);
        if (path === '/release-check.json' && req.method==='GET')
          return verifyRelease(new URL(req.url).origin,assets);
        if (path !== '/' && !Object.hasOwn(hashes,path)) return new Response(null,{status:404});
        if (path === '/version.json') {
          const version = await assets.fetch(new Request(req.url));
          if (version.status !== 200) return new Response(null,{status:503});
          return Response.json({build:(await version.json()).build,profile});
        }
        if (!catalogs.has(path)) {
          const asset = await assets.fetch(req);
          if (req.method !== 'GET' || !asset.headers.get('Content-Type')?.includes('text/html')) return asset;
          if (asset.status !== 200) return new Response(null,{status:asset.status});
          const html = await asset.text();
          if (!html.includes('<head>')) return new Response(null,{status:503});
          const meta = '<meta name="beta-profile" content="'+profile+'" data-legacy="'+legacyOwner+'">';
          return new Response(html.replace('<head>','<head>'+meta+(env.companyPanel?.enhance(admin)||'')),
            {headers:{'Content-Type':'text/html; charset=utf-8'}});
        }
        const result = await assets.fetch(new Request(req.url));
        if (result.status !== 200) return new Response(null,{status:503});
        const data = current(await result.json());
        return new Response(req.method === 'HEAD' ? null : JSON.stringify(data),
          {headers:{'Content-Type':'application/json; charset=utf-8'}});
      }
    });
    if (response.ok && response.headers.get('Content-Type')?.includes('text/html')) {
      const policy = response.headers.get('Content-Security-Policy');
      response.headers.set('Content-Security-Policy',policy.replace("img-src 'self' data:", "img-src 'self' data: https://tile.openstreetmap.org"));
      response.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(self), payment=()');
    }
    return response;
  }
};
