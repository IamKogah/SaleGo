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

// The mobile app compiled for the web, only when the deployment includes it. Same private gate.
const returnCookie='__Host-salego-beta-app';
function hop(response,location,cookie){
  const headers=new Headers(response.headers);
  headers.delete('Content-Type');headers.set('Location',location);headers.append('Set-Cookie',cookie);
  return new Response(null,{status:303,headers});
}
const inApp=path=>path==='/app'||path.startsWith('/app/');
const appLink=`<script>addEventListener('DOMContentLoaded',()=>{const a=document.createElement('a');a.href='/app/';a.textContent='Nueva versión de SaleGo · Abrir →';a.style.cssText='display:block;padding:12px 16px;text-align:center;font-weight:700;background:#e9bd70;color:#171719;text-decoration:none';document.body.prepend(a)})</script>`;
export default {
  scheduled(event,env,ctx){ctx.waitUntil(reconcile(env))},
  async fetch(request, env) {
    // Apply filtering inside the authenticated asset handler, before no-store headers.
    const assets = env.ASSETS;
    const response = await gate.fetch(request, {
      ...env,
      async serveBeta(req, profile, legacyOwner, moderator, admin) {
        const path = new URL(req.url).pathname;
        if(env.webApp && inApp(path)){
          if(path==='/app')return new Response(null,{status:303,headers:{Location:'/app/'}});
          return assets.fetch(new Request(req.url,{method:req.method}));
        }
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
          return new Response(html.replace('<head>','<head>'+meta+(env.companyPanel?.enhance(admin)||'')+(env.webApp?appLink:'')),
            {headers:{'Content-Type':'text/html; charset=utf-8'}});
        }
        const result = await assets.fetch(new Request(req.url));
        if (result.status !== 200) return new Response(null,{status:503});
        const data = current(await result.json());
        return new Response(req.method === 'HEAD' ? null : JSON.stringify(data),
          {headers:{'Content-Type':'application/json; charset=utf-8'}});
      }
    });
    const path=new URL(request.url).pathname;
    if(env.webApp){
      // Without a session, opening the app leads to the sign-in page and back. The cookie is only a destination hint.
      const wanted=request.headers.get('cookie')?.split(';').some(c=>c.trim()===returnCookie+'=1');
      if(response.status===401 && request.method==='GET' && (path==='/app'||path==='/app/'))
        return hop(response,'/',returnCookie+'=1; Path=/; Max-Age=900; Secure; HttpOnly; SameSite=Lax');
      if(wanted && response.status===303 && response.headers.get('Location')==='/' && /^\/_beta\/(google\/)?callback$/.test(path))
        return hop(response,'/app/',returnCookie+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
    }
    if(env.webApp && response.ok && inApp(path)){
      // Only Firebase sign-in is reachable besides this origin. File names carry a content hash.
      if(path.startsWith('/app/_expo/')||path.startsWith('/app/assets/'))response.headers.set('Cache-Control','private, max-age=86400');
      response.headers.set('Content-Security-Policy',response.headers.get('Content-Security-Policy').replace("connect-src 'self'","connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://raw.githubusercontent.com/IamKogah/SaleGo/").replace("img-src 'self' data:","img-src 'self' data: https://tile.openstreetmap.org"));
      response.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(self), payment=()');
      // The map service requires knowing which site asks for its tiles.
      response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
      return response;
    }
    if (response.ok && response.headers.get('Content-Type')?.includes('text/html')) {
      const policy = response.headers.get('Content-Security-Policy');
      response.headers.set('Content-Security-Policy',policy.replace("img-src 'self' data:", "img-src 'self' data: https://tile.openstreetmap.org"));
      response.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(self), payment=()');
      // The map service requires knowing which site asks for its tiles.
      response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
    }
    return response;
  }
};
