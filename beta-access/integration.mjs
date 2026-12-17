import gate from './worker.mjs';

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
    const age = today - day(row.checked);
    return age >= 0 && age <= 7 && day(row.end) >= today && day(row.start) <= day(row.end);
  });
}

export default {
  async fetch(request, env) {
    // Apply filtering inside the authenticated asset handler, before no-store headers.
    const assets = env.ASSETS;
    const response = await gate.fetch(request, {
      ...env,
      async serveBeta(req, profile, legacyOwner) {
        const path = new URL(req.url).pathname;
        if (path === '/sw.js') return new Response(null,{status:404});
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
          return new Response(html.replace('<head>','<head>'+meta),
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
